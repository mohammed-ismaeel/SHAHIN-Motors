'use client';

import React, { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Vehicle } from '@/lib/api/vehicles';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle2, Plane, Sparkles, ArrowRight, ArrowLeft } from 'lucide-react';
import { VehicleInquiryModal } from './VehicleInquiryModal';

interface VehicleInquiryCardProps {
  vehicle: Vehicle;
  locale: string;
}

export function VehicleInquiryCard({ vehicle, locale }: VehicleInquiryCardProps) {
  const t = useTranslations('vehicleDetail');
  const common = useTranslations('common');
  const spotlight = useTranslations('spotlight');
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Status presentation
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

  return (
    <div
      data-testid="vehicle-inquiry-card"
      className="p-6 sm:p-8 border border-white/15 bg-obsidian-900 shadow-luxury-card sticky top-28 space-y-6"
    >
      {/* Top Header: Status & Verification */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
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
        <span className="text-[11px] uppercase tracking-wider text-titanium-muted flex items-center gap-1 font-mono">
          <Sparkles className="h-3 w-3 text-racing-red" />
          {t('verifiedShowroom')}
        </span>
      </div>

      {/* Price Display */}
      <div>
        <span className="text-xs uppercase tracking-widest text-titanium-muted block mb-1">
          {t('price')}
        </span>
        <div
          data-testid="vehicle-detail-price"
          className="text-2xl sm:text-3xl font-extrabold text-chrome font-mono"
        >
          {formattedPrice}
        </div>
      </div>

      {/* Inquiry Description */}
      <div className="space-y-1.5">
        <h4 className="text-sm font-bold text-white tracking-wide">
          {t('inquiryTitle')}
        </h4>
        <p className="text-xs text-titanium-muted leading-relaxed">
          {t('inquirySubtitle')}
        </p>
      </div>

      {/* Direct Functional Inquiry Action */}
      <Button
        ref={triggerRef}
        onClick={() => setIsModalOpen(true)}
        variant="primary"
        size="lg"
        className="w-full shadow-glow-red group flex items-center justify-center text-sm font-bold"
        aria-haspopup="dialog"
        aria-expanded={isModalOpen}
      >
        <span>{t('inquiryAction')}</span>
        <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
      </Button>

      {/* Interactive Modal */}
      <VehicleInquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        vehicle={vehicle}
        locale={locale}
        triggerRef={triggerRef}
      />

      {/* Concierge Guarantees */}
      <div className="pt-4 border-t border-white/5 space-y-2.5 text-xs text-titanium-muted">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-racing-red shrink-0" />
          <span>{t('discreet')}</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-racing-red shrink-0" />
          <span>{t('privateViewing')}</span>
        </div>
        <div className="flex items-center gap-2">
          <Plane className="h-4 w-4 text-racing-red shrink-0" />
          <span>{t('globalTransport')}</span>
        </div>
      </div>
    </div>
  );
}
