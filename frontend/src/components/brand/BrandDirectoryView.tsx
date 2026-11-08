'use client';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { VehicleBrand } from '@/lib/api/vehicles';
import { BrandCard } from './BrandCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, Sparkles, AlertCircle, RefreshCw, X } from 'lucide-react';

export interface BrandDirectoryViewProps {
  initialBrands: VehicleBrand[];
  initialError: string | null;
  locale: string;
}

export function BrandDirectoryView({
  initialBrands,
  initialError,
  locale,
}: BrandDirectoryViewProps) {
  const t = useTranslations('brands');
  const [searchQuery, setSearchQuery] = useState('');
  const [error] = useState<string | null>(initialError);

  // Filter brands by name or country case-insensitively
  const filteredBrands = useMemo(() => {
    if (!searchQuery.trim()) return initialBrands;
    const q = searchQuery.trim().toLowerCase();
    return initialBrands.filter(
      (brand) =>
        brand.name.toLowerCase().includes(q) ||
        (brand.country && brand.country.toLowerCase().includes(q)),
    );
  }, [initialBrands, searchQuery]);

  return (
    <div
      data-testid="brand-directory-view"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      {/* Background Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Hero Header */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-12 sm:pt-16 pb-8 text-center flex flex-col items-center">
        <Badge
          variant="default"
          className="mb-4 px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium"
        >
          <Sparkles className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
          {t('directoryBadge')}
        </Badge>

        <h1 className="max-w-3xl text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-4 leading-tight">
          <span className="metallic-silver-text">{t('directoryTitle')}</span>
        </h1>

        <p className="max-w-2xl text-sm sm:text-base text-titanium-muted leading-relaxed mb-8">
          {t('directorySubtitle')}
        </p>

        {/* Search & Filter Bar */}
        {!error && initialBrands.length > 0 && (
          <div className="w-full max-w-md relative mb-2">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 rtl:right-3.5 rtl:left-auto h-4 w-4 text-titanium-muted pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                aria-label={t('searchPlaceholder')}
                data-testid="brand-search-input"
                className="w-full pl-10 pr-10 rtl:pr-10 rtl:pl-10 py-2.5 bg-obsidian-900 border border-white/10 text-white placeholder-titanium-muted text-xs sm:text-sm rounded-none focus:outline-none focus:border-racing-red/70 focus:ring-1 focus:ring-racing-red/50 transition-colors shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('clearSearch')}
                  className="absolute right-3 rtl:left-3 rtl:right-auto text-titanium-muted hover:text-white transition-colors focus:outline-none"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Main Content Area */}
      <div className="w-full max-w-7xl px-6 sm:px-8">
        {/* Error State */}
        {error ? (
          <div
            data-testid="brand-directory-error"
            className="my-12 p-8 sm:p-12 border border-red-500/20 bg-obsidian-900/80 max-w-lg mx-auto text-center space-y-4 shadow-luxury-card"
          >
            <div className="mx-auto h-12 w-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">{t('errorTitle')}</h2>
              <p className="text-xs text-titanium-muted">{t('errorSubtitle')}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline" />
              {t('retry')}
            </Button>
          </div>
        ) : filteredBrands.length > 0 ? (
          /* Marque Grid */
          <div
            data-testid="brand-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4"
          >
            {filteredBrands.map((brand) => (
              <BrandCard key={brand.id} brand={brand} locale={locale} />
            ))}
          </div>
        ) : searchQuery.trim() ? (
          /* Empty Search Filter State */
          <div
            data-testid="brand-directory-empty-search"
            className="my-16 p-8 sm:p-12 border border-white/10 bg-obsidian-900/60 max-w-md mx-auto text-center space-y-4 shadow-luxury-card"
          >
            <div className="mx-auto h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-titanium-muted">
              <Search className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">{t('emptyDirectoryTitle')}</h2>
              <p className="text-xs text-titanium-muted leading-relaxed">
                {t('emptyDirectorySubtitle')}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSearchQuery('')}
              className="mt-2 text-xs"
            >
              {t('clearSearch')}
            </Button>
          </div>
        ) : (
          /* Empty Directory State (No marques in DB) */
          <div
            data-testid="brand-directory-empty"
            className="my-16 p-8 sm:p-12 border border-white/10 bg-obsidian-900/60 max-w-md mx-auto text-center space-y-4 shadow-luxury-card"
          >
            <div className="mx-auto h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-titanium-muted">
              <Sparkles className="h-5 w-5 text-racing-red" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">{t('emptyDirectoryTitle')}</h2>
              <p className="text-xs text-titanium-muted leading-relaxed">
                {t('emptyDirectorySubtitle')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
