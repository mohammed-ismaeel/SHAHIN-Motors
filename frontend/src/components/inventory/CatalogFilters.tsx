'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { VehicleBrand, VehicleQueryParams } from '@/lib/api/vehicles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, X, SlidersHorizontal, RotateCcw } from 'lucide-react';

interface CatalogFiltersProps {
  filters: VehicleQueryParams;
  brands: VehicleBrand[];
  onFilterChange: (newFilters: VehicleQueryParams) => void;
  onClearFilters: () => void;
  locale: string;
}

export function CatalogFilters({
  filters,
  brands,
  onFilterChange,
  onClearFilters,
  locale,
}: CatalogFiltersProps) {
  const t = useTranslations('catalog');
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const filtersRef = useRef(filters);
  const onFilterChangeRef = useRef(onFilterChange);
  useEffect(() => {
    filtersRef.current = filters;
    onFilterChangeRef.current = onFilterChange;
  }, [filters, onFilterChange]);

  // Synchronize internal text state when filters change externally (e.g. Reset)
  useEffect(() => {
    setSearchInput(filters.search || '');
  }, [filters.search]);

  // Debounced search on user typing
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      const current = filtersRef.current.search || '';
      if (trimmed !== current) {
        onFilterChangeRef.current({
          ...filtersRef.current,
          search: trimmed || undefined,
          page: 1,
        });
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [searchInput]);

  // Handle Search on Submit or Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed !== (filters.search || '')) {
      onFilterChange({
        ...filters,
        search: trimmed ? trimmed : undefined,
        page: 1,
      });
    }
  };

  const handleFieldChange = (key: keyof VehicleQueryParams, value: unknown) => {
    onFilterChange({
      ...filters,
      [key]: value === '' || value === undefined ? undefined : value,
      page: 1, // Reset to page 1 on filter alteration
    });
  };

  // Calculate active filter count
  const activeCount = [
    filters.search,
    filters.brandSlug,
    filters.bodyType,
    filters.fuelType,
    filters.transmission,
    filters.status,
    filters.minYear,
    filters.maxYear,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  return (
    <div className="w-full space-y-4">
      {/* Search Bar & Mobile Filter Trigger */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Input Form */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex-1 flex items-center"
        >
          <div className="relative w-full flex items-center">
            <Search className="absolute left-3.5 rtl:left-auto rtl:right-3.5 h-4 w-4 text-titanium-muted pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full h-11 pl-10 pr-10 rtl:pr-10 rtl:pl-10 text-xs sm:text-sm bg-obsidian-900/90 border border-white/10 rounded-none text-white placeholder:text-titanium-muted/60 focus:outline-none focus:border-racing-red/60 focus:ring-1 focus:ring-racing-red/60 transition-all font-sans"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  onFilterChange({ ...filters, search: undefined, page: 1 });
                }}
                className="absolute right-3 rtl:right-auto rtl:left-3 text-titanium-muted hover:text-white p-1"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            className="h-11 ml-2 rtl:mr-2 rtl:ml-0 px-4 text-xs uppercase tracking-wider shrink-0"
          >
            {t('searchAction')}
          </Button>
        </form>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2">
          <label htmlFor="catalog-sort" className="sr-only">
            {t('sortBy')}
          </label>
          <select
            id="catalog-sort"
            value={filters.sortBy || 'created_desc'}
            onChange={(e) =>
              handleFieldChange('sortBy', e.target.value as VehicleQueryParams['sortBy'])
            }
            className="h-11 px-3 text-xs uppercase tracking-wider bg-obsidian-900/90 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 focus:ring-1 focus:ring-racing-red/60 transition-all font-mono shrink-0 cursor-pointer"
          >
            <option value="created_desc">{t('sortOptions.created_desc')}</option>
            <option value="price_asc">{t('sortOptions.price_asc')}</option>
            <option value="price_desc">{t('sortOptions.price_desc')}</option>
            <option value="year_desc">{t('sortOptions.year_desc')}</option>
          </select>

          {/* Mobile Drawer Toggle */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="h-11 px-3 text-xs md:hidden flex items-center gap-2 shrink-0"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{t('filterHeading')}</span>
            {activeCount > 0 ? (
              <Badge variant="racing" className="px-1.5 py-0.2 text-[10px]">
                {activeCount}
              </Badge>
            ) : null}
          </Button>
        </div>
      </div>

      {/* Filter Matrix (Collapsible on Mobile, Expanded on Desktop) */}
      <div
        className={`border border-white/10 bg-obsidian-900/80 p-4 sm:p-5 transition-all duration-300 ${
          isMobileOpen ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-chrome">
              {t('filterHeading')}
            </span>
            {activeCount > 0 ? (
              <Badge variant="racing" className="px-1.5 py-0.2 text-[10px]">
                {activeCount}
              </Badge>
            ) : null}
          </div>

          {activeCount > 0 ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="text-xs text-racing-red hover:text-white transition-colors flex items-center gap-1.5 font-medium uppercase tracking-wider"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t('clearFilters')}</span>
            </button>
          ) : null}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Brand Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-brand" className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.brand')}
            </label>
            <select
              id="filter-brand"
              value={filters.brandSlug || ''}
              onChange={(e) => handleFieldChange('brandSlug', e.target.value)}
              className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 cursor-pointer"
            >
              <option value="">{t('filters.allBrands')}</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Body Style Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-body-type" className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.bodyType')}
            </label>
            <select
              id="filter-body-type"
              value={filters.bodyType || ''}
              onChange={(e) => handleFieldChange('bodyType', e.target.value)}
              className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 cursor-pointer"
            >
              <option value="">{t('filters.allBodyTypes')}</option>
              <option value="SUPERCAR">{t('bodyTypes.SUPERCAR')}</option>
              <option value="COUPE">{t('bodyTypes.COUPE')}</option>
              <option value="SEDAN">{t('bodyTypes.SEDAN')}</option>
              <option value="SUV">{t('bodyTypes.SUV')}</option>
              <option value="CABRIOLET">{t('bodyTypes.CABRIOLET')}</option>
            </select>
          </div>

          {/* Powertrain Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-fuel-type" className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.fuelType')}
            </label>
            <select
              id="filter-fuel-type"
              value={filters.fuelType || ''}
              onChange={(e) => handleFieldChange('fuelType', e.target.value)}
              className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 cursor-pointer"
            >
              <option value="">{t('filters.allFuelTypes')}</option>
              <option value="PETROL">{t('fuelTypes.PETROL')}</option>
              <option value="HYBRID">{t('fuelTypes.HYBRID')}</option>
              <option value="ELECTRIC">{t('fuelTypes.ELECTRIC')}</option>
              <option value="DIESEL">{t('fuelTypes.DIESEL')}</option>
            </select>
          </div>

          {/* Transmission Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-transmission" className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.transmission')}
            </label>
            <select
              id="filter-transmission"
              value={filters.transmission || ''}
              onChange={(e) => handleFieldChange('transmission', e.target.value)}
              className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 cursor-pointer"
            >
              <option value="">{t('filters.allTransmissions')}</option>
              <option value="DUAL_CLUTCH">{t('transmissions.DUAL_CLUTCH')}</option>
              <option value="AUTOMATIC">{t('transmissions.AUTOMATIC')}</option>
              <option value="MANUAL">{t('transmissions.MANUAL')}</option>
            </select>
          </div>

          {/* Availability Status (Strict public statuses: AVAILABLE, RESERVED) */}
          <div className="space-y-1">
            <label htmlFor="filter-status" className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.status')}
            </label>
            <select
              id="filter-status"
              value={filters.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 rounded-none text-white focus:outline-none focus:border-racing-red/60 cursor-pointer"
            >
              <option value="">{t('filters.allStatuses')}</option>
              <option value="AVAILABLE">{t('statuses.AVAILABLE')}</option>
              <option value="RESERVED">{t('statuses.RESERVED')}</option>
            </select>
          </div>

          {/* Model Year Range (Min / Max >= 1990) */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.minYear')} / {t('filters.maxYear')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1990}
                placeholder="1990"
                value={filters.minYear || ''}
                onChange={(e) =>
                  handleFieldChange(
                    'minYear',
                    e.target.value ? Math.max(1990, Number(e.target.value)) : undefined,
                  )
                }
                className="w-full h-9 px-2 bg-obsidian-950 border border-white/10 text-white rounded-none focus:outline-none focus:border-racing-red/60 font-mono text-center"
              />
              <input
                type="number"
                min={1990}
                placeholder="2025"
                value={filters.maxYear || ''}
                onChange={(e) =>
                  handleFieldChange(
                    'maxYear',
                    e.target.value ? Number(e.target.value) : undefined,
                  )
                }
                className="w-full h-9 px-2 bg-obsidian-950 border border-white/10 text-white rounded-none focus:outline-none focus:border-racing-red/60 font-mono text-center"
              />
            </div>
          </div>

          {/* Price Range (Min / Max) */}
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-titanium-muted">
              {t('filters.minPrice')} / {t('filters.maxPrice')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                step={5000}
                placeholder="Min USD"
                value={filters.minPrice || ''}
                onChange={(e) =>
                  handleFieldChange(
                    'minPrice',
                    e.target.value ? Math.max(0, Number(e.target.value)) : undefined,
                  )
                }
                className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 text-white rounded-none focus:outline-none focus:border-racing-red/60 font-mono"
              />
              <input
                type="number"
                min={0}
                step={5000}
                placeholder="Max USD"
                value={filters.maxPrice || ''}
                onChange={(e) =>
                  handleFieldChange(
                    'maxPrice',
                    e.target.value ? Math.max(0, Number(e.target.value)) : undefined,
                  )
                }
                className="w-full h-9 px-2.5 bg-obsidian-950 border border-white/10 text-white rounded-none focus:outline-none focus:border-racing-red/60 font-mono"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
