import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { CatalogView } from './CatalogView';
import { Vehicle, VehicleBrand, PaginatedVehicles } from '@/lib/api/vehicles';
import * as vehicleApi from '@/lib/api/vehicles';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

vi.mock('@/lib/api/vehicles', async () => {
  const actual = await vi.importActual<typeof vehicleApi>('@/lib/api/vehicles');
  return {
    ...actual,
    getVehicles: vi.fn(),
  };
});

function renderCatalog(
  props: Partial<React.ComponentProps<typeof CatalogView>>,
  locale = 'en',
) {
  const messages = locale === 'ar' ? arMessages : enMessages;
  const defaultProps: React.ComponentProps<typeof CatalogView> = {
    brands: mockBrands,
    locale,
    initialData: mockPaginatedData,
    initialFilters: {},
    initialError: null,
    ...props,
  };

  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CatalogView {...defaultProps} />
    </NextIntlClientProvider>,
  );
}

const mockBrands: VehicleBrand[] = [
  { id: 'b1', name: 'Porsche', slug: 'porsche', country: 'Germany', logoUrl: null },
  { id: 'b2', name: 'Ferrari', slug: 'ferrari', country: 'Italy', logoUrl: null },
];

const mockVehicles: Vehicle[] = [
  {
    id: 'veh-1',
    brandId: 'b1',
    model: '911 GT3 RS',
    trim: 'Weissach',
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
      id: 'b1',
      name: 'Porsche',
      slug: 'porsche',
      logoUrl: null,
      country: 'Germany',
    },
    images: [],
    primaryImage: null,
  },
  {
    id: 'veh-2',
    brandId: 'b2',
    model: 'SF90 Stradale',
    trim: 'Assetto Fiorano',
    year: 2023,
    price: null,
    isPriceOnRequest: true,
    currency: 'USD',
    mileage: 800,
    mileageUnit: 'km',
    bodyType: 'SUPERCAR',
    fuelType: 'HYBRID',
    transmission: 'DUAL_CLUTCH',
    drivetrain: 'AWD',
    engineSize: '4.0L V8 Twin-Turbo',
    powerHp: 986,
    exteriorColor: 'Rosso Corsa',
    interiorColor: 'Nero',
    status: 'RESERVED',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: 'Ferrari SF90 Stradale',
    descriptionAr: null,
    createdAt: '2026-10-22T23:54:53.189Z',
    updatedAt: '2026-10-22T23:54:53.189Z',
    brand: {
      id: 'b2',
      name: 'Ferrari',
      slug: 'ferrari',
      logoUrl: null,
      country: 'Italy',
    },
    images: [],
    primaryImage: null,
  },
];

const mockPaginatedData: PaginatedVehicles = {
  items: mockVehicles,
  meta: {
    total: 2,
    page: 1,
    limit: 12,
    totalPages: 1,
  },
};

