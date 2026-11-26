'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { VehicleImage } from '@/lib/api/vehicles';
import { getOptimizedImageUrl } from '@/lib/media';
import { Car, ChevronLeft, ChevronRight } from 'lucide-react';

interface VehicleGalleryProps {
  images?: VehicleImage[] | null;
  vehicleTitle: string;
}

export function VehicleGallery({ images = [], vehicleTitle }: VehicleGalleryProps) {
  const t = useTranslations('vehicleDetail');

  // Sort images: primary image first, followed by sortOrder ascending
  const sortedImages = React.useMemo(() => {
    if (!images || images.length === 0) return [];
    return [...images].sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  }, [images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const total = sortedImages.length;
  const currentImage = sortedImages[activeIndex];
  const isCurrentFailed = currentImage ? failedImages[currentImage.id] : false;

  const handlePrev = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  // 1. Fallback State: No Images Available or All Failed
  if (total === 0) {
    return (
      <div
        data-testid="vehicle-gallery-fallback"
        className="w-full aspect-[16/10] sm:aspect-[16/9] border border-white/10 bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-black flex flex-col items-center justify-center p-8 text-center"
      >
        <div className="h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-racing-red/80">
          <Car className="h-8 w-8" />
        </div>
        <span className="text-sm uppercase tracking-widest text-titanium-muted font-mono font-medium">
          {t('noImages')}
        </span>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 focus:outline-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label={`${vehicleTitle} gallery`}
      data-testid="vehicle-gallery"
    >
      {/* Main Viewport */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden border border-white/10 bg-black group shadow-luxury-card">
        {currentImage && !isCurrentFailed ? (
          <Image
            src={getOptimizedImageUrl(currentImage.url, 'large')}
            alt={currentImage.altText || `${vehicleTitle} - Photo ${activeIndex + 1}`}
            fill
            priority={activeIndex === 0}
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="object-cover object-center transition-all duration-500"
            onError={() => {
              setFailedImages((prev) => ({ ...prev, [currentImage.id]: true }));
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-obsidian-900">
            <Car className="h-10 w-10 text-racing-red/60 mb-2" />
            <span className="text-xs uppercase tracking-widest text-titanium-muted font-mono">
              {t('noImages')}
            </span>
          </div>
        )}

        {/* Ambient Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/80 via-transparent to-transparent pointer-events-none" />

        {/* Photo Counter Badge */}
        <div className="absolute bottom-4 left-4 rtl:left-auto rtl:right-4 bg-obsidian-950/85 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-mono text-chrome">
          {t('photoCounter', { current: activeIndex + 1, total })}
        </div>

        {/* Navigation Arrows (if multiple photos exist) */}
        {total > 1 ? (
          <div className="absolute inset-y-0 inset-x-0 flex items-center justify-between px-3 pointer-events-none">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={t('prevPhoto')}
              className="pointer-events-auto h-10 w-10 flex items-center justify-center bg-obsidian-950/80 hover:bg-racing-red text-white border border-white/15 hover:border-racing-red transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-racing-red shadow-lg"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={t('nextPhoto')}
              className="pointer-events-auto h-10 w-10 flex items-center justify-center bg-obsidian-950/80 hover:bg-racing-red text-white border border-white/15 hover:border-racing-red transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-racing-red shadow-lg"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Thumbnail Strip */}
      {total > 1 ? (
        <div
          role="tablist"
          aria-label={t('gallery')}
          className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10"
        >
          {sortedImages.map((img, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={img.id || `thumb-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={t('selectPhoto', { index: idx + 1 })}
                onClick={() => setActiveIndex(idx)}
                className={`relative h-16 w-24 sm:h-20 sm:w-28 shrink-0 overflow-hidden border transition-all duration-200 bg-obsidian-900 focus:outline-none ${
                  isSelected
                    ? 'border-racing-red ring-2 ring-racing-red/50 scale-[1.02]'
                    : 'border-white/10 hover:border-white/30 opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={getOptimizedImageUrl(img.url, 'thumb')}
                  alt={img.altText || `${vehicleTitle} Thumbnail ${idx + 1}`}
                  fill
                  sizes="120px"
                  className="object-cover object-center"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
