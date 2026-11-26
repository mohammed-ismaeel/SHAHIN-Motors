import React from 'react';
import { Card } from '../ui/Card';
import { Skeleton, SkeletonCircle, SkeletonButton } from './Skeleton';
import { cn } from '../../lib/utils';

export interface BrandManagementSkeletonProps {
  rows?: number;
  className?: string;
  isRtl?: boolean;
}

/**
 * BrandManagementSkeleton accurately models BrandsPage:
 * - Header title, subtitle, refresh button, and "New Brand" CTA
 * - Filter bar (search, publication status)
 * - 5-column data table (Emblem + Name + Slug, Country, Allocations, Status, Actions)
 */
export const BrandManagementSkeleton: React.FC<BrandManagementSkeletonProps> = ({
  rows = 5,
  className,
  isRtl,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="brand-management-skeleton"
      className={cn('space-y-6 w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل العلامات التجارية...' : 'Loading automotive brands...'}
      </span>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 sm:w-60 rounded-lg" />
          <Skeleton className="h-3.5 w-60 sm:w-72 rounded" />
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <SkeletonButton className="w-20" />
          <SkeletonButton className="w-28 bg-racing-red/25" />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl bg-obsidian-900/60 border border-white/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <Skeleton className="h-9 w-full sm:w-72 rounded-lg" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>

      {/* Brands Table */}
      <Card className="overflow-hidden border border-white/5 bg-obsidian-900/60 rounded-xl shadow-luxury-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-obsidian-950/40 text-xs">
                <th className="p-4"><Skeleton className="h-3.5 w-24 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-20 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4 text-right rtl:text-left"><Skeleton className="h-3.5 w-16 rounded ml-auto rtl:mr-auto" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {Array.from({ length: rows }).map((_, idx) => (
                <tr key={`b-row-${idx}`}>
                  {/* Emblem + Brand Name + Slug */}
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <SkeletonCircle className="w-10 h-10 rounded-full" />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <Skeleton className="h-4 w-32 rounded" />
                        <Skeleton className="h-3 w-20 rounded" />
                      </div>
                    </div>
                  </td>
                  {/* Country */}
                  <td className="p-4">
                    <Skeleton className="h-3.5 w-20 rounded" />
                  </td>
                  {/* Allocations Badge */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  {/* Publication Switch */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </td>
                  {/* Actions */}
                  <td className="p-4 text-right rtl:text-left">
                    <div className="flex items-center justify-end rtl:justify-start gap-1.5">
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
          <Skeleton className="h-3.5 w-32 rounded" />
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
