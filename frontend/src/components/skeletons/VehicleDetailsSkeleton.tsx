import React from 'react';
import { VehicleGallerySkeleton } from './VehicleGallerySkeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface VehicleDetailsSkeletonProps {
  className?: string;
}

export function VehicleDetailsSkeleton({ className = '' }: VehicleDetailsSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="vehicle-details-skeleton"
      className={`relative min-h-screen bg-obsidian-950 text-white pb-20 ${className}`}
    >
      <span className="sr-only">Loading vehicle details...</span>

      {/* Subtle Studio Ambient Lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[350px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="mx-auto max-w-7xl px-6 sm:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10 mb-8 animate-pulse motion-reduce:animate-none">
          <div className="h-4 w-36 bg-white/10" />
          <div className="h-4 w-56 bg-white/10 hidden md:block" />
        </div>

        {/* Vehicle Header Skeleton */}
        <div className="mb-8 space-y-3 animate-pulse motion-reduce:animate-none">
          <div className="flex items-center gap-3">
            <div className="h-4 w-28 bg-racing-red/30" />
            <div className="h-4 w-12 bg-white/10" />
          </div>
          <div className="h-10 sm:h-12 w-3/4 max-w-md bg-white/15" />
        </div>

        {/* Main 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Column (2 Cols): Gallery, Description, Specs */}
          <div className="lg:col-span-2 space-y-10">
            {/* Gallery Skeleton */}
            <VehicleGallerySkeleton isNested />

            {/* Narrative Description Skeleton Card */}
            <Card className="border-white/10 bg-obsidian-900/80 shadow-luxury-card animate-pulse motion-reduce:animate-none">
              <CardHeader className="border-b border-white/5 pb-4">
                <div className="h-5 w-36 bg-white/15" />
              </CardHeader>
              <CardContent className="pt-6 space-y-3">
                <div className="h-4 w-full bg-white/10" />
                <div className="h-4 w-5/6 bg-white/10" />
                <div className="h-4 w-4/6 bg-white/10" />
              </CardContent>
            </Card>

            {/* Specifications Grid Skeleton */}
            <Card className="border-white/10 bg-obsidian-900/80 shadow-luxury-card animate-pulse motion-reduce:animate-none">
              <CardHeader className="border-b border-white/5 pb-4">
                <div className="h-5 w-48 bg-white/15" />
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <div
                      key={s}
                      className="p-4 border border-white/5 bg-obsidian-900/60 space-y-2"
                    >
                      <div className="h-3 w-16 bg-white/10" />
                      <div className="h-4 w-24 bg-white/15" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column (1 Col): Sticky Inquiry Card Skeleton */}
          <div className="lg:col-span-1">
            <div className="p-6 sm:p-8 border border-white/15 bg-obsidian-900 shadow-luxury-card sticky top-28 space-y-6 animate-pulse motion-reduce:animate-none">
              {/* Header Status Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-white/5">
                <div className="h-6 w-24 bg-racing-red/20" />
                <div className="h-4 w-28 bg-white/10" />
              </div>

              {/* Price Skeleton */}
              <div className="space-y-2">
                <div className="h-3 w-16 bg-white/10" />
                <div className="h-9 w-44 bg-white/20" />
              </div>

              {/* Inquiry Narrative */}
              <div className="space-y-2">
                <div className="h-4 w-48 bg-white/15" />
                <div className="h-3 w-full bg-white/10" />
                <div className="h-3 w-3/4 bg-white/10" />
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                <div className="h-11 w-full bg-racing-red/30" />
                <div className="h-10 w-full bg-white/5 border border-white/10" />
              </div>

              {/* Guarantee bullets */}
              <div className="pt-4 border-t border-white/5 space-y-3">
                <div className="h-3.5 w-40 bg-white/10" />
                <div className="h-3.5 w-48 bg-white/10" />
                <div className="h-3.5 w-36 bg-white/10" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
