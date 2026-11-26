import React from 'react';
import { Card } from '../ui/Card';
import { Skeleton, SkeletonCircle, SkeletonButton } from './Skeleton';
import { cn } from '../../lib/utils';

export interface InquiryListSkeletonProps {
  rows?: number;
  className?: string;
  isRtl?: boolean;
}

/**
 * InquiryListSkeleton replaces the spinning wheel in InquiriesPage:
 * - Header title, subtitle, refresh button
 * - Filter bar (search, status filter pills)
 * - 6-column data table (Customer, Type Badge, Vehicle, Status Badge, Date, Actions)
 */
export const InquiryListSkeleton: React.FC<InquiryListSkeletonProps> = ({
  rows = 5,
  className,
  isRtl,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="inquiry-list-skeleton"
      className={cn('space-y-6 w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل استفسارات العملاء...' : 'Loading customer inquiries...'}
      </span>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 sm:w-60 rounded-lg" />
          <Skeleton className="h-3.5 w-60 sm:w-80 rounded" />
        </div>
        <SkeletonButton className="w-24 self-start sm:self-auto shrink-0" />
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="p-4 rounded-xl bg-obsidian-900/60 border border-white/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <Skeleton className="h-9 w-full sm:w-72 rounded-lg" />
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {[1, 2, 3, 4].map((f) => (
            <Skeleton key={f} className="h-8 w-20 rounded-md shrink-0" />
          ))}
        </div>
      </div>

      {/* Inquiries Table */}
      <Card className="overflow-hidden border border-white/5 bg-obsidian-900/60 rounded-xl shadow-luxury-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-obsidian-950/40 text-xs">
                <th className="p-4"><Skeleton className="h-3.5 w-24 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-24 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-16 rounded" /></th>
                <th className="p-4"><Skeleton className="h-3.5 w-20 rounded" /></th>
                <th className="p-4 text-right rtl:text-left"><Skeleton className="h-3.5 w-16 rounded ml-auto rtl:mr-auto" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {Array.from({ length: rows }).map((_, idx) => (
                <tr key={`inq-row-${idx}`}>
                  {/* Customer Contact */}
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <SkeletonCircle className="w-9 h-9 rounded-full" />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <Skeleton className="h-4 w-32 sm:w-40 rounded" />
                        <Skeleton className="h-3 w-44 rounded" />
                      </div>
                    </div>
                  </td>
                  {/* Inquiry Type */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  {/* Target Vehicle */}
                  <td className="p-4">
                    <Skeleton className="h-4 w-32 rounded" />
                  </td>
                  {/* Status */}
                  <td className="p-4">
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </td>
                  {/* Date */}
                  <td className="p-4">
                    <Skeleton className="h-3.5 w-24 rounded" />
                  </td>
                  {/* Actions */}
                  <td className="p-4 text-right rtl:text-left">
                    <SkeletonCircle className="w-8 h-8 rounded-lg ml-auto rtl:mr-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-3">
          <Skeleton className="h-3.5 w-36 rounded" />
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
