import React from 'react';
import { BrandGridSkeleton } from '@/components/skeletons';

export default function BrandsLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="brands-loading-state"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      <span className="sr-only">Loading automotive marques directory...</span>

      {/* Background Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Hero Header Skeleton */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-12 sm:pt-16 pb-8 text-center flex flex-col items-center space-y-4 animate-pulse motion-reduce:animate-none">
        {/* Badge */}
        <div className="h-6 w-36 bg-racing-red/20 border border-racing-red/30" />
        {/* Title */}
        <div className="h-10 sm:h-12 w-64 sm:w-96 bg-white/15" />
        {/* Subtitle */}
        <div className="space-y-2 w-full max-w-lg mx-auto">
          <div className="h-4 w-full bg-white/10" />
          <div className="h-4 w-4/5 mx-auto bg-white/10" />
        </div>

        {/* Search & Filter Bar Skeleton */}
        <div className="w-full max-w-md pt-2">
          <div className="h-10 w-full bg-obsidian-900 border border-white/10" />
        </div>
      </section>

      {/* Brands Grid Skeleton */}
      <div className="w-full max-w-7xl px-6 sm:px-8">
        <BrandGridSkeleton count={6} />
      </div>
    </div>
  );
}
