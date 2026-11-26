import React from 'react';
import { cn } from '../../lib/utils';
import { useI18n } from '../../i18n/I18nContext';
import {
  DashboardSkeleton,
  VehicleManagementSkeleton,
  BrandManagementSkeleton,
  InquiryListSkeleton,
  AppointmentListSkeleton,
  SettingsSkeleton,
} from '../skeletons';

export type RouteLoadingFallbackVariant =
  | 'default'
  | 'overview'
  | 'vehicles'
  | 'brands'
  | 'inquiries'
  | 'appointments'
  | 'settings';

export interface RouteLoadingFallbackProps {
  fullScreen?: boolean;
  variant?: RouteLoadingFallbackVariant;
}

/**
 * RouteLoadingFallback renders an accessible, layout-preserving obsidian skeleton
 * during lazy-loaded route chunk downloads. Supports RTL/LTR and prefers-reduced-motion.
 */
export const RouteLoadingFallback: React.FC<RouteLoadingFallbackProps> = ({
  fullScreen = false,
  variant = 'default',
}) => {
  const { direction, locale } = useI18n();
  const isRtl = direction === 'rtl';

  if (fullScreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen w-full bg-obsidian-950 flex flex-col items-center justify-center p-6 text-white"
        dir={direction}
      >
        <span className="sr-only">
          {locale === 'ar' ? 'جاري تحميل لوحة التحكم...' : 'Loading administration panel...'}
        </span>
        <div className="flex flex-col items-center max-w-sm w-full space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-obsidian-900 border border-white/10 flex items-center justify-center relative overflow-hidden shadow-2xl">
            <div className="w-8 h-8 rounded-full border-2 border-racing-red border-t-transparent animate-spin motion-reduce:animate-none" />
          </div>
          <div className="w-full space-y-3">
            <div className="h-4 bg-obsidian-900 rounded-md w-3/4 mx-auto animate-pulse motion-reduce:animate-none" />
            <div className="h-3 bg-obsidian-900/60 rounded-md w-1/2 mx-auto animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    );
  }

  // Route-specific accurate skeleton variants
  if (variant === 'overview') {
    return <DashboardSkeleton isRtl={isRtl} />;
  }
  if (variant === 'vehicles') {
    return <VehicleManagementSkeleton isRtl={isRtl} />;
  }
  if (variant === 'brands') {
    return <BrandManagementSkeleton isRtl={isRtl} />;
  }
  if (variant === 'inquiries') {
    return <InquiryListSkeleton isRtl={isRtl} />;
  }
  if (variant === 'appointments') {
    return <AppointmentListSkeleton isRtl={isRtl} />;
  }
  if (variant === 'settings') {
    return <SettingsSkeleton isRtl={isRtl} />;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6 animate-pulse motion-reduce:animate-none"
      dir={direction}
    >
      <span className="sr-only">
        {locale === 'ar' ? 'جاري تحميل محتوى الصفحة...' : 'Loading page content...'}
      </span>

      {/* Page Header Skeleton */}
      <div className={cn('flex flex-col gap-2', isRtl ? 'items-start' : 'items-start')}>
        <div className="h-8 bg-obsidian-900/80 border border-white/5 rounded-lg w-48 lg:w-64" />
        <div className="h-4 bg-obsidian-900/50 border border-white/5 rounded-md w-72 lg:w-96" />
      </div>

      {/* KPI / Metric Cards Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-5 rounded-xl bg-obsidian-900/60 border border-white/5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <div className="h-3.5 bg-obsidian-800/80 rounded w-24" />
              <div className="w-8 h-8 rounded-lg bg-obsidian-800/80" />
            </div>
            <div className="h-7 bg-obsidian-800/90 rounded w-16" />
            <div className="h-3 bg-obsidian-800/50 rounded w-28" />
          </div>
        ))}
      </div>

      {/* Main Table / Content Area Skeleton */}
      <div className="rounded-xl bg-obsidian-900/60 border border-white/5 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
          <div className="h-6 bg-obsidian-800/80 rounded w-36" />
          <div className="h-9 bg-obsidian-800/60 rounded-lg w-48 sm:w-64" />
        </div>

        {/* Rows */}
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between py-3 border-b border-white/5 last:border-0"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-obsidian-800/80 shrink-0" />
                <div className="space-y-2">
                  <div className="h-4 bg-obsidian-800/80 rounded w-32 sm:w-48" />
                  <div className="h-3 bg-obsidian-800/50 rounded w-20 sm:w-28" />
                </div>
              </div>
              <div className="h-4 bg-obsidian-800/70 rounded w-16 sm:w-24" />
              <div className="h-8 bg-obsidian-800/60 rounded-md w-20 hidden sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
