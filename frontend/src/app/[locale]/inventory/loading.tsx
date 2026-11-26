import React from 'react';
import {
  VehicleGridSkeleton,
  CatalogFiltersSkeleton,
} from '@/components/skeletons';

export default function InventoryLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="inventory-loading-state"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      <span className="sr-only">Loading prestige vehicle catalog...</span>

      {/* Background Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Catalog Header Section Skeleton */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-12 sm:pt-16 pb-8 border-b border-white/10">
        <div className="flex flex-col items-start max-w-3xl space-y-4 animate-pulse motion-reduce:animate-none">
          {/* Badge */}
          <div className="h-6 w-32 bg-racing-red/20 border border-racing-red/30 rounded-none" />
          {/* Title */}
          <div className="h-10 sm:h-12 w-64 sm:w-96 bg-white/15 rounded-none" />
          {/* Subtitle */}
          <div className="space-y-2 w-full max-w-xl">
            <div className="h-4 w-full bg-white/10" />
            <div className="h-4 w-3/4 bg-white/10" />
          </div>
        </div>
      </section>

      {/* Main Content Body Skeleton */}
      <div className="w-full max-w-7xl px-6 sm:px-8 py-10 space-y-8 flex-1">
        {/* Search & Filter Matrix Skeleton */}
        <CatalogFiltersSkeleton />

        {/* Results Counter & Meta Bar Skeleton */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 animate-pulse motion-reduce:animate-none">
          <div className="h-4 w-40 bg-white/10" />
          <div className="h-4 w-28 bg-white/10 hidden sm:block" />
        </div>

        {/* Vehicle Grid Skeleton */}
        <VehicleGridSkeleton count={6} />
      </div>
    </div>
  );
}
