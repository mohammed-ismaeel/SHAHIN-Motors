import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getVehicles, getBrands, PaginatedVehicles, VehicleBrand, VehicleQueryParams } from '@/lib/api/vehicles';
import { CatalogView } from '@/components/inventory/CatalogView';
import { getAlternateUrls } from '@/lib/seo';

interface InventoryPageProps {
  params: {
    locale: string;
  };
  searchParams: {
    page?: string;
    limit?: string;
    brandSlug?: string;
    search?: string;
    bodyType?: string;
    fuelType?: string;
    transmission?: string;
    minYear?: string;
    maxYear?: string;
    minPrice?: string;
    maxPrice?: string;
    status?: string;
    sortBy?: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'catalog' });
  const common = await getTranslations({ locale, namespace: 'common' });
  const alternates = getAlternateUrls('/inventory', locale);

  const title = `${t('title')} | ${common('brandName')}`;
  const description = t('subtitle');

  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
    },
  };
}

export default async function InventoryPage({
  params: { locale },
  searchParams,
}: InventoryPageProps) {
  setRequestLocale(locale);

  // Safe parsing helper functions for URL query strings
  const parsePositiveInt = (val?: string, fallback?: number) => {
    if (!val) return fallback;
    const num = parseInt(val, 10);
    return Number.isFinite(num) && num > 0 ? num : fallback;
  };

  const parseYear = (val?: string) => {
    if (!val) return undefined;
    const num = parseInt(val, 10);
    return Number.isFinite(num) && num >= 1990 ? num : undefined;
  };

  const parsePrice = (val?: string) => {
    if (!val) return undefined;
    const num = parseFloat(val);
    return Number.isFinite(num) && num >= 0 ? num : undefined;
  };

  const allowedSorts = ['price_asc', 'price_desc', 'year_desc', 'created_desc'];
  const parsedSort = allowedSorts.includes(searchParams.sortBy || '')
    ? (searchParams.sortBy as VehicleQueryParams['sortBy'])
    : 'created_desc';

  // Parse server-side search params safely into VehicleQueryParams
  const parsedFilters: VehicleQueryParams = {
    page: parsePositiveInt(searchParams.page, 1),
    limit: parsePositiveInt(searchParams.limit, 12),
    brandSlug: searchParams.brandSlug || undefined,
    search: searchParams.search ? searchParams.search.trim() : undefined,
    bodyType: searchParams.bodyType || undefined,
    fuelType: searchParams.fuelType || undefined,
    transmission: searchParams.transmission || undefined,
    minYear: parseYear(searchParams.minYear),
    maxYear: parseYear(searchParams.maxYear),
    minPrice: parsePrice(searchParams.minPrice),
    maxPrice: parsePrice(searchParams.maxPrice),
    status:
      searchParams.status === 'AVAILABLE' || searchParams.status === 'RESERVED'
        ? searchParams.status
        : undefined,
    sortBy: parsedSort,
  };

  let initialData: PaginatedVehicles | undefined;
  let initialError: string | null = null;
  let brands: VehicleBrand[] = [];

  try {
    const [vehiclesResult, brandsResult] = await Promise.all([
      getVehicles(parsedFilters, { next: { revalidate: 30 } }),
      getBrands({ next: { revalidate: 300 } }),
    ]);
    initialData = vehiclesResult;
    brands = brandsResult;
  } catch (err: unknown) {
    initialError = err instanceof Error ? err.message : 'Failed to retrieve inventory collection';
  }

  return (
    <CatalogView
      initialData={initialData}
      initialFilters={parsedFilters}
      initialError={initialError}
      brands={brands}
      locale={locale}
    />
  );
}
