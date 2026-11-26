'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Vehicle } from '@/lib/api/vehicles';
import { getOptimizedImageUrl } from '@/lib/media';
import { Car, Gauge } from 'lucide-react';

interface VehicleCardProps {
  vehicle: Vehicle;
  locale: string;
  inquiryHref?: string;
  priority?: boolean;
}

export function VehicleCard({
  vehicle,
  locale,
  inquiryHref = '#inquiries',
  priority = false,
}: VehicleCardProps) {
  const common = useTranslations('common');
  const spotlight = useTranslations('spotlight');
  const [imageError, setImageError] = useState(false);

  // Status Presentation (Strict distinction between AVAILABLE and RESERVED)
  const isReserved = vehicle.status === 'RESERVED';
  const statusLabel = isReserved ? common('reserved') : common('available');
  const statusVariant = isReserved ? 'secondary' : 'default';

  // Price Calculation & Locale Formatting
  let formattedPrice: string;
  if (vehicle.isPriceOnRequest || !vehicle.price) {
    formattedPrice = spotlight('priceOnRequest');
  } else {
    const numPrice = Number(vehicle.price);
    if (isNaN(numPrice)) {
      formattedPrice = spotlight('priceOnRequest');
    } else {
      try {
        formattedPrice = new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: vehicle.currency || 'USD',
          maximumFractionDigits: 0,
        }).format(numPrice);
      } catch {
        formattedPrice = `${vehicle.currency || 'USD'} ${numPrice.toLocaleString(locale)}`;
      }
    }
  }

  // Optional Specifications (Only non-null, valid specs are presented)
  const formattedMileage =
    vehicle.mileage !== undefined && vehicle.mileage !== null
      ? `${new Intl.NumberFormat(locale).format(vehicle.mileage)} ${vehicle.mileageUnit || 'km'}`
      : null;

  // Format Transmission if present (e.g. DUAL_CLUTCH -> Dual-Clutch)
  const formattedTransmission = vehicle.transmission
    ? vehicle.transmission.replace(/_/g, ' ')
    : null;

  // Powertrain summary
  const powertrainParts = [vehicle.engineSize, vehicle.powerHp ? `${vehicle.powerHp} HP` : null].filter(
    Boolean,
  );
  const formattedPowertrain = powertrainParts.length > 0 ? powertrainParts.join(' • ') : null;

  const hasSpecs = Boolean(formattedMileage || formattedTransmission || formattedPowertrain);

  // Image resolution: Use optimized medium variant URL if valid and not errored
  const rawImageUrl = vehicle.primaryImage?.url || (vehicle.images && vehicle.images[0]?.url) || null;
  const optimizedImageUrl = rawImageUrl ? getOptimizedImageUrl(rawImageUrl, 'medium') : null;
  const hasValidImage = Boolean(optimizedImageUrl && !imageError);
  const vehicleTitle = `${vehicle.brand.name} ${vehicle.model}${
    vehicle.year ? ` (${vehicle.year})` : ''
  }`;
  const imageAltText = vehicle.primaryImage?.altText || vehicleTitle;

  return (
    <Card
      data-testid="vehicle-card"
      className="overflow-hidden border-white/10 bg-obsidian-900 hover:border-racing-red/50 transition-all duration-300 group flex flex-col justify-between"
    >
      <div>
        {/* Visual Container (Linked to Vehicle Detail) */}
        <Link
          href={`/inventory/${vehicle.id}`}
          className="relative h-60 w-full overflow-hidden bg-black flex items-center justify-center block focus:outline-none focus:ring-1 focus:ring-racing-red"
        >
          {hasValidImage ? (
            <Image
              src={optimizedImageUrl!}
              alt={imageAltText}
              fill
              priority={priority}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            // Intentional Branded Image Fallback (When no photography exists)
            <div className="flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-black w-full h-full border-b border-white/5">
              <div className="h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-3 text-racing-red/80">
                <Car className="h-6 w-6" />
              </div>
              <span className="text-xs uppercase tracking-widest text-titanium-muted font-mono">
                {spotlight('imagePending')}
              </span>
            </div>
          )}

          {/* Availability Badge */}
          <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 flex items-center gap-2">
            <Badge
              variant={statusVariant}
              className={`text-xs font-semibold ${
                isReserved
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  : 'bg-racing-red/10 text-racing-red border-racing-red/40'
              }`}
            >
              {statusLabel}
            </Badge>
          </div>

          {/* Model Year Badge */}
          {vehicle.year ? (
            <div className="absolute top-3 right-3 rtl:right-auto rtl:left-3">
              <span className="bg-obsidian-950/85 backdrop-blur-sm text-white px-2 py-0.5 text-xs font-mono border border-white/10">
                {vehicle.year}
              </span>
            </div>
          ) : null}
        </Link>

        {/* Card Header & Marque */}
        <CardHeader className="pb-3 border-b border-white/5">
          <div className="text-xs uppercase tracking-widest text-racing-red font-semibold">
            {vehicle.brand?.name || ''}
          </div>
          <Link
            href={`/inventory/${vehicle.id}`}
            className="block focus:outline-none group/title"
          >
            <CardTitle className="text-lg font-bold text-white group-hover/title:text-chrome transition-colors">
              {vehicle.model}
              {vehicle.trim ? (
                <span className="text-sm font-normal text-titanium-muted block sm:inline sm:ml-2 rtl:sm:mr-2">
                  ({vehicle.trim})
                </span>
              ) : null}
            </CardTitle>
          </Link>
          <div className="text-lg font-bold text-chrome font-mono pt-1">
            {formattedPrice}
          </div>
        </CardHeader>

        {/* Optional Specifications Grid (Omit entirely when specs are not present) */}
        {hasSpecs ? (
          <CardContent className="pt-4 pb-4 text-xs text-titanium-muted space-y-2">
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/5 text-xs font-mono text-center">
              {formattedMileage ? (
                <div>
                  <span className="block text-titanium-muted text-[11px] uppercase tracking-wider font-medium">
                    {common('mileage')}
                  </span>
                  <span className="text-white font-medium">{formattedMileage}</span>
                </div>
              ) : null}

              {formattedTransmission ? (
                <div className={formattedMileage && formattedPowertrain ? 'border-x border-white/5' : ''}>
                  <span className="block text-titanium-muted text-[11px] uppercase tracking-wider font-medium">
                    {common('transmission')}
                  </span>
                  <span className="text-white font-medium capitalize">{formattedTransmission}</span>
                </div>
              ) : null}

              {formattedPowertrain ? (
                <div>
                  <span className="block text-titanium-muted text-[11px] uppercase tracking-wider font-medium">
                    {common('fuel')}
                  </span>
                  <span className="text-white font-medium truncate block" title={formattedPowertrain}>
                    {formattedPowertrain}
                  </span>
                </div>
              ) : null}
            </div>
          </CardContent>
        ) : null}
      </div>

      {/* Card Action Footer */}
      <CardFooter className="pt-4">
        {/* Direct link to real concierge inquiry destination; no broken 404 links created */}
        <a href={inquiryHref} className="w-full focus:outline-none">
          <Button
            variant="secondary"
            size="sm"
            className="w-full hover:border-racing-red/60 hover:text-white transition-colors"
          >
            {spotlight('inquire')}
          </Button>
        </a>
      </CardFooter>
    </Card>
  );
}
