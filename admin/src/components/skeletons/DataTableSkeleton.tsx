import React from 'react';
import { Card } from '../ui/Card';
import { Skeleton, SkeletonText, SkeletonCircle } from './Skeleton';
import { cn } from '../../lib/utils';

export interface DataTableSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: number;
  rows?: number;
  hasToolbar?: boolean;
  hasPagination?: boolean;
  className?: string;
  isRtl?: boolean;
  'data-testid'?: string;
}

/**
 * Reusable DataTableSkeleton for Admin management tables.
 * Accurately models search bar, filters, table headers, rows, and pagination.
 */
export const DataTableSkeleton: React.FC<DataTableSkeletonProps> = ({
  columns = 5,
  rows = 5,
  hasToolbar = true,
  hasPagination = true,
  className,
  isRtl,
  'data-testid': testId = 'data-table-skeleton',
  ...props
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid={testId}
      className={cn('space-y-4 w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
      {...props}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل سجلات الجدول...' : 'Loading table records...'}
      </span>

      {/* Control Toolbar Skeleton */}
      {hasToolbar && (
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg hidden sm:block shrink-0" />
          </div>
          <div className="flex items-center gap-2 justify-end">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
          </div>
        </div>
      )}

      {/* Table Container */}
      <Card className="overflow-hidden border border-white/5 bg-obsidian-900/60 rounded-xl shadow-luxury-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right border-collapse">
            {/* Table Header */}
            <thead>
              <tr className="border-b border-white/5 bg-obsidian-950/40">
                {Array.from({ length: columns }).map((_, idx) => (
                  <th key={`th-${idx}`} className="p-4">
                    <Skeleton className="h-3.5 w-20 rounded" />
                  </th>
                ))}
              </tr>
            </thead>

            {/* Table Rows */}
            <tbody className="divide-y divide-white/5">
              {Array.from({ length: rows }).map((_, rIdx) => (
                <tr key={`tr-${rIdx}`} className="hover:bg-white/[0.01]">
                  {/* Column 1: Primary Entity (Thumbnail or Emblem + Title + Subtitle) */}
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-12 h-10 rounded-lg shrink-0" />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <Skeleton className="h-4 w-28 sm:w-36 rounded" />
                        <Skeleton className="h-3 w-16 sm:w-20 rounded" />
                      </div>
                    </div>
                  </td>

                  {/* Column 2: Secondary Metadata */}
                  {columns > 1 && (
                    <td className="p-4">
                      <SkeletonText lines={1} className="w-24" />
                    </td>
                  )}

                  {/* Column 3: Numeric / Price / Status Badge */}
                  {columns > 2 && (
                    <td className="p-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                  )}

                  {/* Column 4: Date or Additional Status */}
                  {columns > 3 && (
                    <td className="p-4 hidden md:table-cell">
                      <Skeleton className="h-3.5 w-24 rounded" />
                    </td>
                  )}

                  {/* Column 5: Action Controls */}
                  {columns > 4 && (
                    <td className="p-4 text-right rtl:text-left">
                      <div className="flex items-center justify-end rtl:justify-start gap-2">
                        <SkeletonCircle className="w-8 h-8 rounded-lg" />
                        <SkeletonCircle className="w-8 h-8 rounded-lg" />
                      </div>
                    </td>
                  )}

                  {/* Additional columns if requested */}
                  {columns > 5 &&
                    Array.from({ length: columns - 5 }).map((_, extraIdx) => (
                      <td key={`extra-${extraIdx}`} className="p-4">
                        <Skeleton className="h-4 w-16 rounded" />
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {hasPagination && (
          <div className="p-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-3">
            <Skeleton className="h-3.5 w-36 rounded" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-16 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
