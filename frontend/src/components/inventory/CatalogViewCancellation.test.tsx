import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { CatalogView } from './CatalogView';
import { Vehicle, VehicleBrand, PaginatedVehicles } from '@/lib/api/vehicles';
import * as vehicleApi from '@/lib/api/vehicles';
import enMessages from '../../../messages/en.json';

vi.mock('@/lib/api/vehicles', async () => {
  const actual = await vi.importActual<typeof vehicleApi>('@/lib/api/vehicles');
  return {
    ...actual,
    getVehicles: vi.fn(),
  };
});

const mockBrands: VehicleBrand[] = [
  { id: 'b1', name: 'Porsche', slug: 'porsche', country: 'Germany', logoUrl: null },
  { id: 'b2', name: 'Ferrari', slug: 'ferrari', country: 'Italy', logoUrl: null },
];

const mockVehiclesA: Vehicle[] = [
  {
    id: 'veh-1',
    brandId: 'b1',
    model: '911 Carrera',
    trim: 'Base',
    year: 2024,
    price: '120000',
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 500,
    mileageUnit: 'km',
    bodyType: 'COUPE',
    fuelType: 'PETROL',
    transmission: 'AUTOMATIC',
    drivetrain: 'RWD',
    engineSize: '3.0L Flat-6',
    powerHp: 385,
    exteriorColor: 'White',
    interiorColor: 'Black',
    status: 'AVAILABLE',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: 'Porsche Carrera',
    descriptionAr: null,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
    brand: mockBrands[0],
    images: [],
    primaryImage: null,
  },
];

const mockVehiclesB: Vehicle[] = [
  {
    id: 'veh-2',
    brandId: 'b2',
    model: 'SF90 Stradale',
    trim: 'Assetto Fiorano',
    year: 2024,
    price: '550000',
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 100,
    mileageUnit: 'km',
    bodyType: 'SUPERCAR',
    fuelType: 'HYBRID',
    transmission: 'AUTOMATIC',
    drivetrain: 'AWD',
    engineSize: '4.0L V8',
    powerHp: 1000,
    exteriorColor: 'Rosso Corsa',
    interiorColor: 'Nero',
    status: 'AVAILABLE',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: 'Ferrari SF90',
    descriptionAr: null,
    createdAt: '2024-01-02',
    updatedAt: '2024-01-02',
    brand: mockBrands[1],
    images: [],
    primaryImage: null,
  },
];

describe('CatalogView Request Cancellation & Out-of-Order Hardening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aborts prior in-flight fetch and prevents slow earlier response from overwriting newer response', async () => {
    let resolveFirst: (data: any) => void = () => {};
    let signalFirst: AbortSignal | undefined;

    // First call (slow request)
    vi.mocked(vehicleApi.getVehicles).mockImplementationOnce((_params, options) => {
      signalFirst = options?.signal;
      return new Promise((resolve, reject) => {
        resolveFirst = resolve;
        options?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('The user aborted a request.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    // Second call (fast request)
    vi.mocked(vehicleApi.getVehicles).mockResolvedValueOnce({
      items: mockVehiclesB,
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    const { container } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <CatalogView
          brands={mockBrands}
          locale="en"
          initialData={{ items: mockVehiclesA, meta: { total: 1, page: 1, limit: 12, totalPages: 1 } }}
          initialFilters={{}}
          initialError={null}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('911 Carrera')).toBeInTheDocument();

    // Trigger filter change 1 (slow)
    const brandSelect = container.querySelector('#filter-brand') as HTMLSelectElement;
    expect(brandSelect).toBeTruthy();
    fireEvent.change(brandSelect, { target: { value: 'porsche' } });

    // Verify first request is in-flight
    expect(vehicleApi.getVehicles).toHaveBeenCalledTimes(1);

    // Trigger filter change 2 immediately (fast)
    fireEvent.change(brandSelect, { target: { value: 'ferrari' } });
    expect(vehicleApi.getVehicles).toHaveBeenCalledTimes(2);

    // The first signal must have been aborted
    expect(signalFirst?.aborted).toBe(true);

    // Wait for the second (fast) request to resolve
    await waitFor(() => {
      expect(screen.getByText('SF90 Stradale')).toBeInTheDocument();
    });

    // Now resolve the delayed first request (simulating late arrival over network)
    resolveFirst({
      items: mockVehiclesA,
      meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    // Wait briefly and verify the late response DID NOT overwrite the newer Ferrari data
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText('SF90 Stradale')).toBeInTheDocument();
    expect(screen.queryByText('911 Carrera')).not.toBeInTheDocument();

    // Verify no user-facing error message was rendered from AbortError
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('aborts pending in-flight request when component unmounts', async () => {
    let unmountSignal: AbortSignal | undefined;

    vi.mocked(vehicleApi.getVehicles).mockImplementationOnce((_params, options) => {
      unmountSignal = options?.signal;
      return new Promise(() => {}); // never resolves
    });

    const { container, unmount } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <CatalogView
          brands={mockBrands}
          locale="en"
          initialData={null as any}
          initialFilters={{}}
          initialError={null}
        />
      </NextIntlClientProvider>,
    );

    // Filter change triggers loadVehicles
    const brandSelect = container.querySelector('#filter-brand') as HTMLSelectElement;
    expect(brandSelect).toBeTruthy();
    fireEvent.change(brandSelect, { target: { value: 'porsche' } });

    expect(vehicleApi.getVehicles).toHaveBeenCalledTimes(1);
    expect(unmountSignal?.aborted).toBe(false);

    // Unmount component while fetch is still in-flight
    unmount();

    // Signal must be aborted on unmount
    expect(unmountSignal?.aborted).toBe(true);
  });
});
