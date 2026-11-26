import { env } from '../env';

export interface VehicleBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  country: string;
  description?: string | null;
  _count?: {
    vehicles: number;
  };
}

export interface VehicleImage {
  id: string;
  vehicleId: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
  variants?: Record<string, unknown> | null;
}

export interface Vehicle {
  id: string;
  brandId: string;
  model: string;
  trim: string | null;
  year: number;
  price: string | null;
  isPriceOnRequest: boolean;
  currency: string;
  mileage: number;
  mileageUnit: string;
  bodyType: string;
  fuelType: string;
  transmission: string;
  drivetrain: string | null;
  engineSize: string | null;
  powerHp: number | null;
  exteriorColor: string;
  interiorColor: string;
  status: 'AVAILABLE' | 'RESERVED';
  isFeatured: boolean;
  isPublished: boolean;
  specifications: Record<string, unknown> | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  createdAt: string;
  updatedAt: string;
  brand: VehicleBrand;
  images: VehicleImage[];
  primaryImage: VehicleImage | null;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  timestamp: string;
  path: string;
  error: string | string[];
}

export interface PaginatedVehicles {
  items: Vehicle[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface VehicleQueryParams {
  brandSlug?: string;
  search?: string;
  bodyType?: string;
  fuelType?: string;
  transmission?: string;
  minYear?: number;
  maxYear?: number;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
  status?: 'AVAILABLE' | 'RESERVED';
  page?: number;
  limit?: number;
  sortBy?: 'price_asc' | 'price_desc' | 'year_desc' | 'created_desc';
}

export class VehicleApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'VehicleApiError';
  }
}

/**
 * Returns the base API URL without trailing slash.
 */
function getApiBaseUrl(): string {
  const url = env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new VehicleApiError(
      'Configuration error: NEXT_PUBLIC_API_URL is missing or unconfigured.',
    );
  }
  return url.replace(/\/+$/, '');
}

/**
 * Fetches a list of published vehicles from the public inventory API.
 * Never returns fabricated or mock records on failure.
 */
export async function getVehicles(
  params: VehicleQueryParams = {},
  fetchOptions?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } },
): Promise<PaginatedVehicles> {
  const baseUrl = getApiBaseUrl();
  const searchParams = new URLSearchParams();

  if (params.brandSlug) searchParams.set('brandSlug', params.brandSlug);
  if (params.search) searchParams.set('search', params.search);
  if (params.bodyType) searchParams.set('bodyType', params.bodyType);
  if (params.fuelType) searchParams.set('fuelType', params.fuelType);
  if (params.transmission) searchParams.set('transmission', params.transmission);
  if (params.minYear !== undefined) searchParams.set('minYear', String(params.minYear));
  if (params.maxYear !== undefined) searchParams.set('maxYear', String(params.maxYear));
  if (params.minPrice !== undefined) searchParams.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined) searchParams.set('maxPrice', String(params.maxPrice));
  if (params.isFeatured !== undefined) searchParams.set('isFeatured', String(params.isFeatured));
  if (params.status) searchParams.set('status', params.status);
  if (params.page !== undefined) searchParams.set('page', String(params.page));
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params.sortBy) searchParams.set('sortBy', params.sortBy);

  const queryString = searchParams.toString();
  const url = `${baseUrl}/vehicles${queryString ? `?${queryString}` : ''}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...(fetchOptions?.headers || {}),
      },
    });
  } catch (networkError: unknown) {
    const errorMsg = networkError instanceof Error ? networkError.message : 'Network request failed';
    throw new VehicleApiError(`Failed to reach vehicle inventory service: ${errorMsg}`, undefined, networkError);
  }

  if (!response.ok) {
    let errorDetails: unknown;
    let message = `API request failed with HTTP ${response.status}`;
    try {
      const errorJson = (await response.json()) as ApiErrorResponse;
      errorDetails = errorJson;
      if (errorJson.error) {
        message = Array.isArray(errorJson.error) ? errorJson.error.join(', ') : errorJson.error;
      }
    } catch {
      // response was not JSON
    }
    throw new VehicleApiError(message, response.status, errorDetails);
  }

  let body: ApiSuccessResponse<PaginatedVehicles>;
  try {
    body = (await response.json()) as ApiSuccessResponse<PaginatedVehicles>;
  } catch (parseError: unknown) {
    throw new VehicleApiError('Invalid JSON response returned by inventory API', response.status, parseError);
  }

  if (!body || body.success !== true || !body.data || !Array.isArray(body.data.items)) {
    throw new VehicleApiError('Malformed API response structure from inventory endpoint', response.status, body);
  }

  return body.data;
}

/**
 * Fetches featured, published vehicles for homepage presentation.
 * Uses 30-second ISR revalidation window for reasonable live update visibility.
 */
export async function getFeaturedVehicles(
  limit = 6,
  options?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } },
): Promise<Vehicle[]> {
  const result = await getVehicles(
    {
      isFeatured: true,
      limit,
    },
    {
      next: { revalidate: 30 },
      ...options,
    },
  );

  return result.items;
}

/**
 * Fetches available brands for catalog filters and marque discovery.
 * Safe fallback returns empty array by default unless throwOnError is explicitly specified.
 */
export async function getBrands(
  fetchOptions?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } },
  options?: { throwOnError?: boolean },
): Promise<VehicleBrand[]> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/brands`, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...(fetchOptions?.headers || {}),
      },
    });

    if (!response.ok) {
      if (options?.throwOnError) {
        throw new VehicleApiError(`Failed to fetch brands with HTTP ${response.status}`, response.status);
      }
      return [];
    }

    const body = await response.json();
    return body.data || [];
  } catch (err: unknown) {
    if (options?.throwOnError) {
      if (err instanceof VehicleApiError) throw err;
      const errorMsg = err instanceof Error ? err.message : 'Network request failed';
      throw new VehicleApiError(`Failed to reach brands service: ${errorMsg}`, undefined, err);
    }
    return [];
  }
}

/**
 * Fetches a single published vehicle by its unique ID.
 * Returns null if the vehicle is not found (404), unpublished, or SOLD.
 */
export async function getVehicleById(
  id: string,
  fetchOptions?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } },
): Promise<Vehicle | null> {
  if (!id || typeof id !== 'string') return null;

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/vehicles/${encodeURIComponent(id)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...(fetchOptions?.headers || {}),
      },
    });
  } catch (networkError: unknown) {
    const errorMsg =
      networkError instanceof Error ? networkError.message : 'Network request failed';
    throw new VehicleApiError(
      `Failed to reach vehicle inventory service: ${errorMsg}`,
      undefined,
      networkError,
    );
  }

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    let errorDetails: unknown;
    let message = `API request failed with HTTP ${response.status}`;
    try {
      const errorJson = (await response.json()) as ApiErrorResponse;
      errorDetails = errorJson;
      if (errorJson.error) {
        message = Array.isArray(errorJson.error) ? errorJson.error.join(', ') : errorJson.error;
      }
    } catch {
      // response was not JSON
    }
    throw new VehicleApiError(message, response.status, errorDetails);
  }

  let body: ApiSuccessResponse<Vehicle>;
  try {
    body = (await response.json()) as ApiSuccessResponse<Vehicle>;
  } catch (parseError: unknown) {
    throw new VehicleApiError(
      'Invalid JSON response returned by vehicle detail endpoint',
      response.status,
      parseError,
    );
  }

  if (!body || body.success !== true || !body.data) {
    throw new VehicleApiError(
      'Malformed API response structure from vehicle detail endpoint',
      response.status,
      body,
    );
  }

  return body.data;
}
