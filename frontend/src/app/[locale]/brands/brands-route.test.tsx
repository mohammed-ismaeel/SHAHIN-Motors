import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import BrandsPage, { generateMetadata as generateBrandsMetadata } from './page';
import BrandDetailPage, { generateMetadata as generateBrandDetailMetadata } from './[slug]/page';
import BrandNotFound from './[slug]/not-found';
import * as vehicleApi from '@/lib/api/vehicles';
import { Vehicle, VehicleBrand, PaginatedVehicles } from '@/lib/api/vehicles';
import enMessages from '../../../../messages/en.json';
import arMessages from '../../../../messages/ar.json';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

// Mock vehicles API client
vi.mock('@/lib/api/vehicles', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/vehicles')>('@/lib/api/vehicles');
  return {
    ...actual,
    getBrands: vi.fn(),
    getVehicles: vi.fn(),
  };
});

// Mock next-intl/server
vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ locale, namespace }: { locale?: string; namespace?: string }) => {
    const msgs = locale === 'ar' ? arMessages : enMessages;
    return (key: string, values?: Record<string, any>) => {
      const section = namespace ? (msgs as Record<string, any>)[namespace] : msgs;
      let val = section?.[key] ?? key;
      if (typeof val === 'string' && values) {
        Object.entries(values).forEach(([k, v]) => {
          val = val.replace(`{${k}}`, String(v));
        });
      }
      return val;
    };
  }),
}));

