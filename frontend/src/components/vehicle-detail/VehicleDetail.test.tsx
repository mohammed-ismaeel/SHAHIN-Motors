import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { VehicleGallery } from './VehicleGallery';
import { VehicleSpecsGrid } from './VehicleSpecsGrid';
import { VehicleInquiryCard } from './VehicleInquiryCard';
import VehicleNotFound from '@/app/[locale]/inventory/[id]/not-found';
import { Vehicle } from '@/lib/api/vehicles';
import * as vehicleApi from '@/lib/api/vehicles';
import { sanitizeMetadataText } from '@/lib/metadata-utils';
import { generateMetadata } from '@/app/[locale]/inventory/[id]/page';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

vi.mock('@/lib/api/vehicles', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/vehicles')>('@/lib/api/vehicles');
  return {
    ...actual,
    getVehicleById: vi.fn(),
  };
});

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ locale, namespace }: { locale?: string; namespace?: string }) => {
    const msgs = locale === 'ar' ? arMessages : enMessages;
    return (key: string) => {
      const section = namespace ? (msgs as Record<string, any>)[namespace] : msgs;
      return section?.[key] ?? key;
    };
  }),
}));

function renderWithIntl(ui: React.ReactElement, locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

const mockFullVehicle: Vehicle = {
  id: 'veh-gt3rs',
  brandId: 'brand-porsche',
  model: '911 GT3 RS',
  trim: 'Weissach Package',
  year: 2024,
  price: '315000',
  isPriceOnRequest: false,
  currency: 'USD',
  mileage: 1250,
  mileageUnit: 'km',
  bodyType: 'SUPERCAR',
  fuelType: 'PETROL',
  transmission: 'DUAL_CLUTCH',
  drivetrain: 'RWD',
  engineSize: '4.0L Boxer',
  powerHp: 518,
  exteriorColor: 'Ice Grey Metallic',
  interiorColor: 'Black / Guard Red',
  status: 'AVAILABLE',
  isFeatured: true,
  isPublished: true,
  specifications: {
    '0-100 km/h': '3.2s',
    'Top Track Speed': '296 km/h',
  },
  descriptionEn: 'The 2024 Porsche 911 GT3 RS is designed for maximum circuit capability.',
  descriptionAr: 'بورشه 911 جي تي 3 آر إس مصممة للأداء الأقصى على الحلبات.',
  createdAt: '2026-10-22T23:54:53.170Z',
  updatedAt: '2026-10-22T23:54:53.170Z',
  brand: {
    id: 'brand-porsche',
    name: 'Porsche',
    slug: 'porsche',
    logoUrl: null,
    country: 'Germany',
  },
  images: [
    {
      id: 'img-1',
      vehicleId: 'veh-gt3rs',
      url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=85',
      altText: 'Porsche 911 GT3 RS Front Angle',
      isPrimary: true,
      sortOrder: 0,
    },
    {
      id: 'img-2',
      vehicleId: 'veh-gt3rs',
      url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85',
      altText: 'Porsche 911 GT3 RS Rear Aerodynamics',
      isPrimary: false,
      sortOrder: 1,
    },
  ],
  primaryImage: {
    id: 'img-1',
    vehicleId: 'veh-gt3rs',
    url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=85',
    altText: 'Porsche 911 GT3 RS Front Angle',
    isPrimary: true,
    sortOrder: 0,
  },
};

const mockPriceOnRequestVehicle: Vehicle = {
  id: 'veh-black-series',
  brandId: 'brand-amg',
  model: 'GT Black Series',
  trim: null,
  year: 2023,
  price: null,
  isPriceOnRequest: true,
  currency: 'USD',
  mileage: 2100,
  mileageUnit: 'km',
  bodyType: 'SUPERCAR',
  fuelType: 'PETROL',
  transmission: 'DUAL_CLUTCH',
  drivetrain: null,
  engineSize: null,
  powerHp: null,
  exteriorColor: 'Magmabeam Orange',
  interiorColor: 'Exclusive Nappa Leather',
  status: 'RESERVED',
  isFeatured: true,
  isPublished: true,
  specifications: null,
  descriptionEn: null,
  descriptionAr: null,
  createdAt: '2026-10-22T23:54:53.189Z',
  updatedAt: '2026-10-22T23:54:53.189Z',
  brand: {
    id: 'brand-amg',
    name: 'Mercedes-AMG',
    slug: 'mercedes-amg',
    logoUrl: null,
    country: 'Germany',
  },
  images: [],
  primaryImage: null,
};

describe('Vehicle Detail Components & Specifications Safety', () => {
  it('renders technical specifications correctly with real data only', () => {
    renderWithIntl(<VehicleSpecsGrid vehicle={mockFullVehicle} locale="en" />, 'en');

    expect(screen.getByTestId('vehicle-specs-grid')).toBeInTheDocument();
    expect(screen.getByText('2024')).toBeInTheDocument();
    expect(screen.getByText('4.0L Boxer')).toBeInTheDocument();
    expect(screen.getByText('518 HP')).toBeInTheDocument();
    expect(screen.getByText('1,250 km')).toBeInTheDocument();
    expect(screen.getByText('Ice Grey Metallic')).toBeInTheDocument();
    expect(screen.getByText('Black / Guard Red')).toBeInTheDocument();
    expect(screen.getByText('3.2s')).toBeInTheDocument();
  });

  it('omits missing optional specifications without rendering null or undefined placeholders', () => {
    const { container } = renderWithIntl(
      <VehicleSpecsGrid vehicle={mockPriceOnRequestVehicle} locale="en" />,
      'en',
    );

    // Drivetrain and powerHp are null in mockPriceOnRequestVehicle, so they should not render
    expect(screen.queryByTestId('spec-drivetrain')).not.toBeInTheDocument();
    expect(screen.queryByTestId('spec-powerHp')).not.toBeInTheDocument();
    // Raw null or undefined should not leak into the DOM
    expect(container.textContent).not.toContain('null');
    expect(container.textContent).not.toContain('undefined');
  });

  it('guarantees public data safety: VIN is NEVER rendered in the DOM', () => {
    // Inject a simulated internal VIN to test that frontend components strictly never display it
    const vehicleWithLeakedInternalVin = {
      ...mockFullVehicle,
      vin: 'WP0AF2A97RS123456',
    } as unknown as Vehicle;

    const { container: specsContainer } = renderWithIntl(
      <VehicleSpecsGrid vehicle={vehicleWithLeakedInternalVin} locale="en" />,
      'en',
    );
    expect(specsContainer.textContent).not.toContain('WP0AF2A97RS123456');
    expect(specsContainer.textContent).not.toContain('VIN');

    const { container: inquiryContainer } = renderWithIntl(
      <VehicleInquiryCard vehicle={vehicleWithLeakedInternalVin} locale="en" />,
      'en',
    );
    expect(inquiryContainer.textContent).not.toContain('WP0AF2A97RS123456');
    expect(inquiryContainer.textContent).not.toContain('VIN');
  });

  it('renders technical specifications in Arabic with localized terms', () => {
    renderWithIntl(<VehicleSpecsGrid vehicle={mockFullVehicle} locale="ar" />, 'ar');

    // Arabic body type translation for SUPERCAR
    expect(screen.getByText('سيارة خارقة')).toBeInTheDocument();
    // Arabic powertrain translation for PETROL
    expect(screen.getByText('بنزين')).toBeInTheDocument();
    // Arabic transmission translation for DUAL_CLUTCH
    expect(screen.getByText('قابض مزدوج')).toBeInTheDocument();
  });

  it('renders price and currency correctly in VehicleInquiryCard', () => {
    renderWithIntl(<VehicleInquiryCard vehicle={mockFullVehicle} locale="en" />, 'en');

    expect(screen.getByTestId('vehicle-detail-price')).toHaveTextContent('$315,000');
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('renders Price on Request in English and Arabic for null prices', () => {
    const { unmount } = renderWithIntl(
      <VehicleInquiryCard vehicle={mockPriceOnRequestVehicle} locale="en" />,
      'en',
    );
    expect(screen.getByTestId('vehicle-detail-price')).toHaveTextContent('Price on Request');
    expect(screen.getByText('Reserved')).toBeInTheDocument();
    unmount();

    renderWithIntl(
      <VehicleInquiryCard vehicle={mockPriceOnRequestVehicle} locale="ar" />,
      'ar',
    );
    expect(screen.getByTestId('vehicle-detail-price')).toHaveTextContent('السعر عند الطلب');
    expect(screen.getByText('محجوز')).toBeInTheDocument();
  });

  it('inquiry CTA button opens the vehicle inquiry modal', () => {
    renderWithIntl(<VehicleInquiryCard vehicle={mockFullVehicle} locale="en" />, 'en');

    const ctaButton = screen.getByRole('button', { name: /Contact VIP Concierge/i });
    expect(ctaButton).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(ctaButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Private Inquiry & Acquisition')).toBeInTheDocument();
  });

  it('renders gallery with primary image ordered first and supports photo switching', () => {
    renderWithIntl(
      <VehicleGallery
        images={mockFullVehicle.images}
        vehicleTitle="Porsche 911 GT3 RS"
      />,
      'en',
    );

    expect(screen.getByTestId('vehicle-gallery')).toBeInTheDocument();
    expect(screen.getByText('Photo 1 of 2')).toBeInTheDocument();

    // Next photo action
    const nextBtn = screen.getByRole('button', { name: 'Next Photo' });
    fireEvent.click(nextBtn);
    expect(screen.getByText('Photo 2 of 2')).toBeInTheDocument();

    // Previous photo action
    const prevBtn = screen.getByRole('button', { name: 'Previous Photo' });
    fireEvent.click(prevBtn);
    expect(screen.getByText('Photo 1 of 2')).toBeInTheDocument();
  });

  it('renders branded fallback when gallery has zero images', () => {
    renderWithIntl(
      <VehicleGallery images={[]} vehicleTitle="Mercedes-AMG GT Black Series" />,
      'en',
    );

    expect(screen.getByTestId('vehicle-gallery-fallback')).toBeInTheDocument();
    expect(screen.getByText('Showroom Photography Pending')).toBeInTheDocument();
  });

  it('renders localized vehicle not found page with valid link to inventory catalog', () => {
    renderWithIntl(<VehicleNotFound />, 'en');

    expect(screen.getByTestId('vehicle-not-found')).toBeInTheDocument();
    expect(screen.getByText(enMessages.vehicleDetail.notFoundTitle)).toBeInTheDocument();

    const catalogLink = screen.getByRole('link');
    expect(catalogLink).toHaveAttribute('href', expect.stringContaining('/inventory'));
  });

  describe('Metadata Sanitization & Public Safety (DEF-01 Fix)', () => {
    it('removes [DEV-TEST] and [DEV-TEST FIXTURE] markers', () => {
      expect(sanitizeMetadataText('GT Black Series [DEV-TEST]')).toBe('GT Black Series');
      expect(
        sanitizeMetadataText('[DEV-TEST FIXTURE] Mercedes-AMG GT Black Series - Track record.'),
      ).toBe('Mercedes-AMG GT Black Series - Track record.');
    });

    it('performs case-insensitive marker removal', () => {
      expect(sanitizeMetadataText('Ferrari F8 [dev-test]')).toBe('Ferrari F8');
      expect(sanitizeMetadataText('[dev-test fixture] Sample description')).toBe(
        'Sample description',
      );
      expect(sanitizeMetadataText('[Dev-Test] Porsche 911')).toBe('Porsche 911');
    });

    it('removes Arabic development fixture markers', () => {
      expect(
        sanitizeMetadataText('[بيانات تجريبية للمطورين] فيراري إف 8 تريبوتو - سجل اختباري.'),
      ).toBe('فيراري إف 8 تريبوتو - سجل اختباري.');
    });

    it('normalizes multiple whitespace and trims edges', () => {
      expect(sanitizeMetadataText('  Ferrari   \t\n  F8   [DEV-TEST]   Tributo  ')).toBe(
        'Ferrari F8 Tributo',
      );
    });

    it('preserves ordinary legitimate vehicle names, trim information, and brackets', () => {
      expect(sanitizeMetadataText('Porsche 911 GT3 RS (Weissach Package)')).toBe(
        'Porsche 911 GT3 RS (Weissach Package)',
      );
      expect(sanitizeMetadataText('Ferrari F8 [Special Edition]')).toBe(
        'Ferrari F8 [Special Edition]',
      );
      expect(sanitizeMetadataText('Mercedes-AMG GT Black Series [Heritage Edition]')).toBe(
        'Mercedes-AMG GT Black Series [Heritage Edition]',
      );
      expect(sanitizeMetadataText('Aston Martin DBS 770 Ultimate [Coupe]')).toBe(
        'Aston Martin DBS 770 Ultimate [Coupe]',
      );
    });

    it('preserves legitimate text following or preceding a development marker', () => {
      expect(
        sanitizeMetadataText('[DEV-TEST] GT Black Series Track Edition with Carbon Aero'),
      ).toBe('GT Black Series Track Edition with Carbon Aero');
      expect(
        sanitizeMetadataText(
          '[DEV-TEST FIXTURE] Twin-Turbo V8 engine with [Stage 2] factory aerodynamics package.',
        ),
      ).toBe('Twin-Turbo V8 engine with [Stage 2] factory aerodynamics package.');
      expect(
        sanitizeMetadataText(
          'Allocated vehicle [DEV-TEST] ready for VIP inspection in private showroom.',
        ),
      ).toBe('Allocated vehicle ready for VIP inspection in private showroom.');
    });

    it('returns empty string when sanitization strips the entire content', () => {
      expect(sanitizeMetadataText('[DEV-TEST]')).toBe('');
      expect(sanitizeMetadataText('   [DEV-TEST FIXTURE]   ')).toBe('');
      expect(sanitizeMetadataText(null)).toBe('');
      expect(sanitizeMetadataText(undefined)).toBe('');
    });

    it('generateMetadata produces clean English title and description without [DEV-TEST]', async () => {
      const devVehicle: Vehicle = {
        ...mockPriceOnRequestVehicle,
        model: 'GT Black Series [DEV-TEST]',
        trim: 'Track Edition',
        descriptionEn: '[DEV-TEST FIXTURE] Mercedes-AMG GT Black Series test record.',
      };

      vi.mocked(vehicleApi.getVehicleById).mockResolvedValueOnce(devVehicle);

      const metadata = await generateMetadata({
        params: { locale: 'en', id: devVehicle.id },
      });

      expect(metadata.title).toBe(
        '2023 Mercedes-AMG GT Black Series (Track Edition) | SHAHIN Motors',
      );
      expect(metadata.title).not.toContain('DEV-TEST');
      expect(metadata.description).toBe(
        'Mercedes-AMG GT Black Series test record.',
      );
      expect(metadata.description).not.toContain('DEV-TEST');
      expect(metadata.openGraph?.title).toBe(metadata.title);
      expect(metadata.openGraph?.description).toBe(metadata.description);
    });

    it('generateMetadata produces clean Arabic title and description without test markers', async () => {
      const devVehicleAr: Vehicle = {
        ...mockFullVehicle,
        model: '911 GT3 RS [DEV-TEST]',
        descriptionAr: '[بيانات تجريبية للمطورين] بورشه 911 جي تي 3 آر إس للأداء الأقصى.',
      };

      vi.mocked(vehicleApi.getVehicleById).mockResolvedValueOnce(devVehicleAr);

      const metadata = await generateMetadata({
        params: { locale: 'ar', id: devVehicleAr.id },
      });

      expect(metadata.title).toBe(
        '2024 Porsche 911 GT3 RS (Weissach Package) | شاهين موتورز',
      );
      expect(metadata.title).not.toContain('DEV-TEST');
      expect(metadata.description).toBe('بورشه 911 جي تي 3 آر إس للأداء الأقصى.');
      expect(metadata.description).not.toContain('بيانات تجريبية للمطورين');
      expect(metadata.openGraph?.title).toBe(metadata.title);
      expect(metadata.openGraph?.description).toBe(metadata.description);
    });

    it('generateMetadata provides safe localized fallback when description is empty after sanitization', async () => {
      const devVehicleEmptyDesc: Vehicle = {
        ...mockFullVehicle,
        model: '911 GT3 RS [DEV-TEST]',
        descriptionEn: '[DEV-TEST FIXTURE]',
      };

      vi.mocked(vehicleApi.getVehicleById).mockResolvedValueOnce(devVehicleEmptyDesc);

      const metadata = await generateMetadata({
        params: { locale: 'en', id: devVehicleEmptyDesc.id },
      });

      expect(metadata.description).toBe(
        'Explore the 2024 Porsche 911 GT3 RS (Weissach Package) available at SHAHIN Motors.',
      );
      expect(metadata.description).not.toContain('DEV-TEST');
    });
  });
});

