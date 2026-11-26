import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import HomePage from './page';
import * as vehicleApi from '@/lib/api/vehicles';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

// Mock next-intl/server
vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ locale, namespace }: { locale?: string; namespace?: string }) => {
    const msgs = locale === 'ar' ? arMessages : enMessages;
    return (key: string, values?: Record<string, any>) => {
      const section = namespace ? (msgs as Record<string, any>)[namespace] : msgs;
      const keys = key.split('.');
      let val: any = section;
      for (const k of keys) {
        val = val?.[k];
      }
      if (typeof val === 'string' && values) {
        Object.entries(values).forEach(([k, v]) => {
          val = val.replace(`{${k}}`, String(v));
        });
      }
      return val ?? key;
    };
  }),
}));

const mockVehicle: vehicleApi.Vehicle = {
  id: 'veh-ferrari-296',
  brandId: 'brand-ferrari',
  model: '296 GTB',
  trim: 'Assetto Fiorano',
  year: 2024,
  price: '345000',
  isPriceOnRequest: false,
  currency: 'USD',
  mileage: 850,
  mileageUnit: 'km',
  bodyType: 'COUPE',
  fuelType: 'HYBRID',
  transmission: 'DUAL_CLUTCH',
  drivetrain: 'RWD',
  engineSize: '3.0L Twin-Turbo V6',
  powerHp: 819,
  exteriorColor: 'Rosso Corsa',
  interiorColor: 'Nero',
  status: 'AVAILABLE',
  isFeatured: true,
  isPublished: true,
  specifications: null,
  descriptionEn: null,
  descriptionAr: null,
  createdAt: '2026-10-25T12:00:00.000Z',
  updatedAt: '2026-10-25T12:00:00.000Z',
  brand: {
    id: 'brand-ferrari',
    name: 'Ferrari',
    slug: 'ferrari',
    logoUrl: 'https://images.unsplash.com/photo-ferrari-logo',
    country: 'Italy',
  },
  images: [
    {
      id: 'img-1',
      vehicleId: 'veh-ferrari-296',
      url: 'https://images.unsplash.com/photo-1592198084033-aade902d1aae',
      altText: 'Ferrari 296 GTB Showcase',
      isPrimary: true,
      sortOrder: 0,
    },
  ],
  primaryImage: {
    id: 'img-1',
    vehicleId: 'veh-ferrari-296',
    url: 'https://images.unsplash.com/photo-1592198084033-aade902d1aae',
    altText: 'Ferrari 296 GTB Showcase',
    isPrimary: true,
    sortOrder: 0,
  },
};

const mockBrands: vehicleApi.VehicleBrand[] = [
  {
    id: 'b-1',
    name: 'Ferrari',
    slug: 'ferrari',
    logoUrl: 'https://images.unsplash.com/ferrari.png',
    country: 'Italy',
  },
  {
    id: 'b-2',
    name: 'Porsche',
    slug: 'porsche',
    logoUrl: null,
    country: 'Germany',
  },
];

function renderWithIntl(ui: React.ReactElement | null, locale = 'en') {
  if (!ui) throw new Error('Expected non-null UI');
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('HomePage Integration Tests (Phase 6.1 Dynamic Homepage)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders dynamic showcase flagship vehicle and real brands when available', async () => {
    vi.spyOn(vehicleApi, 'getFeaturedVehicles').mockResolvedValue([mockVehicle]);
    vi.spyOn(vehicleApi, 'getBrands').mockResolvedValue(mockBrands);

    const pageEl = await HomePage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    // Hero title and subtitle
    expect(screen.getByText('Exceptional Vehicles of Elegance, Capability & Distinction')).toBeInTheDocument();

    // Showcase vehicle verification: Real model, brand, power, price
    expect(screen.getByText('Ferrari 296 GTB Assetto Fiorano')).toBeInTheDocument();
    expect(screen.getByText('819 HP')).toBeInTheDocument();
    expect(screen.getAllByText(/345,000/).length).toBeGreaterThanOrEqual(1);

    // Showcase link directs to inventory detail
    const showcaseLinks = screen.getAllByRole('link', { name: /Ferrari 296/i });
    expect(showcaseLinks.length).toBeGreaterThanOrEqual(1);
    expect(showcaseLinks[0]).toHaveAttribute('href', expect.stringContaining('/inventory/veh-ferrari-296'));

    // Dynamic brand showcase verification
    expect(screen.getAllByText('Ferrari').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Porsche')).toBeInTheDocument();
    expect(screen.getByText('Italy')).toBeInTheDocument();
    expect(screen.getByText('Germany')).toBeInTheDocument();

    const ferrariBrandLink = screen.getByRole('link', { name: /Ferrari Italy/i });
    expect(ferrariBrandLink).toHaveAttribute('href', expect.stringContaining('/brands/ferrari'));
  });

  it('renders premium empty state when no vehicles are available in inventory', async () => {
    vi.spyOn(vehicleApi, 'getFeaturedVehicles').mockResolvedValue([]);
    vi.spyOn(vehicleApi, 'getVehicles').mockResolvedValue({
      items: [],
      meta: { total: 0, page: 1, limit: 1, totalPages: 0 },
    });
    vi.spyOn(vehicleApi, 'getBrands').mockResolvedValue([]);

    const pageEl = await HomePage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    // Premium empty state message rendered
    expect(
      screen.getAllByText(/All current featured showroom vehicles have been acquired or reserved/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Bespoke Sourcing CTA
    expect(screen.getAllByText('Request Bespoke Sourcing').length).toBeGreaterThanOrEqual(1);
  });

  it('renders correctly in Arabic (RTL) with localized brand text', async () => {
    vi.spyOn(vehicleApi, 'getFeaturedVehicles').mockResolvedValue([mockVehicle]);
    vi.spyOn(vehicleApi, 'getBrands').mockResolvedValue(mockBrands);

    const pageEl = await HomePage({ params: { locale: 'ar' } });
    renderWithIntl(pageEl, 'ar');

    expect(screen.getByText('مركبات استثنائية تجمع الأناقة والقدرة والتميز')).toBeInTheDocument();
    expect(screen.getByText('Ferrari 296 GTB Assetto Fiorano')).toBeInTheDocument();
    expect(screen.getByText('استكشف الأسطول')).toBeInTheDocument();
  });
});