function renderWithIntl(ui: React.ReactElement | null, locale = 'en') {
  if (!ui) throw new Error('Expected UI element to be non-null');
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

const mockBrands: VehicleBrand[] = [
  {
    id: 'b-porsche',
    name: 'Porsche',
    slug: 'porsche',
    country: 'Germany',
    logoUrl: null,
    description: 'Precision performance sports cars from Stuttgart.',
  },
  {
    id: 'b-ferrari',
    name: 'Ferrari',
    slug: 'ferrari',
    country: 'Italy',
    logoUrl: null,
    description: 'Maranello passion, engineering, and racing pedigree.',
  },
];

const mockVehiclePorsche: Vehicle = {
  id: 'veh-911',
  brandId: 'b-porsche',
  model: '911 GT3 RS',
  trim: 'Weissach Package',
  year: 2024,
  price: '285000',
  isPriceOnRequest: false,
  currency: 'USD',
  mileage: 1200,
  mileageUnit: 'km',
  bodyType: 'SUPERCAR',
  fuelType: 'PETROL',
  transmission: 'DUAL_CLUTCH',
  drivetrain: 'RWD',
  engineSize: '4.0L Boxer',
  powerHp: 518,
  exteriorColor: 'Ice Grey Metallic',
  interiorColor: 'Black',
  status: 'AVAILABLE',
  isFeatured: true,
  isPublished: true,
  specifications: null,
  descriptionEn: 'Porsche 911 GT3 RS in pristine condition.',
  descriptionAr: 'بورش 911 جي تي 3 في حالة ممتازة.',
  createdAt: '2026-10-22T23:54:53.170Z',
  updatedAt: '2026-10-22T23:54:53.170Z',
  brand: {
    id: 'b-porsche',
    name: 'Porsche',
    slug: 'porsche',
    country: 'Germany',
    logoUrl: null,
  },
  images: [],
  primaryImage: null,
};

const mockPaginatedVehicles: PaginatedVehicles = {
  items: [mockVehiclePorsche],
  meta: {
    total: 1,
    page: 1,
    limit: 12,
    totalPages: 1,
  },
};

const mockEmptyPaginatedVehicles: PaginatedVehicles = {
  items: [],
  meta: {
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0,
  },
};

describe('Brand Routes Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('BrandsPage (Directory Route)', () => {
    it('fetches brands and renders the directory view', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);

      const pageEl = await BrandsPage({ params: { locale: 'en' } });
      renderWithIntl(pageEl, 'en');

      expect(screen.getByText('Prestigious Marques & Manufacturers')).toBeInTheDocument();
      expect(screen.getByText('Porsche')).toBeInTheDocument();
      expect(screen.getByText('Ferrari')).toBeInTheDocument();
    });

    it('generates accurate localized metadata for brand directory', async () => {
      const metadata = await generateBrandsMetadata({ params: { locale: 'en' } });
      expect(metadata.title).toContain('Prestigious Marques & Manufacturers');
      expect(metadata.description).toContain('Explore our curated portfolio');
    });
  });

  describe('BrandDetailPage (Detail Route)', () => {
    it('renders brand details and vehicle collection when vehicles exist', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);
      vi.mocked(vehicleApi.getVehicles).mockResolvedValue(mockPaginatedVehicles);

      const pageEl = await BrandDetailPage({ params: { locale: 'en', slug: 'porsche' } });
      renderWithIntl(pageEl, 'en');

      // Verify brand hero details
      expect(screen.getByRole('heading', { level: 1, name: 'Porsche' })).toBeInTheDocument();
      expect(screen.getByText('Germany')).toBeInTheDocument();
      expect(screen.getByText('Precision performance sports cars from Stuttgart.')).toBeInTheDocument();

      // Verify breadcrumbs
      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Marques')).toBeInTheDocument();

      // Verify vehicle card is rendered with correct model
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
      expect(screen.getByTestId('brand-vehicles-grid')).toBeInTheDocument();

      // Verify getVehicles was called with correct brandSlug
      expect(vehicleApi.getVehicles).toHaveBeenCalledWith(
        { brandSlug: 'porsche' },
        expect.any(Object),
      );
    });

    it('renders elegant empty state when valid brand has no published vehicles', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);
      vi.mocked(vehicleApi.getVehicles).mockResolvedValue(mockEmptyPaginatedVehicles);

      const pageEl = await BrandDetailPage({ params: { locale: 'en', slug: 'ferrari' } });
      renderWithIntl(pageEl, 'en');

      // Verify brand hero
      expect(screen.getByRole('heading', { level: 1, name: 'Ferrari' })).toBeInTheDocument();

      // Verify empty state is displayed instead of a 404
      expect(screen.getByTestId('brand-empty-inventory')).toBeInTheDocument();
      expect(screen.getByText('No Active Showroom Allocations')).toBeInTheDocument();
      expect(
        screen.getByText(/no guarantee of fulfillment/i),
      ).toBeInTheDocument();

      // Verify concierge action link exists
      expect(screen.getByText('Request Concierge Inquiry')).toBeInTheDocument();
    });

    it('triggers notFound() when brand slug does not exist', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);

      await expect(
        BrandDetailPage({ params: { locale: 'en', slug: 'non-existent-marque' } }),
      ).rejects.toThrow('NEXT_NOT_FOUND');
      expect(notFound).toHaveBeenCalled();
    });

    it('never leaks VIN, vehicleId, or internal UUIDs in visible text', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);
      vi.mocked(vehicleApi.getVehicles).mockResolvedValue(mockPaginatedVehicles);

      const pageEl = await BrandDetailPage({ params: { locale: 'en', slug: 'porsche' } });
      const { container } = renderWithIntl(pageEl, 'en');

      // Check visible text content
      expect(container.textContent).not.toContain('veh-911');
      expect(container.textContent).not.toContain('b-porsche');
      expect(container.textContent?.toLowerCase()).not.toContain('vin');
      // Check full HTML for any VIN exposure
      expect(container.innerHTML.toLowerCase()).not.toContain('vin');
    });

    it('generates localized metadata for valid brand', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);

      const metadata = await generateBrandDetailMetadata({
        params: { locale: 'en', slug: 'porsche' },
      });
      expect(metadata.title).toContain('Porsche');
      expect(metadata.description).toBeDefined();
    });

    it('generates not-found metadata for invalid brand', async () => {
      vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);

      const metadata = await generateBrandDetailMetadata({
        params: { locale: 'en', slug: 'unknown-slug' },
      });
      expect(metadata.title).toContain('Marque Not Found');
    });
  });

  describe('BrandNotFound Component', () => {
    it('renders marque not found message and return to directory link', () => {
      renderWithIntl(<BrandNotFound />, 'en');

      expect(screen.getByTestId('brand-not-found')).toBeInTheDocument();
      expect(screen.getByText('Marque Not Found')).toBeInTheDocument();
      expect(screen.getByText(/not listed in our portfolio/i)).toBeInTheDocument();

      const browseLink = screen.getByRole('link', { name: /Explore All Marques/i });
      expect(browseLink).toHaveAttribute('href', expect.stringContaining('/brands'));
    });

    it('renders in Arabic locale properly', () => {
      renderWithIntl(<BrandNotFound />, 'ar');

      expect(screen.getByTestId('brand-not-found')).toBeInTheDocument();
      expect(screen.getByText('الصانع غير موجود')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /استكشف كافة الصناع/i })).toBeInTheDocument();
    });
  });
});
