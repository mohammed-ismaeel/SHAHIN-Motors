import React from 'react';
import { BrandCardSkeleton } from './BrandCardSkeleton';

interface BrandGridSkeletonProps {
  count?: number;
  className?: string;
}

export function BrandGridSkeleton({
  count = 6,
  className = '',
}: BrandGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="brand-grid-skeleton"
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 ${className}`}
    >
      <span className="sr-only">Loading brand directory...</span>
      {Array.from({ length: count }).map((_, idx) => (
        <BrandCardSkeleton key={`b-grid-skel-${idx}`} isNested />
      ))}
    </div>
  );
}
