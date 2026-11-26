export type MediaImageVariant = 'thumb' | 'medium' | 'large';

export interface ImageWithVariants {
  url: string;
  variants?: Record<string, { url?: string }> | null;
}

/**
 * Resolves an optimized image URL for a given vehicle/media asset in the Admin dashboard.
 * - For local uploads (/uploads/vehicles/), appends the ?size= parameter so the backend
 *   serves the responsive WebP variant (thumb: 320w, medium: 800w, large: 1600w).
 * - For external Unsplash URLs, configures optimal width and format parameters.
 * - If passed an image object with variants, extracts the variant URL directly if available.
 */
export function getOptimizedImageUrl(
  imageOrUrl: string | ImageWithVariants | null | undefined,
  variant?: MediaImageVariant,
): string {
  if (!imageOrUrl) return '';

  const rawUrl = typeof imageOrUrl === 'string' ? imageOrUrl : imageOrUrl.url;
  if (!rawUrl) return '';

  // Check if image object has pre-computed variant URL
  if (
    typeof imageOrUrl === 'object' &&
    imageOrUrl.variants &&
    variant &&
    imageOrUrl.variants[variant]?.url
  ) {
    return imageOrUrl.variants[variant]!.url!;
  }

  if (!variant) return rawUrl;

  // Local media delivery endpoint
  if (rawUrl.includes('/uploads/vehicles/')) {
    try {
      const isRelative = rawUrl.startsWith('/');
      const parsedUrl = new URL(rawUrl, 'http://localhost');
      parsedUrl.searchParams.set('size', variant);
      if (isRelative) {
        return `${parsedUrl.pathname}${parsedUrl.search}`;
      }
      return parsedUrl.toString();
    } catch {
      const separator = rawUrl.includes('?') ? '&' : '?';
      return `${rawUrl}${separator}size=${variant}`;
    }
  }

  // External Unsplash URLs
  if (rawUrl.includes('images.unsplash.com')) {
    const widthMap: Record<MediaImageVariant, number> = {
      thumb: 320,
      medium: 800,
      large: 1600,
    };
    try {
      const parsedUrl = new URL(rawUrl);
      parsedUrl.searchParams.set('w', widthMap[variant].toString());
      parsedUrl.searchParams.set('auto', 'format');
      return parsedUrl.toString();
    } catch {
      return rawUrl;
    }
  }

  return rawUrl;
}
