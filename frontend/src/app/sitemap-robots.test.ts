import { describe, it, expect, vi, beforeEach } from 'vitest';
import sitemap from './sitemap';
import robots from './robots';
import * as vehicleApi from '@/lib/api/vehicles';
import { getSiteUrl, getAlternateUrls } from '@/lib/seo';

describe('SEO Foundation: sitemap.ts & robots.ts', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  describe('robots.ts', () => {
    it('generates compliant robots directives and sitemap pointer', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com';
      const result = robots();

      expect(result.sitemap).toBe('https://ztrmotors.com/sitemap.xml');
      expect(result.rules).toEqual([
        {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/api/', '/_next/'],
        },
      ]);
    });

    it('falls back safely to default domain if siteUrl is unconfigured or localhost', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
      const result = robots();

      expect(result.sitemap).toBe('https://ztrmotors.com/sitemap.xml');
    });
  });

  describe('sitemap.ts', () => {
    it('generates localized static routes, published vehicles, and brands', async () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com';

      vi.spyOn(vehicleApi, 'getVehicles').mockResolvedValue({
        items: [
          {
            id: 'veh-gt3-rs',
            brandId: 'brand-porsche',
            model: '911 GT3 RS',
            trim: null,
            year: 2024,
            price: '280000',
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
            exteriorColor: 'White',
            interiorColor: 'Black',
            status: 'AVAILABLE',
            isFeatured: true,
            isPublished: true,
            specifications: null,
            descriptionEn: null,
            descriptionAr: null,
            createdAt: '2026-10-20T10:00:00.000Z',
            updatedAt: '2026-10-22T15:30:00.000Z',
            brand: {
              id: 'brand-porsche',
              name: 'Porsche',
              slug: 'porsche',
              logoUrl: null,
              country: 'Germany',
            },
            images: [],
            primaryImage: null,
          },
        ],
        meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
      });

      vi.spyOn(vehicleApi, 'getBrands').mockResolvedValue([
        {
          id: 'brand-porsche',
          name: 'Porsche',
          slug: 'porsche',
          logoUrl: null,
          country: 'Germany',
        },
      ]);

      const entries = await sitemap();

      // Check static routes for both locales
      const urls = entries.map((e) => e.url);

      expect(urls).toContain('https://ztrmotors.com/en');
      expect(urls).toContain('https://ztrmotors.com/ar');
      expect(urls).toContain('https://ztrmotors.com/en/inventory');
      expect(urls).toContain('https://ztrmotors.com/ar/inventory');
      expect(urls).toContain('https://ztrmotors.com/en/brands');
      expect(urls).toContain('https://ztrmotors.com/ar/brands');
      expect(urls).toContain('https://ztrmotors.com/en/services');
      expect(urls).toContain('https://ztrmotors.com/ar/services');
      expect(urls).toContain('https://ztrmotors.com/en/about');
      expect(urls).toContain('https://ztrmotors.com/ar/about');
      expect(urls).toContain('https://ztrmotors.com/en/faq');
      expect(urls).toContain('https://ztrmotors.com/ar/faq');
      expect(urls).toContain('https://ztrmotors.com/en/contact');
      expect(urls).toContain('https://ztrmotors.com/ar/contact');

      // Check dynamic published vehicle URLs
      expect(urls).toContain('https://ztrmotors.com/en/inventory/veh-gt3-rs');
      expect(urls).toContain('https://ztrmotors.com/ar/inventory/veh-gt3-rs');

      // Check dynamic brand URLs
      expect(urls).toContain('https://ztrmotors.com/en/brands/porsche');
      expect(urls).toContain('https://ztrmotors.com/ar/brands/porsche');
    });

    it('handles API errors gracefully without throwing', async () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com';

      vi.spyOn(vehicleApi, 'getVehicles').mockRejectedValue(new Error('Backend connection refused'));
      vi.spyOn(vehicleApi, 'getBrands').mockRejectedValue(new Error('Backend connection refused'));

      const entries = await sitemap();

      // Should still output all static routes
      expect(entries.length).toBeGreaterThanOrEqual(14); // 7 routes * 2 locales
    });

    it('paginates across multiple pages to collect all published vehicles', async () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com';

      const mockVehicle = (id: string, model: string): vehicleApi.Vehicle => ({
        id,
        brandId: 'b1',
        model,
        trim: null,
        year: 2024,
        price: '100000',
        isPriceOnRequest: false,
        currency: 'USD',
        mileage: 100,
        mileageUnit: 'km',
        bodyType: 'COUPE',
        fuelType: 'PETROL',
        transmission: 'AUTOMATIC',
        drivetrain: 'RWD',
        engineSize: null,
        powerHp: null,
        exteriorColor: 'Black',
        interiorColor: 'Black',
        status: 'AVAILABLE' as const,
        isFeatured: false,
        isPublished: true,
        specifications: null,
        descriptionEn: null,
        descriptionAr: null,
        createdAt: '2026-10-20T10:00:00.000Z',
        updatedAt: '2026-10-22T15:30:00.000Z',
        brand: { id: 'b1', name: 'Ferrari', slug: 'ferrari', logoUrl: null, country: 'Italy' },
        images: [],
        primaryImage: null,
      });

      const getVehiclesSpy = vi.spyOn(vehicleApi, 'getVehicles').mockImplementation(async (params) => {
        if (params?.page === 1) {
          return {
            items: [mockVehicle('veh-page-1', 'Ferrari Roma')],
            meta: { total: 2, page: 1, limit: 100, totalPages: 2 },
          };
        }
        if (params?.page === 2) {
          return {
            items: [mockVehicle('veh-page-2', 'Ferrari 296 GTB')],
            meta: { total: 2, page: 2, limit: 100, totalPages: 2 },
          };
        }
        return { items: [], meta: { total: 2, page: 3, limit: 100, totalPages: 2 } };
      });

      vi.spyOn(vehicleApi, 'getBrands').mockResolvedValue([]);

      const entries = await sitemap();
      const urls = entries.map((e) => e.url);

      expect(getVehiclesSpy).toHaveBeenCalledTimes(2);
      expect(urls).toContain('https://ztrmotors.com/en/inventory/veh-page-1');
      expect(urls).toContain('https://ztrmotors.com/ar/inventory/veh-page-1');
      expect(urls).toContain('https://ztrmotors.com/en/inventory/veh-page-2');
      expect(urls).toContain('https://ztrmotors.com/ar/inventory/veh-page-2');
    });
  });

  describe('seo.ts helpers', () => {
    it('returns production siteUrl and sanitizes trailing slashes', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com///';
      expect(getSiteUrl()).toBe('https://ztrmotors.com');
    });

    it('falls back to default domain when env is localhost', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
      expect(getSiteUrl()).toBe('https://ztrmotors.com');
    });

    it('generates localized canonical and hreflang alternates accurately', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://ztrmotors.com';

      const homeAlts = getAlternateUrls('/', 'en');
      expect(homeAlts.canonical).toBe('https://ztrmotors.com/en');
      expect(homeAlts.languages.en).toBe('https://ztrmotors.com/en');
      expect(homeAlts.languages.ar).toBe('https://ztrmotors.com/ar');
      expect(homeAlts.languages['x-default']).toBe('https://ztrmotors.com/en');

      const invAlts = getAlternateUrls('/inventory/veh-123', 'ar');
      expect(invAlts.canonical).toBe('https://ztrmotors.com/ar/inventory/veh-123');
      expect(invAlts.languages.en).toBe('https://ztrmotors.com/en/inventory/veh-123');
      expect(invAlts.languages.ar).toBe('https://ztrmotors.com/ar/inventory/veh-123');
      expect(invAlts.languages['x-default']).toBe('https://ztrmotors.com/en/inventory/veh-123');
    });
  });
});