describe('CatalogView Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders initial vehicles and result count correctly in English', () => {
    renderCatalog({});

    expect(screen.getAllByText('Porsche').length).toBeGreaterThan(0);
    expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    expect(screen.getAllByText('Ferrari').length).toBeGreaterThan(0);
    expect(screen.getByText('SF90 Stradale')).toBeInTheDocument();

    // Check price and price on request
    expect(screen.getByText('$285,000')).toBeInTheDocument();
    expect(screen.getByText('Price on Request')).toBeInTheDocument();

    // Check result counter
    expect(screen.getByText(/Showing 2 of 2 vehicles/i)).toBeInTheDocument();
  });

  it('renders correctly in Arabic locale', () => {
    renderCatalog({}, 'ar');

    expect(screen.getAllByText('Porsche').length).toBeGreaterThan(0);
    expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    expect(screen.getByText('السعر عند الطلب')).toBeInTheDocument();
    expect(screen.getAllByText('محجوز').length).toBeGreaterThan(0);
    expect(screen.getAllByText('متاح').length).toBeGreaterThan(0);
  });

  it('debounces text search and calls getVehicles with search term', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: [mockVehicles[0]],
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({});

    const searchInput = screen.getByPlaceholderText(/Search by marque or model.../i);
    fireEvent.change(searchInput, { target: { value: 'GT3' } });

    await waitFor(
      () => {
        expect(mockGetVehicles).toHaveBeenCalledWith(
          expect.objectContaining({
            search: 'GT3',
            page: 1,
          }),
          expect.anything(),
        );
      },
      { timeout: 1500 },
    );
  });

  it('filters by brand slug when brand is selected', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: [mockVehicles[1]],
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({});

    const brandSelect = screen.getByLabelText(/Marque/i);
    fireEvent.change(brandSelect, { target: { value: 'ferrari' } });

    await waitFor(() => {
      expect(mockGetVehicles).toHaveBeenCalledWith(
        expect.objectContaining({
          brandSlug: 'ferrari',
          page: 1,
        }),
        expect.anything(),
      );
    });
  });

  it('filters by body type when selected', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: mockVehicles,
      meta: { total: 2, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({});

    const bodyTypeSelect = screen.getByLabelText(/Body Style/i);
    fireEvent.change(bodyTypeSelect, { target: { value: 'SUPERCAR' } });

    await waitFor(() => {
      expect(mockGetVehicles).toHaveBeenCalledWith(
        expect.objectContaining({
          bodyType: 'SUPERCAR',
          page: 1,
        }),
        expect.anything(),
      );
    });
  });

  it('filters by status when selected', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: [mockVehicles[0]],
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({});

    const statusSelect = screen.getByLabelText(/Availability/i);
    fireEvent.change(statusSelect, { target: { value: 'AVAILABLE' } });

    await waitFor(() => {
      expect(mockGetVehicles).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'AVAILABLE',
          page: 1,
        }),
        expect.anything(),
      );
    });
  });

  it('renders empty results state with clear filters button when 0 vehicles match', () => {
    renderCatalog({
      initialData: {
        items: [],
        meta: { total: 0, page: 1, limit: 12, totalPages: 0 },
      },
      initialFilters: { search: 'NonExistentModel' },
    });

    expect(screen.getByText('No Vehicles Match Your Selection')).toBeInTheDocument();
    expect(screen.getAllByText('Reset Filters').length).toBeGreaterThan(0);
    expect(screen.getByText('Request Bespoke Sourcing')).toBeInTheDocument();
  });

  it('clears all filters when "Reset Filters" is clicked from empty state', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: mockVehicles,
      meta: { total: 2, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({
      initialData: {
        items: [],
        meta: { total: 0, page: 1, limit: 12, totalPages: 0 },
      },
      initialFilters: { search: 'NonExistent' },
    });

    const clearBtn = screen.getAllByText('Reset Filters')[0];
    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(mockGetVehicles).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 12,
          sortBy: 'created_desc',
        }),
        expect.anything(),
      );
    });
  });

  it('renders pagination and handles page change', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: [mockVehicles[1]],
      meta: { total: 15, page: 2, limit: 12, totalPages: 2 },
    });

    renderCatalog({
      initialData: {
        items: mockVehicles,
        meta: { total: 15, page: 1, limit: 12, totalPages: 2 },
      },
    });

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /Next/i });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(mockGetVehicles).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
        }),
        expect.anything(),
      );
    });
  });

  it('displays error state and retries on button click', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: mockVehicles,
      meta: { total: 2, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({
      initialData: undefined,
      initialError: 'Backend connection failed',
    });

    expect(screen.getByText('Unable to Load Live Inventory')).toBeInTheDocument();
    expect(screen.getByText('Backend connection failed')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Retry Connection/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getAllByText('Porsche').length).toBeGreaterThan(0);
    });
  });

  // --- Phase 3A.2 Fix Verification Tests ---

  it('prevents race conditions: when two requests resolve in reverse order, only the latest result is displayed', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);

    // Request 1 (slow) resolves with Ferrari after 150ms
    let resolveSlow: (val: PaginatedVehicles) => void;
    const slowPromise = new Promise<PaginatedVehicles>((resolve) => {
      resolveSlow = resolve;
    });

    // Request 2 (fast) resolves with Porsche after 20ms
    let resolveFast: (val: PaginatedVehicles) => void;
    const fastPromise = new Promise<PaginatedVehicles>((resolve) => {
      resolveFast = resolve;
    });

    mockGetVehicles
      .mockImplementationOnce(() => slowPromise)
      .mockImplementationOnce(() => fastPromise);

    renderCatalog({});

    const brandSelect = screen.getByLabelText(/Marque/i);

    // Fire Request 1 (ferrari)
    fireEvent.change(brandSelect, { target: { value: 'ferrari' } });

    // Fire Request 2 (porsche)
    fireEvent.change(brandSelect, { target: { value: 'porsche' } });

    // Fast request finishes FIRST
    resolveFast!({
      items: [mockVehicles[0]], // Porsche
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    await waitFor(() => {
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    });

    // Slow request finishes LATER with older result
    resolveSlow!({
      items: [mockVehicles[1]], // Ferrari
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    // Wait to confirm slow request is ignored and did NOT overwrite Porsche
    await new Promise((r) => setTimeout(r, 60));
    expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    expect(screen.queryByText('SF90 Stradale')).not.toBeInTheDocument();
  });

  it('stale request failures do not overwrite the current request state', async () => {
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);

    // Request 1 (slow error) rejects after delay
    let rejectSlow: (err: Error) => void;
    const slowPromise = new Promise<PaginatedVehicles>((_, reject) => {
      rejectSlow = reject;
    });

    // Request 2 (fast success) resolves immediately
    const fastPromise = Promise.resolve<PaginatedVehicles>({
      items: [mockVehicles[0]], // Porsche
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    mockGetVehicles
      .mockImplementationOnce(() => slowPromise)
      .mockImplementationOnce(() => fastPromise);

    renderCatalog({});

    const brandSelect = screen.getByLabelText(/Marque/i);

    // Trigger Request 1 (slow failure)
    fireEvent.change(brandSelect, { target: { value: 'ferrari' } });
    // Trigger Request 2 (fast success)
    fireEvent.change(brandSelect, { target: { value: 'porsche' } });

    // Fast request completes
    await waitFor(() => {
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    });

    // Now slow request rejects with error
    rejectSlow!(new Error('Stale network timeout'));

    // Verify error state is NOT shown because it belonged to an obsolete request
    await new Promise((r) => setTimeout(r, 60));
    expect(screen.queryByText('Unable to Load Live Inventory')).not.toBeInTheDocument();
    expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
  });

  it('synchronizes filter changes with the browser URL via replaceState', async () => {
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: [mockVehicles[1]],
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({});

    const brandSelect = screen.getByLabelText(/Marque/i);
    fireEvent.change(brandSelect, { target: { value: 'ferrari' } });

    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        '',
        expect.stringContaining('brandSlug=ferrari'),
      );
    });

    replaceStateSpy.mockRestore();
  });

  it('removes query parameters from URL when filters are cleared', async () => {
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    const mockGetVehicles = vi.mocked(vehicleApi.getVehicles);
    mockGetVehicles.mockResolvedValueOnce({
      items: mockVehicles,
      meta: { total: 2, page: 1, limit: 12, totalPages: 1 },
    });

    renderCatalog({
      initialData: {
        items: [],
        meta: { total: 0, page: 1, limit: 12, totalPages: 0 },
      },
      initialFilters: { search: 'TestSearch', brandSlug: 'porsche' },
    });

    const clearBtn = screen.getAllByText('Reset Filters')[0];
    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/en/inventory');
    });

    replaceStateSpy.mockRestore();
  });

  it('initializes from deep-link filters correctly', () => {
    renderCatalog({
      initialFilters: {
        brandSlug: 'ferrari',
        status: 'RESERVED',
        sortBy: 'price_asc',
      },
    });

    const brandSelect = screen.getByLabelText(/Marque/i) as HTMLSelectElement;
    expect(brandSelect.value).toBe('ferrari');

    const statusSelect = screen.getByLabelText(/Availability/i) as HTMLSelectElement;
    expect(statusSelect.value).toBe('RESERVED');

    const sortSelect = screen.getByLabelText(/Sort By/i) as HTMLSelectElement;
    expect(sortSelect.value).toBe('price_asc');
  });
});
