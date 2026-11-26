import type { MetadataRoute } from 'next';
import { getVehicles, getBrands } from '@/lib/api/vehicles';
import { routing } from '@/i18n/routing';
import { getSiteUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const locales = routing.locales; // ['en', 'ar']
  const staticPaths = [
    '',
    '/inventory',
    '/brands',
    '/services',
    '/about',
    '/faq',
    '/contact',
  ];

  const entries: MetadataRoute.Sitemap = [];

  // 1. Static Localized Pages
  for (const path of staticPaths) {
    for (const locale of locales) {
      entries.push({
        url: `${siteUrl}/${locale}${path}`,
        lastModified: new Date(),
        changeFrequency: path === '' ? 'daily' : 'weekly',
        priority: path === '' ? 1.0 : path === '/inventory' ? 0.9 : 0.7,
      });
    }
  }

  // 2. Dynamic Published Vehicles (Safely paginated across all pages)
  try {
    let currentPage = 1;
    let totalPages = 1;
    const maxPages = 20; // Safe upper bound (up to 2,000 vehicles at limit 100) to prevent unbounded loops

    while (currentPage <= totalPages && currentPage <= maxPages) {
      const vehiclesData = await getVehicles({ page: currentPage, limit: 100 });
      if (vehiclesData && Array.isArray(vehiclesData.items) && vehiclesData.items.length > 0) {
        for (const vehicle of vehiclesData.items) {
          if (vehicle.id) {
            for (const locale of locales) {
              entries.push({
                url: `${siteUrl}/${locale}/inventory/${vehicle.id}`,
                lastModified: vehicle.updatedAt ? new Date(vehicle.updatedAt) : new Date(),
                changeFrequency: 'daily',
                priority: 0.8,
              });
            }
          }
        }
        totalPages = vehiclesData.meta?.totalPages || 1;
        currentPage++;
      } else {
        break;
      }
    }
  } catch (err: unknown) {
    // Graceful fallback: Do not fail sitemap generation if vehicle service is unreachable
    console.warn('[sitemap] Failed to fetch vehicles for sitemap generation:', err);
  }

  // 3. Dynamic Published Brands
  try {
    const brands = await getBrands();
    if (brands && Array.isArray(brands)) {
      for (const brand of brands) {
        if (brand.slug) {
          for (const locale of locales) {
            entries.push({
              url: `${siteUrl}/${locale}/brands/${brand.slug}`,
              lastModified: new Date(),
              changeFrequency: 'weekly',
              priority: 0.7,
            });
          }
        }
      }
    }
  } catch (err: unknown) {
    console.warn('[sitemap] Failed to fetch brands for sitemap generation:', err);
  }

  return entries;
}
