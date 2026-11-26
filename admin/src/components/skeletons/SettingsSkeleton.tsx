import React from 'react';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { Skeleton, SkeletonButton } from './Skeleton';
import { cn } from '../../lib/utils';

export interface SettingsSkeletonProps {
  className?: string;
  isRtl?: boolean;
}

/**
 * SettingsSkeleton models the 3-section settings layout:
 * - Header title + subtitle
 * - Information banner
 * - 3 configuration cards (Showroom Profile, Contact Channels, Regional Localization)
 */
export const SettingsSkeleton: React.FC<SettingsSkeletonProps> = ({
  className,
  isRtl,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="settings-skeleton"
      className={cn('space-y-6 max-w-4xl w-full', className)}
      dir={isRtl ? 'rtl' : undefined}
    >
      <span className="sr-only">
        {isRtl ? 'جاري تحميل إعدادات الصالة...' : 'Loading settings configuration...'}
      </span>

      {/* Header */}
      <div className="space-y-2 pb-2">
        <Skeleton className="h-7 w-36 sm:w-48 rounded-lg" />
        <Skeleton className="h-3.5 w-64 sm:w-80 rounded" />
      </div>

      {/* Notice Banner */}
      <div className="p-4 bg-white/[0.04] border border-white/10 rounded-lg flex items-start gap-3 animate-pulse motion-reduce:animate-none">
        <Skeleton className="w-5 h-5 rounded shrink-0 mt-0.5" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-44 rounded" />
          <Skeleton className="h-3 w-full rounded" />
        </div>
      </div>

      {/* Form Cards */}
      {[1, 2, 3].map((card) => (
        <Card
          key={`settings-card-${card}`}
          className="border border-white/5 bg-obsidian-900/60 rounded-xl p-6 space-y-5"
        >
          <CardHeader
            className="p-0 pb-3 border-b border-white/5 space-y-1.5"
            title={<Skeleton as="span" className="h-5 w-44 rounded" />}
            subtitle={<Skeleton as="span" className="h-3 w-64 rounded" />}
          />
          <CardContent className="p-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-32 rounded" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Save Button */}
      <div className="flex justify-end pt-2">
        <SkeletonButton className="w-32 bg-racing-red/25" />
      </div>
    </div>
  );
};
