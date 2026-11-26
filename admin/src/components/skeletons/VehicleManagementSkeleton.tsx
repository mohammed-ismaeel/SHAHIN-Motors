import React from 'react';
import { Card } from '../ui/Card';
import { Skeleton, SkeletonCircle, SkeletonButton } from './Skeleton';
import { cn } from '../../lib/utils';

export interface VehicleManagementSkeletonProps {
  rows?: number;
  className?: string;
  isRtl?: boolean;
}

/**
 * VehicleManagementSkeleton accurately models VehiclesPage:
 * - Header title, subtitle, refresh button, and "Add Vehicle" CTA
 * - Filter bar (search, brand select, status select, body type)
 * - 6-column data table (Vehicle with thumbnail, Brand/Powertrain, Price, Status, Publication, Actions)
 */
export const VehicleManagementSkeleton: React.FC<VehicleManagementSkeletonProps> = ({
  rows = 5,
  className,
  isRtl,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="vehicle-management-skeleton"
      className={cn('space-y-6 w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل مخزون المركبات...' : 'Loading vehicle inventory...'}
      </span>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 sm:w-64 rounded-lg" />
          <Skeleton className="h-3.5 w-64 sm:w-80 rounded" />
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <SkeletonButton className="w-20" />
          <SkeletonButton className="w-32 bg-racing-red/25" />
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="p-4 rounded-xl bg-obsidian-900/60 border border-white/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>

      {/* Vehicle Data Table */}
      <Card className="overflow-hidden border border-white/5 bg-obsidian-900/60 rounded-xl shadow-luxury-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-obsidian-950/40 text-xs">
                <th className="p-4"><Skeleton className="h-3.5 w-24 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-20 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4 text-right rtl:text-left"><Skeleton className="h-3.5 w-16 rounded ml-auto rtl:mr-auto" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {Array.from({ length: rows }).map((_, idx) => (
                <tr key={`v-row-${idx}`}>
                  {/* Vehicle Thumbnail + Model + Trim + Year */}
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-14 h-11 rounded-lg shrink-0" />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <Skeleton className="h-4 w-36 sm:w-48 rounded" />
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-3 w-12 rounded" />
                          <Skeleton className="h-3 w-20 rounded" />
                        </div>
                      </div>
                    </div>
                  </td>
                  {/* Brand & Powertrain */}
                  <td className="p-4">
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-20 rounded" />
                      <Skeleton className="h-3 w-28 rounded" />
                    </div>
                  </td>
                  {/* Price */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-24 rounded" />
                  </td>
                  {/* Status Badge */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  {/* Publication Switch */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </td>
                  {/* Actions */}
                  <td className="p-4 text-right rtl:text-left">
                    <div className="flex items-center justify-end rtl:justify-start gap-1.5">
                      <SkeletonCircle className="w-8 h-8 rounded-lg" />
                      <SkeletonCircle className="w-8 h-8 rounded-lg" />
                      <SkeletonCircle className="w-8 h-8 rounded-lg" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-3">
          <Skeleton className="h-3.5 w-40 rounded" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-16 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-16 rounded-md" />
          </div>
        </div>
      </Card>
    </div>
  );
};
