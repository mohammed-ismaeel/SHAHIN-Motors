import React from 'react';
import { Card } from '@/components/ui/card';

interface BrandCardSkeletonProps {
  className?: string;
  isNested?: boolean;
}

export function BrandCardSkeleton({ className = '', isNested = false }: BrandCardSkeletonProps) {
  return (
    <Card
      role={isNested ? undefined : 'status'}
      aria-busy={isNested ? undefined : 'true'}
      aria-hidden={isNested ? 'true' : undefined}
      data-testid="brand-card-skeleton"
      className={`h-full flex flex-col justify-between border-white/10 bg-obsidian-900/90 p-6 space-y-4 shadow-luxury-card animate-pulse motion-reduce:animate-none ${className}`}
    >
      {!isNested && <span className="sr-only">Loading manufacturer details...</span>}

      {/* Top Header: Emblem & Country Badge */}
      <div className="flex items-center justify-between pb-2">
        {/* Circular Emblem */}
        <div className="h-14 w-14 rounded-full border border-white/10 bg-obsidian-950 flex items-center justify-center">
          <div className="h-6 w-6 rounded-full bg-white/10" />
        </div>
        {/* Country Badge */}
        <div className="h-5 w-16 bg-white/5 border border-white/10" />
      </div>

      {/* Middle: Brand Name & Allocations */}
      <div className="space-y-2 pt-2">
        <div className="h-6 w-36 bg-white/15" />
        <div className="h-3.5 w-24 bg-white/10" />
      </div>

      {/* Bottom Footer: Action Link */}
      <div className="pt-4 border-t border-white/5 flex items-center justify-between">
        <div className="h-4 w-28 bg-white/10" />
        <div className="h-4 w-4 bg-white/10" />
      </div>
    </Card>
  );
}
