'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import {
  PaginatedVehicles,
  VehicleBrand,
  VehicleQueryParams,
  getVehicles,
} from '@/lib/api/vehicles';
import { VehicleCard } from './VehicleCard';
import { VehicleCardSkeleton } from './VehicleCardSkeleton';
import { CatalogFilters } from './CatalogFilters';
import { CatalogPagination } from './CatalogPagination';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/routing';
import { AlertCircle, RefreshCw, Sparkles, ShieldCheck, SearchX } from 'lucide-react';

interface CatalogViewProps {
  initialData?: PaginatedVehicles;
  initialFilters?: VehicleQueryParams;
  initialError?: string | null;
  brands: VehicleBrand[];
  locale: string;
}

/**
 * Builds a clean query string from active filters, omitting defaults.
 */
function syncFiltersToUrl(filters: VehicleQueryParams, locale: string) {
  if (typeof window === 'undefined') return;

  const params = new URLSearchParams();
  if (filters.brandSlug) params.set('brandSlug', filters.brandSlug);
  if (filters.search) params.set('search', filters.search);
  if (filters.bodyType) params.set('bodyType', filters.bodyType);
  if (filters.fuelType) params.set('fuelType', filters.fuelType);
  if (filters.transmission) params.set('transmission', filters.transmission);
  if (filters.minYear !== undefined) params.set('minYear', String(filters.minYear));
  if (filters.maxYear !== undefined) params.set('maxYear', String(filters.maxYear));
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  if (filters.status) params.set('status', filters.status);
  if (filters.sortBy && filters.sortBy !== 'created_desc') params.set('sortBy', filters.sortBy);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));

  const query = params.toString();
  const basePath = `/${locale}/inventory`;
  const nextUrl = query ? `${basePath}?${query}` : basePath;

  const currentPath = window.location.pathname + window.location.search;
  if (currentPath !== nextUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function CatalogView({
  initialData,
  initialFilters = {},
  initialError = null,
  brands,
  locale,
}: CatalogViewProps) {
  const t = useTranslations('catalog');
  const spotlight = useTranslations('spotlight');

  const [filters, setFilters] = useState<VehicleQueryParams>({
    page: 1,
    limit: 12,
    sortBy: 'created_desc',
    ...initialFilters,
  });

  const [data, setData] = useState<PaginatedVehicles | null>(initialData || null);
  const [isLoading, setIsLoading] = useState<boolean>(!initialData && !initialError);
  const [error, setError] = useState<string | null>(initialError);

  // Request sequencing, cancellation, and unmount guards
  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Invalidate and cancel any in-flight requests on unmount
      requestIdRef.current += 1;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const loadVehicles = useCallback(
    async (currentFilters: VehicleQueryParams) => {
      // Abort previous in-flight request if any
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const currentReqId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const result = await getVehicles(currentFilters, {
          cache: 'no-store',
          signal: controller.signal,
        });
        // Only update state if this request is still the latest and component is mounted
        if (isMountedRef.current && currentReqId === requestIdRef.current) {
          setData(result);
          setIsLoading(false);
        }
      } catch (err: unknown) {
        // Silently ignore aborted requests as newer request is already underway
        if (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'))) {
          return;
        }
        if (isMountedRef.current && currentReqId === requestIdRef.current) {
          const message =
            err instanceof Error ? err.message : spotlight('errorGeneric');
          setError(message);
          setData(null);
          setIsLoading(false);
        }
      }
    },
    [spotlight],
  );

  const handleFilterChange = (newFilters: VehicleQueryParams) => {
    setFilters(newFilters);
    syncFiltersToUrl(newFilters, locale);
    loadVehicles(newFilters);
  };

  const handleClearFilters = () => {
    const cleared: VehicleQueryParams = {
      page: 1,
      limit: 12,
      sortBy: 'created_desc',
    };
    setFilters(cleared);
    syncFiltersToUrl(cleared, locale);
    loadVehicles(cleared);
  };

  const handlePageChange = (newPage: number) => {
    const updated = { ...filters, page: newPage };
    setFilters(updated);
    syncFiltersToUrl(updated, locale);
    loadVehicles(updated);
    // Smooth scroll up to results top
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 320, behavior: 'smooth' });
      } catch {
        // Ignored in test / headless environments
      }
    }
  };

  // Sync client state if browser Back/Forward (popstate) occurs
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const sp = new URLSearchParams(window.location.search);
      const parsed: VehicleQueryParams = {
        page: sp.get('page') ? Number(sp.get('page')) : 1,
        limit: 12,
        brandSlug: sp.get('brandSlug') || undefined,
        search: sp.get('search') ? sp.get('search')!.trim() : undefined,
        bodyType: sp.get('bodyType') || undefined,
        fuelType: sp.get('fuelType') || undefined,
        transmission: sp.get('transmission') || undefined,
        minYear: sp.get('minYear') ? Number(sp.get('minYear')) : undefined,
        maxYear: sp.get('maxYear') ? Number(sp.get('maxYear')) : undefined,
        minPrice: sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined,
        maxPrice: sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined,
        status:
          sp.get('status') === 'AVAILABLE' || sp.get('status') === 'RESERVED'
            ? (sp.get('status') as 'AVAILABLE' | 'RESERVED')
            : undefined,
        sortBy:
          (sp.get('sortBy') as VehicleQueryParams['sortBy']) || 'created_desc',
      };
      setFilters(parsed);
      loadVehicles(parsed);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loadVehicles]);

  // Determine if any search/attribute filters are actively narrowing results
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.brandSlug ||
      filters.bodyType ||
      filters.fuelType ||
      filters.transmission ||
      filters.status ||
      filters.minYear ||
      filters.maxYear ||
      filters.minPrice ||
      filters.maxPrice,
  );

  return (
    <div className="relative flex flex-col items-center justify-start overflow-hidden bg-obsidian-950 text-white min-h-screen">
      {/* Background Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Catalog Header Section */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-12 sm:pt-16 pb-8 border-b border-white/10">
        <div className="flex flex-col items-start max-w-3xl">
          <Badge
            variant="default"
            className="mb-4 px-3.5 py-1 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium"
          >
            <Sparkles className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
            {t('badge')}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-3">
            <span className="metallic-silver-text">{t('title')}</span>
          </h1>
          <p className="text-sm sm:text-base text-titanium-muted leading-relaxed">
            {t('subtitle')}
          </p>
        </div>
      </section>

      {/* Main Content Body */}
      <div className="w-full max-w-7xl px-6 sm:px-8 py-10 space-y-8 flex-1">
        {/* Search & Filter Matrix */}
        <CatalogFilters
          filters={filters}
          brands={brands}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          locale={locale}
        />

        {/* Results Counter & Meta Bar */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 text-xs font-mono text-titanium-muted uppercase tracking-wider">
          <div>
            {data ? (
              <span>
                {t('showingResults', {
                  count: data.items.length,
                  total: data.meta.total,
                })}
              </span>
            ) : null}
          </div>
          {filters.sortBy ? (
            <span className="hidden sm:inline text-chrome/80">
              {t(`sortOptions.${filters.sortBy}` as any)}
            </span>
          ) : null}
        </div>

        {/* 1. LOADING SKELETON STATE */}
        {isLoading ? (
          <div
            data-testid="catalog-loading"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <VehicleCardSkeleton key={`skeleton-${idx}`} />
            ))}
          </div>
        ) : null}

        {/* 2. ERROR STATE */}
        {!isLoading && error ? (
          <div
            data-testid="catalog-error"
            className="w-full p-8 sm:p-14 border border-racing-red/30 bg-obsidian-900/90 text-center flex flex-col items-center justify-center space-y-4 shadow-luxury-card backdrop-blur-md"
          >
            <div className="h-14 w-14 rounded-full bg-racing-red/10 border border-racing-red/40 flex items-center justify-center text-racing-red">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-xl font-bold text-white tracking-wide">
                {spotlight('errorTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted">{error}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => loadVehicles(filters)}
              className="mt-2 group hover:border-racing-red/50 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 transition-transform group-hover:rotate-180" />
              {spotlight('retry')}
            </Button>
          </div>
        ) : null}

        {/* 3. EMPTY STATE */}
        {!isLoading && !error && data && data.items.length === 0 ? (
          <div
            data-testid="catalog-empty"
            className="w-full p-8 sm:p-14 border border-white/10 bg-obsidian-900/80 text-center flex flex-col items-center justify-center space-y-5 shadow-luxury-card backdrop-blur-md"
          >
            <div className="h-14 w-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-chrome">
              {hasActiveFilters ? (
                <SearchX className="h-6 w-6 text-racing-red" />
              ) : (
                <Sparkles className="h-6 w-6 text-racing-red" />
              )}
            </div>

            <div className="space-y-2 max-w-lg">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
                {hasActiveFilters ? t('noResultsTitle') : spotlight('emptyTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                {hasActiveFilters ? t('noResultsSubtitle') : spotlight('emptySubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {hasActiveFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleClearFilters}
                  className="hover:border-racing-red/50 hover:text-white uppercase tracking-wider text-xs"
                >
                  {t('clearFilters')}
                </Button>
              ) : null}

              <Link href="/#inquiries" className="focus:outline-none">
                <Button variant="primary" size="sm" className="shadow-glow-red">
                  <ShieldCheck className="h-4 w-4 mr-2 rtl:ml-2 rtl:mr-0" />
                  {spotlight('emptyAction')}
                </Button>
              </Link>
            </div>
          </div>
        ) : null}

        {/* 4. SUCCESS VEHICLE GRID */}
        {!isLoading && !error && data && data.items.length > 0 ? (
          <div>
            <div
              data-testid="catalog-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {data.items.map((vehicle, idx) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  locale={locale}
                  priority={idx === 0}
                  inquiryHref={`/${locale}#inquiries`}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            <CatalogPagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              onPageChange={handlePageChange}
              locale={locale}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
