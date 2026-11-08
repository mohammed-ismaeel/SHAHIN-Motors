import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getVehicles, getFeaturedVehicles, getVehicleById, getBrands, VehicleApiError } from './vehicles';

describe('Vehicle API Client', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  const mockVehicle = {
    id: 'e0000001-0000-0000-0000-000000000001',
    brandId: 'd0000001-0000-0000-0000-000000000001',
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
    status: 'AVAILABLE' as const,
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: 'Porsche 911 GT3 RS',
    descriptionAr: null,
    createdAt: '2026-10-22T23:54:53.170Z',
    updatedAt: '2026-10-22T23:54:53.170Z',
    brand: {
      id: 'd0000001-0000-0000-0000-000000000001',
      name: 'Porsche',
      slug: 'porsche',
      logoUrl: null,
      country: 'Germany',
    },
    images: [],
    primaryImage: null,
  };

  it('successfully fetches and parses vehicles collection', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          items: [mockVehicle],
          meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
        },
        timestamp: new Date().toISOString(),
      }),
    } as Response);

    const result = await getVehicles({ isFeatured: true });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/vehicles?isFeatured=true'),
      expect.any(Object),
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0].model).toBe('911 GT3 RS');
    expect(result.meta.total).toBe(1);
  });

  it('getFeaturedVehicles sets isFeatured=true and default limit=6', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          items: [mockVehicle],
          meta: { total: 1, page: 1, limit: 6, totalPages: 1 },
        },
        timestamp: new Date().toISOString(),
      }),
    } as Response);

    const items = await getFeaturedVehicles(6);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('isFeatured=true&limit=6'),
      expect.any(Object),
    );
    expect(items).toHaveLength(1);
  });

  it('throws VehicleApiError on HTTP error status with backend error message', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        success: false,
        statusCode: 400,
        error: ['status must be either AVAILABLE or RESERVED. SOLD vehicles are excluded from public inventory.'],
      }),
    } as Response);

    await expect(getVehicles()).rejects.toThrow(VehicleApiError);
    await expect(getVehicles()).rejects.toThrow(
      'status must be either AVAILABLE or RESERVED. SOLD vehicles are excluded from public inventory.',
    );
  });

  it('throws VehicleApiError on network failure', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(getVehicles()).rejects.toThrow(VehicleApiError);
    await expect(getVehicles()).rejects.toThrow(/Failed to reach vehicle inventory service/);
  });

  it('throws VehicleApiError on malformed response structure', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: false,
        data: null,
      }),
    } as Response);

    await expect(getVehicles()).rejects.toThrow(/Malformed API response structure/);
  });

  describe('getVehicleById', () => {
    it('successfully fetches and parses single vehicle by ID', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: mockVehicle,
          timestamp: new Date().toISOString(),
        }),
      } as Response);

      const result = await getVehicleById('e0000001-0000-0000-0000-000000000001');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/vehicles/e0000001-0000-0000-0000-000000000001'),
        expect.any(Object),
      );
      expect(result).not.toBeNull();
      expect(result?.model).toBe('911 GT3 RS');
    });

    it('returns null on HTTP 404 when vehicle is not found or unpublished/sold', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({
          success: false,
          statusCode: 404,
          error: 'Vehicle not found or unavailable',
        }),
      } as Response);

      const result = await getVehicleById('non-existent-id');
      expect(result).toBeNull();
    });

    it('returns null when id parameter is empty or non-string', async () => {
      const result = await getVehicleById('');
      expect(result).toBeNull();
    });

    it('throws VehicleApiError on HTTP 500 error', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({
          success: false,
          statusCode: 500,
          error: 'Internal server error',
        }),
      } as Response);

      await expect(getVehicleById('veh-err')).rejects.toThrow(VehicleApiError);
    });

    it('throws VehicleApiError on network failure', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network timeout'));

      await expect(getVehicleById('veh-net')).rejects.toThrow(VehicleApiError);
      await expect(getVehicleById('veh-net')).rejects.toThrow(/Failed to reach vehicle inventory service/);
    });

    it('throws VehicleApiError on malformed JSON response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('Unexpected token');
        },
      } as unknown as Response);

      await expect(getVehicleById('veh-json')).rejects.toThrow(VehicleApiError);
      await expect(getVehicleById('veh-json')).rejects.toThrow(/Invalid JSON response/);
    });
  });

  describe('getBrands', () => {
    const mockBrands = [
      { id: 'b1', name: 'Porsche', slug: 'porsche', country: 'Germany', logoUrl: null },
      { id: 'b2', name: 'Ferrari', slug: 'ferrari', country: 'Italy', logoUrl: null },
    ];

    it('returns brand array on successful API response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: mockBrands,
        }),
      } as Response);

      const brands = await getBrands();
      expect(brands).toEqual(mockBrands);
      expect(brands).toHaveLength(2);
    });

    it('returns empty array on HTTP error by default', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      } as Response);

      const brands = await getBrands();
      expect(brands).toEqual([]);
    });

    it('returns empty array on network failure by default', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

      const brands = await getBrands();
      expect(brands).toEqual([]);
    });

    it('throws VehicleApiError when throwOnError is enabled and HTTP error occurs', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
      } as Response);

      await expect(getBrands(undefined, { throwOnError: true })).rejects.toThrow(VehicleApiError);
      await expect(getBrands(undefined, { throwOnError: true })).rejects.toThrow(/HTTP 502/);
    });

    it('throws VehicleApiError when throwOnError is enabled and network fails', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Connection refused'));

      await expect(getBrands(undefined, { throwOnError: true })).rejects.toThrow(VehicleApiError);
      await expect(getBrands(undefined, { throwOnError: true })).rejects.toThrow(/Failed to reach brands service/);
    });
  });
});


