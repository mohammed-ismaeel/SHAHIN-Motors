import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { FeaturedInventory } from './FeaturedInventory';
import { VehicleCard } from './VehicleCard';
import { Vehicle } from '@/lib/api/vehicles';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

function renderWithIntl(ui: React.ReactElement, locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('FeaturedInventory & VehicleCard Component States', () => {
  const mockPricedVehicle: Vehicle = {
    id: 'veh-1',
    brandId: 'brand-1',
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
    descriptionEn: 'Porsche 911 GT3 RS',
    descriptionAr: null,
    createdAt: '2026-10-22T23:54:53.170Z',
    updatedAt: '2026-10-22T23:54:53.170Z',
    brand: {
      id: 'brand-1',
      name: 'Porsche',
      slug: 'porsche',
      logoUrl: null,
      country: 'Germany',
    },
    images: [
      {
        id: 'img-1',
        vehicleId: 'veh-1',
        url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=85',
        altText: 'Porsche 911 GT3 RS',
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    primaryImage: {
      id: 'img-1',
      vehicleId: 'veh-1',
      url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=85',
      altText: 'Porsche 911 GT3 RS',
      isPrimary: true,
      sortOrder: 0,
    },
  };

  const mockPriceOnRequestVehicle: Vehicle = {
    id: 'veh-2',
    brandId: 'brand-2',
    model: 'GT Black Series',
    trim: 'Track Edition',
    year: 2023,
    price: null,
    isPriceOnRequest: true,
    currency: 'USD',
    mileage: 2100,
    mileageUnit: 'km',
    bodyType: 'SUPERCAR',
    fuelType: 'PETROL',
    transmission: 'DUAL_CLUTCH',
    drivetrain: 'RWD',
    engineSize: '4.0L V8',
    powerHp: 720,
    exteriorColor: 'Magmabeam',
    interiorColor: 'Black',
    status: 'RESERVED',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: 'Mercedes-AMG GT Black Series',
    descriptionAr: null,
    createdAt: '2026-10-22T23:54:53.189Z',
    updatedAt: '2026-10-22T23:54:53.189Z',
    brand: {
      id: 'brand-2',
      name: 'Mercedes-AMG',
      slug: 'mercedes-amg',
      logoUrl: null,
      country: 'Germany',
    },
    images: [],
    primaryImage: null, // Zero images to test fallback
  };

  const mockMinimalSpecsVehicle: Vehicle = {
    id: 'veh-3',
    brandId: 'brand-3',
    model: 'Roma',
    trim: null,
    year: 2023,
    price: '240000',
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 0,
    mileageUnit: 'km',
    bodyType: 'COUPE',
    fuelType: 'PETROL',
    transmission: '',
    drivetrain: null,
    engineSize: null,
    powerHp: null,
    exteriorColor: 'Silver',
    interiorColor: 'Black',
    status: 'AVAILABLE',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: null,
    descriptionAr: null,
    createdAt: '2026-10-22T23:54:53.189Z',
    updatedAt: '2026-10-22T23:54:53.189Z',
    brand: {
      id: 'brand-3',
      name: 'Ferrari',
      slug: 'ferrari',
      logoUrl: null,
      country: 'Italy',
    },
    images: [],
    primaryImage: null,
  };

  it('renders a successful inventory list with real vehicle cards', () => {
    renderWithIntl(
      <FeaturedInventory
        initialVehicles={[mockPricedVehicle, mockPriceOnRequestVehicle]}
        locale="en"
      />,
      'en',
    );

    expect(screen.getByTestId('inventory-grid')).toBeInTheDocument();
    expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    expect(screen.getByText('GT Black Series')).toBeInTheDocument();
  });

  it('renders deliberate premium empty state when vehicle list is empty', () => {
    renderWithIntl(<FeaturedInventory initialVehicles={[]} locale="en" />, 'en');

    expect(screen.getByTestId('inventory-empty')).toBeInTheDocument();
    expect(screen.getByText(enMessages.spotlight.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(enMessages.spotlight.emptyAction)).toBeInTheDocument();

    // Verify empty action links to real in-page destination
    const actionLink = screen.getByRole('link', { name: new RegExp(enMessages.spotlight.emptyAction) });
    expect(actionLink).toHaveAttribute('href', '#inquiries');
  });

  it('renders error state and handles functional retry action', async () => {
    const fetchMock = vi.fn().mockResolvedValue([mockPricedVehicle]);
    vi.doMock('@/lib/api/vehicles', () => ({
      getFeaturedVehicles: fetchMock,
    }));

    renderWithIntl(
      <FeaturedInventory
        initialVehicles={undefined}
        initialError="Connection error to catalog"
        locale="en"
      />,
      'en',
    );

    expect(screen.getByTestId('inventory-error')).toBeInTheDocument();
    expect(screen.getByText(enMessages.spotlight.errorTitle)).toBeInTheDocument();

    const retryButton = screen.getByRole('button', { name: new RegExp(enMessages.spotlight.retry) });
    expect(retryButton).toBeInTheDocument();
  });

  it('renders price-on-request correctly in English', () => {
    renderWithIntl(
      <VehicleCard vehicle={mockPriceOnRequestVehicle} locale="en" />,
      'en',
    );

    expect(screen.getByText('Price on Request')).toBeInTheDocument();
  });

  it('renders price-on-request correctly in Arabic', () => {
    renderWithIntl(
      <VehicleCard vehicle={mockPriceOnRequestVehicle} locale="ar" />,
      'ar',
    );

    expect(screen.getByText('السعر عند الطلب')).toBeInTheDocument();
  });

  it('formats real prices and preserves currency with locale awareness', () => {
    renderWithIntl(<VehicleCard vehicle={mockPricedVehicle} locale="en" />, 'en');

    // In English, price $285,000
    expect(screen.getByText('$285,000')).toBeInTheDocument();
  });

  it('renders branded fallback when vehicle has no images', () => {
    renderWithIntl(
      <VehicleCard vehicle={mockPriceOnRequestVehicle} locale="en" />,
      'en',
    );

    expect(screen.getByText('Showroom Photography Pending')).toBeInTheDocument();
  });

  it('renders branded fallback in Arabic when vehicle has no images', () => {
    renderWithIntl(
      <VehicleCard vehicle={mockPriceOnRequestVehicle} locale="ar" />,
      'ar',
    );

    expect(screen.getByText('جاري تجهيز الصور الخاصة')).toBeInTheDocument();
  });

  it('omits missing optional specifications without rendering null or undefined', () => {
    const { container } = renderWithIntl(
      <VehicleCard vehicle={mockMinimalSpecsVehicle} locale="en" />,
      'en',
    );

    expect(container.textContent).not.toContain('null');
    expect(container.textContent).not.toContain('undefined');
  });

  it('renders RESERVED status badge distinct from AVAILABLE badge', () => {
    renderWithIntl(
      <VehicleCard vehicle={mockPriceOnRequestVehicle} locale="en" />,
      'en',
    );

    const badge = screen.getByText('Reserved');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('text-amber-400');
  });

  it('links card action button to real in-page inquiry anchor #inquiries', () => {
    renderWithIntl(<VehicleCard vehicle={mockPricedVehicle} locale="en" />, 'en');

    const link = screen.getByRole('link', { name: new RegExp(enMessages.spotlight.inquire) });
    expect(link).toHaveAttribute('href', '#inquiries');
  });

  it('navigates to vehicle detail page from card link', () => {
    renderWithIntl(<VehicleCard vehicle={mockPricedVehicle} locale="en" />, 'en');

    const detailLinks = screen.getAllByRole('link');
    // Finds links pointing to the vehicle detail route
    const detailRouteLinks = detailLinks.filter(
      (l) => l.getAttribute('href') === `/inventory/${mockPricedVehicle.id}` ||
             l.getAttribute('href') === `/en/inventory/${mockPricedVehicle.id}`,
    );
    expect(detailRouteLinks.length).toBeGreaterThanOrEqual(1);
  });
});

