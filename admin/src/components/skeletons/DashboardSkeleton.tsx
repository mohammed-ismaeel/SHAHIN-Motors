import React from 'react';
import { Card } from '../ui/Card';
import { Skeleton, SkeletonCircle } from './Skeleton';
import { cn } from '../../lib/utils';

export interface DashboardSkeletonProps {
  className?: string;
  isRtl?: boolean;
}

/**
 * DashboardSkeleton accurately models the OverviewPage:
 * - Header title & subtitle
 * - 8 primary KPI summary cards matching inventory, brands, inquiries, and visits
 * - Lower section: Catalog distribution snapshot, recent appointments & inquiries lists
 */
export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({
  className,
  isRtl,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="dashboard-skeleton"
      className={cn('space-y-8 w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل لوحة التحكم التنفيذية...' : 'Loading executive dashboard...'}
      </span>

      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-white/5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 sm:w-64 rounded-lg" />
          <Skeleton className="h-3.5 w-72 sm:w-96 rounded" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg self-start sm:self-auto shrink-0" />
      </div>

      {/* 8 Primary KPI Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Card
            key={`kpi-${i}`}
            className="p-5 rounded-xl bg-obsidian-900/60 border border-white/5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <Skeleton className="h-3.5 w-24 rounded" />
              <SkeletonCircle className="w-8 h-8 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-16 rounded" />
            <Skeleton className="h-3 w-32 rounded opacity-75" />
          </Card>
        ))}
      </div>

      {/* Lower Dashboard Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Upcoming Appointments & Recent Inquiries */}
        <div className="lg:col-span-2 space-y-6">
          {/* Appointments Snapshot Card */}
          <Card className="rounded-xl bg-obsidian-900/60 border border-white/5 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-white/5">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={`app-${row}`}
                  className="flex items-center justify-between py-3 border-b border-white/5 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-32 sm:w-44 rounded" />
                      <Skeleton className="h-3 w-24 rounded" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </Card>

          {/* Inquiries Snapshot Card */}
          <Card className="rounded-xl bg-obsidian-900/60 border border-white/5 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-white/5">
              <Skeleton className="h-5 w-44 rounded" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={`inq-${row}`}
                  className="flex items-center justify-between py-3 border-b border-white/5 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <SkeletonCircle className="w-10 h-10 rounded-full shrink-0" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-28 sm:w-40 rounded" />
                      <Skeleton className="h-3 w-20 rounded" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column (1 Col): Catalog Publication Breakdown */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="rounded-xl bg-obsidian-900/60 border border-white/5 p-6 space-y-5">
            <div className="pb-3 border-b border-white/5 space-y-1">
              <Skeleton className="h-5 w-36 rounded" />
              <Skeleton className="h-3 w-48 rounded" />
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3.5 w-12 rounded" />
                </div>
                <Skeleton className="h-3 w-full rounded-full" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3.5 w-12 rounded" />
                </div>
                <Skeleton className="h-3 w-full rounded-full" />
              </div>
            </div>
            <div className="pt-4 border-t border-white/5 space-y-2">
              <Skeleton className="h-3.5 w-32 rounded" />
              <div className="space-y-2">
                {[1, 2, 3, 4].map((m) => (
                  <div key={m} className="flex justify-between items-center py-1">
                    <Skeleton className="h-3 w-20 rounded" />
                    <Skeleton className="h-3 w-8 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
