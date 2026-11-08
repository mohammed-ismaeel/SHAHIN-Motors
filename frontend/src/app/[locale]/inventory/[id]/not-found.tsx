'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Sparkles, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLocale } from 'next-intl';

export default function VehicleNotFound() {
  const t = useTranslations('vehicleDetail');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      data-testid="vehicle-not-found"
      className="min-h-[70vh] flex items-center justify-center px-6 py-20 bg-obsidian-950 text-white"
    >
      <div className="max-w-md w-full border border-white/10 bg-obsidian-900/90 p-8 sm:p-12 text-center shadow-luxury-card backdrop-blur-md space-y-6">
        <div className="mx-auto h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-racing-red">
          <Sparkles className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {t('notFoundTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {t('notFoundSubtitle')}
          </p>
        </div>

        <Link href="/inventory" className="inline-block focus:outline-none pt-2">
          <Button variant="primary" size="sm" className="shadow-glow-red group">
            <span>{t('browseCatalog')}</span>
            <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
