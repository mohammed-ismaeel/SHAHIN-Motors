'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Vehicle, getFeaturedVehicles } from '@/lib/api/vehicles';
import { VehicleCard } from './VehicleCard';
import { VehicleCardSkeleton } from './VehicleCardSkeleton';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';

interface FeaturedInventoryProps {
  initialVehicles?: Vehicle[];
  initialError?: string | null;
  locale: string;
}

export function FeaturedInventory({
  initialVehicles,
  initialError = null,
  locale,
}: FeaturedInventoryProps) {
  const spotlight = useTranslations('spotlight');
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(initialVehicles || null);
  const [isLoading, setIsLoading] = useState<boolean>(!initialVehicles && !initialError);
  const [error, setError] = useState<string | null>(initialError);

  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await getFeaturedVehicles(6, { cache: 'no-store' });
      setVehicles(items);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : spotlight('errorSubtitle');
      setError(message);
      setVehicles(null);
    } finally {
      setIsLoading(false);
    }
  }, [spotlight]);

  useEffect(() => {
    // If no initial data was provided by the server, fetch on client mount
    if (!initialVehicles && !initialError) {
      fetchInventory();
    }
  }, [initialVehicles, initialError, fetchInventory]);

  // 1. LOADING STATE
  if (isLoading) {
    return (
      <div data-testid="inventory-loading" className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <VehicleCardSkeleton />
        <VehicleCardSkeleton />
        <VehicleCardSkeleton />
      </div>
    );
  }

  // 2. ERROR STATE
  if (error) {
    return (
      <div
        data-testid="inventory-error"
        className="w-full p-8 sm:p-12 border border-racing-red/30 bg-obsidian-900/90 text-center flex flex-col items-center justify-center space-y-4 shadow-luxury-card backdrop-blur-md"
      >
        <div className="h-14 w-14 rounded-full bg-racing-red/10 border border-racing-red/40 flex items-center justify-center text-racing-red">
          <AlertCircle className="h-7 w-7" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h3 className="text-xl font-bold text-white tracking-wide">
            {spotlight('errorTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {spotlight('errorSubtitle')}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchInventory}
          className="mt-2 group hover:border-racing-red/50 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 transition-transform group-hover:rotate-180" />
          {spotlight('retry')}
        </Button>
      </div>
    );
  }

  // 3. EMPTY INVENTORY STATE
  if (!vehicles || vehicles.length === 0) {
    return (
      <div
        data-testid="inventory-empty"
        className="w-full p-8 sm:p-14 border border-white/10 bg-obsidian-900/80 text-center flex flex-col items-center justify-center space-y-5 shadow-luxury-card backdrop-blur-md"
      >
        <div className="h-14 w-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-chrome">
          <Sparkles className="h-6 w-6 text-racing-red" />
        </div>
        <div className="space-y-2 max-w-lg">
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
            {spotlight('emptyTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {spotlight('emptySubtitle')}
          </p>
        </div>
        <a href="#inquiries" className="focus:outline-none pt-2">
          <Button variant="primary" size="sm" className="shadow-glow-red">
            <ShieldCheck className="h-4 w-4 mr-2 rtl:ml-2 rtl:mr-0" />
            {spotlight('emptyAction')}
          </Button>
        </a>
      </div>
    );
  }

  // 4. SUCCESS STATE (Real Vehicle Cards)
  return (
    <div data-testid="inventory-grid" className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {vehicles.map((vehicle, idx) => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          locale={locale}
          priority={idx === 0}
        />
      ))}
    </div>
  );
}
