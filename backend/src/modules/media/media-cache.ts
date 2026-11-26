/**
 * Bounded in-memory publication cache with instant invalidation
 * for media delivery.
 * Caches vehicle and brand publication status (TTL: 60s, max 500 entries)
 * to eliminate repeated DB queries on high-traffic image delivery,
 * while supporting immediate invalidation when vehicles or brands are published/unpublished.
 */

export interface MediaPublicationEntry {
  isPublic: boolean;
  vehicleId?: string;
  brandId?: string;
  originalFilename?: string;
  expiresAt: number;
}

const MAX_CACHE_SIZE = 500;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds bounded TTL

let cacheEnabled = process.env.NODE_ENV !== 'test';

export function setMediaCacheEnabled(enabled: boolean): void {
  cacheEnabled = enabled;
}

const mediaPublicationCache = new Map<string, MediaPublicationEntry>();

/**
 * Retrieves cached publication status by image lookup key (filename or base identifier).
 */
export function getMediaPublicationCache(key: string): MediaPublicationEntry | undefined {
  if (!cacheEnabled) return undefined;
  const entry = mediaPublicationCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    mediaPublicationCache.delete(key);
    return undefined;
  }
  return entry;
}

/**
 * Stores publication status in the bounded cache.
 */
export function setMediaPublicationCache(
  key: string,
  entry: Omit<MediaPublicationEntry, 'expiresAt'>,
): void {
  if (!cacheEnabled) return;
  if (mediaPublicationCache.size >= MAX_CACHE_SIZE) {
    // Evict oldest entry
    const oldestKey = mediaPublicationCache.keys().next().value;
    if (oldestKey) {
      mediaPublicationCache.delete(oldestKey);
    }
  }
  mediaPublicationCache.set(key, {
    ...entry,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

/**
 * Instantly invalidates publication cache entries.
 * Can be called with specific vehicleId or brandId, or with no parameters to clear entirely.
 */
export function invalidateMediaPublicationCache(filter?: {
  vehicleId?: string;
  brandId?: string;
}): void {
  if (!filter || (!filter.vehicleId && !filter.brandId)) {
    mediaPublicationCache.clear();
    return;
  }
  for (const [key, entry] of mediaPublicationCache.entries()) {
    if (
      (filter.vehicleId && entry.vehicleId === filter.vehicleId) ||
      (filter.brandId && entry.brandId === filter.brandId)
    ) {
      mediaPublicationCache.delete(key);
    }
  }
}

/**
 * Resets the cache (primarily for unit tests).
 */
export function clearMediaPublicationCache(): void {
  mediaPublicationCache.clear();
}
