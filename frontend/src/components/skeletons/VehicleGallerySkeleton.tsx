import React from 'react';

interface VehicleGallerySkeletonProps {
  className?: string;
  isNested?: boolean;
}

export function VehicleGallerySkeleton({ className = '', isNested = false }: VehicleGallerySkeletonProps) {
  return (
    <div
      role={isNested ? undefined : 'status'}
      aria-busy={isNested ? undefined : 'true'}
      aria-hidden={isNested ? 'true' : undefined}
      data-testid="vehicle-gallery-skeleton"
      className={`space-y-4 ${className}`}
    >
      {!isNested && <span className="sr-only">Loading vehicle gallery...</span>}

      {/* Primary Stage 16:9 */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-obsidian-900/90 border border-white/10 animate-pulse motion-reduce:animate-none">
        {/* Placeholder Badge */}
        <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4 h-6 w-28 bg-white/10" />

        {/* Center Camera / Gallery Placeholder Icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-16 w-16 rounded-full border border-white/10 bg-white/[0.02] flex items-center justify-center">
            <div className="h-8 w-8 rounded-sm border border-white/20 bg-white/5" />
          </div>
        </div>

        {/* Counter Badge Bottom Right */}
        <div className="absolute bottom-4 right-4 rtl:right-auto rtl:left-4 h-6 w-16 bg-obsidian-950/80 border border-white/10" />
      </div>

      {/* Carousel Thumbnails Row */}
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-3 pt-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className={`aspect-[4/3] bg-obsidian-900 border border-white/10 animate-pulse motion-reduce:animate-none ${
              i === 1 ? 'ring-1 ring-racing-red/50' : ''
            }`}
          />
        ))}
      </div>
    </div>
  );
}
