import React from 'react';
import { VehicleGridSkeleton } from '@/components/skeletons';

export default function BrandDetailLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="brand-detail-loading-state"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      <span className="sr-only">Loading manufacturer details and vehicle allocations...</span>

      {/* Background Studio Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Breadcrumb Navigation Skeleton */}
      <nav
        aria-label="Breadcrumb Skeleton"
        className="w-full max-w-7xl px-6 sm:px-8 pt-8 pb-4 flex items-center gap-2 animate-pulse motion-reduce:animate-none"
      >
        <div className="h-3.5 w-16 bg-white/10" />
        <span className="text-white/20">/</span>
        <div className="h-3.5 w-20 bg-white/10" />
        <span className="text-white/20">/</span>
        <div className="h-3.5 w-28 bg-white/15" />
      </nav>

      {/* Brand Hero Section Skeleton */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-8 sm:py-12 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6 animate-pulse motion-reduce:animate-none">
        <div className="space-y-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-5 w-20 bg-racing-red/20 border border-racing-red/30" />
            <div className="h-5 w-28 bg-white/10" />
          </div>

          <div className="h-10 sm:h-12 w-48 sm:w-72 bg-white/15" />

          <div className="space-y-2 max-w-xl">
            <div className="h-4 w-full bg-white/10" />
            <div className="h-4 w-3/4 bg-white/10" />
          </div>
        </div>

        {/* CTA Button Skeleton */}
        <div className="h-9 w-36 bg-white/10 shrink-0" />
      </section>

      {/* Inventory Section Header & Grid Skeleton */}
      <div className="w-full max-w-7xl px-6 sm:px-8 pt-10 sm:pt-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5 animate-pulse motion-reduce:animate-none">
          <div className="space-y-2">
            <div className="h-4 w-28 bg-racing-red/20" />
            <div className="h-6 w-56 bg-white/15" />
          </div>
          <div className="h-4 w-32 bg-white/10" />
        </div>

        <VehicleGridSkeleton count={3} />
      </div>
    </div>
  );
}
