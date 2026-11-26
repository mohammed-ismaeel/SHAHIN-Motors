import { describe, it, expect } from 'vitest';
import { getOptimizedImageUrl } from './media';

describe('Admin getOptimizedImageUrl', () => {
  it('returns empty string when input is null, undefined, or empty', () => {
    expect(getOptimizedImageUrl(null)).toBe('');
    expect(getOptimizedImageUrl(undefined)).toBe('');
    expect(getOptimizedImageUrl('')).toBe('');
    expect(getOptimizedImageUrl({ url: '' })).toBe('');
  });

  it('returns original url if no variant is specified', () => {
    const url = 'http://localhost:4000/uploads/vehicles/porsche.jpg';
    expect(getOptimizedImageUrl(url)).toBe(url);
    expect(getOptimizedImageUrl({ url })).toBe(url);
  });

  it('appends size query parameter for local upload URLs', () => {
    const localUrl = 'http://localhost:4000/uploads/vehicles/porsche.jpg';
    expect(getOptimizedImageUrl(localUrl, 'thumb')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche.jpg?size=thumb',
    );
    expect(getOptimizedImageUrl(localUrl, 'medium')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche.jpg?size=medium',
    );
    expect(getOptimizedImageUrl(localUrl, 'large')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche.jpg?size=large',
    );
  });

  it('supports relative local upload paths', () => {
    const relativeUrl = '/uploads/vehicles/porsche.jpg';
    expect(getOptimizedImageUrl(relativeUrl, 'thumb')).toBe(
      '/uploads/vehicles/porsche.jpg?size=thumb',
    );
  });

  it('extracts pre-computed variant URL from image object if present', () => {
    const imgObj = {
      url: 'http://localhost:4000/uploads/vehicles/porsche.jpg',
      variants: {
        thumb: { url: 'http://localhost:4000/uploads/vehicles/porsche-thumb.webp' },
        medium: { url: 'http://localhost:4000/uploads/vehicles/porsche-medium.webp' },
      },
    };
    expect(getOptimizedImageUrl(imgObj, 'thumb')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche-thumb.webp',
    );
    expect(getOptimizedImageUrl(imgObj, 'medium')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche-medium.webp',
    );
    // Missing variant falls back to parameter
    expect(getOptimizedImageUrl(imgObj, 'large')).toBe(
      'http://localhost:4000/uploads/vehicles/porsche.jpg?size=large',
    );
  });

  it('configures width parameter for external Unsplash images', () => {
    const unsplashUrl = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80';
    const thumbResult = getOptimizedImageUrl(unsplashUrl, 'thumb');
    expect(thumbResult).toContain('w=320');
    expect(thumbResult).toContain('auto=format');

    const mediumResult = getOptimizedImageUrl(unsplashUrl, 'medium');
    expect(mediumResult).toContain('w=800');

    const largeResult = getOptimizedImageUrl(unsplashUrl, 'large');
    expect(largeResult).toContain('w=1600');
  });

  it('preserves other image URLs untouched', () => {
    const cdnUrl = 'https://cdn.example.com/photo.png';
    expect(getOptimizedImageUrl(cdnUrl, 'medium')).toBe(cdnUrl);
  });
});
