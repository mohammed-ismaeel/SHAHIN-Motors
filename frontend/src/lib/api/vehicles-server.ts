import * as React from 'react';
import {
  getVehicleById as getVehicleByIdRaw,
  getBrands as getBrandsRaw,
  Vehicle,
  VehicleBrand,
} from './vehicles';

// Safe wrapper for React.cache: active in React Server Components runtime, graceful passthrough in test/client environments
const serverCache =
  typeof React.cache === 'function'
    ? React.cache
    : <T extends (...args: any[]) => any>(fn: T): T => fn;

/**
 * Request-memoized getVehicleById for Server Components.
 * Deduplicates multiple calls across generateMetadata and Page render within the same request lifecycle.
 */
export const getCachedVehicleById = serverCache(
  async (id: string): Promise<Vehicle | null> => {
    return getVehicleByIdRaw(id, { next: { revalidate: 30 } });
  },
);

/**
 * Request-memoized getBrands for Server Components.
 * Deduplicates brand lookups across generateMetadata and BrandDetailPage.
 */
export const getCachedBrands = serverCache(
  async (): Promise<VehicleBrand[]> => {
    return getBrandsRaw({ next: { revalidate: 300 } });
  },
);
