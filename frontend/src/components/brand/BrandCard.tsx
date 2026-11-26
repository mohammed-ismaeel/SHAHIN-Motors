'use client';

import React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { VehicleBrand } from '@/lib/api/vehicles';
import { ArrowRight, ArrowLeft, Shield } from 'lucide-react';

interface BrandCardProps {
  brand: VehicleBrand;
  locale: string;
}

export function BrandCard({ brand, locale }: BrandCardProps) {
  const t = useTranslations('brands');
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // Extract initials for the emblem if no logoUrl is provided
  const initials = brand.name
    .split(/[\s-]+/)
    .map((word) => word.charAt(0))
    .join('')
    .substring(0, 3)
    .toUpperCase();

  return (
    <Link
      href={`/brands/${brand.slug}`}
      data-testid="brand-card"
      className="group block focus:outline-none focus:ring-1 focus:ring-racing-red transition-all duration-300"
      aria-label={`${brand.name} - ${t('viewAllocations')}`}
    >
      <Card className="h-full flex flex-col justify-between border-white/10 bg-obsidian-900/90 hover:border-racing-red/50 hover:bg-obsidian-850 transition-all duration-300 shadow-luxury-card backdrop-blur-sm group-hover:shadow-glow-red/10">
        <div>
          {/* Card Top / Header */}
          <CardHeader className="p-6 pb-4 flex flex-row items-center justify-between space-y-0">
            {/* Emblem or Logo */}
            <div className="relative h-14 w-14 rounded-full border border-white/10 bg-obsidian-950 flex items-center justify-center text-chrome overflow-hidden group-hover:border-racing-red/40 transition-colors">
              {brand.logoUrl ? (
                <Image
                  src={brand.logoUrl}
                  alt={isRtl ? `شعار ${brand.name}` : `${brand.name} Emblem`}
                  fill
                  sizes="56px"
                  className="object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-bold tracking-widest text-titanium-light group-hover:text-racing-red transition-colors">
                    {initials || <Shield className="h-5 w-5" />}
                  </span>
                </div>
              )}
            </div>

            {/* Country Badge */}
            {brand.country && (
              <Badge
                variant="secondary"
                className="text-[10px] tracking-wider uppercase bg-white/5 border-white/10 text-titanium-muted"
              >
                {brand.country}
              </Badge>
            )}
          </CardHeader>

          {/* Marque Details */}
          <CardContent className="px-6 py-2 space-y-2">
            <CardTitle className="text-xl font-bold tracking-tight text-white group-hover:text-racing-red transition-colors">
              {brand.name}
            </CardTitle>

            {brand.description && (
              <p className="text-xs text-titanium-muted line-clamp-2 leading-relaxed">
                {brand.description}
              </p>
            )}
          </CardContent>
        </div>

        {/* Footer Link Action */}
        <CardFooter className="px-6 py-4 border-t border-white/5 flex items-center justify-between text-xs text-titanium-muted group-hover:text-chrome transition-colors">
          <span className="font-medium tracking-wide">{t('viewAllocations')}</span>
          <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 text-racing-red" />
        </CardFooter>
      </Card>
    </Link>
  );
}
