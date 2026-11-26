import React from 'react';
import { VehicleCardSkeleton } from './VehicleCardSkeleton';

interface VehicleGridSkeletonProps {
  count?: number;
  className?: string;
}

export function VehicleGridSkeleton({
  count = 6,
  className = '',
}: VehicleGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="vehicle-grid-skeleton"
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 ${className}`}
    >
      <span className="sr-only">Loading vehicle catalog...</span>
      {Array.from({ length: count }).map((_, idx) => (
        <VehicleCardSkeleton key={`v-grid-skel-${idx}`} isNested />
      ))}
    </div>
  );
}
