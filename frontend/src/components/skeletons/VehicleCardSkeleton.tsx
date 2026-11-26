import React from 'react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

interface VehicleCardSkeletonProps {
  className?: string;
  isNested?: boolean;
}

export function VehicleCardSkeleton({ className = '', isNested = false }: VehicleCardSkeletonProps) {
  return (
    <Card
      role={isNested ? undefined : 'status'}
      aria-busy={isNested ? undefined : 'true'}
      aria-hidden={isNested ? 'true' : undefined}
      className={`overflow-hidden border-white/10 bg-obsidian-900/90 animate-pulse motion-reduce:animate-none ${className}`}
    >
      {!isNested && <span className="sr-only">Loading vehicle card...</span>}

      {/* Image Skeleton */}
      <div className="relative h-60 w-full bg-white/[0.04]">
        <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 h-5 w-20 bg-white/10" />
        <div className="absolute top-3 right-3 rtl:right-auto rtl:left-3 h-5 w-12 bg-white/10" />
      </div>

      {/* Header Skeleton */}
      <CardHeader className="pb-3 border-b border-white/5 space-y-2">
        <div className="h-3 w-24 bg-white/10" />
        <div className="h-5 w-48 bg-white/15" />
        <div className="h-5 w-28 bg-white/10 pt-1" />
      </CardHeader>

      {/* Specifications Row Skeleton */}
      <CardContent className="pt-4 pb-4 space-y-2">
        <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/5 text-center">
          <div className="space-y-1">
            <div className="h-2 w-10 mx-auto bg-white/10" />
            <div className="h-3 w-14 mx-auto bg-white/10" />
          </div>
          <div className="space-y-1 border-x border-white/5">
            <div className="h-2 w-10 mx-auto bg-white/10" />
            <div className="h-3 w-14 mx-auto bg-white/10" />
          </div>
          <div className="space-y-1">
            <div className="h-2 w-10 mx-auto bg-white/10" />
            <div className="h-3 w-14 mx-auto bg-white/10" />
          </div>
        </div>
      </CardContent>

      {/* Footer Skeleton */}
      <CardFooter className="pt-0">
        <div className="h-9 w-full bg-white/10" />
      </CardFooter>
    </Card>
  );
}
