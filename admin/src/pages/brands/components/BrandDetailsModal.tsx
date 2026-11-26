import React from 'react';
import { Brand } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Globe, Car, Edit2, Calendar } from 'lucide-react';

interface BrandDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  brand: Brand | null;
  onEdit: (brand: Brand) => void;
}

export const BrandDetailsModal: React.FC<BrandDetailsModalProps> = ({
  isOpen,
  onClose,
  brand,
  onEdit,
}) => {
  const { t, locale } = useI18n();

  if (!brand) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={brand.name}
      description={brand.country}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onClose();
              onEdit(brand);
            }}
            className="gap-1.5"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{t('editBrand')}</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-white">
        {/* Header with Emblem & Publication Badge */}
        <div className="p-4 rounded-lg bg-obsidian-850 border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-lg bg-obsidian-900 border border-white/15 p-2 flex items-center justify-center shrink-0">
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  crossOrigin="use-credentials"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-sm font-bold text-titanium-muted">
                  {brand.name.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{brand.name}</h3>
              <p className="text-[11px] font-mono text-titanium-muted">{brand.slug}</p>
            </div>
          </div>

          <Badge variant={brand.isPublished ? 'primary' : 'neutral'}>
            {brand.isPublished ? t('visibilityPublished') : t('visibilityDraft')}
          </Badge>
        </div>

        {/* Brand Details Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-obsidian-850 border border-white/10">
            <span className="text-[11px] text-titanium-muted block mb-1">
              {t('colCountry')}
            </span>
            <div className="flex items-center gap-1.5 font-medium text-white">
              <Globe className="w-4 h-4 text-titanium-subtle" />
              <span>{brand.country}</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-obsidian-850 border border-white/10">
            <span className="text-[11px] text-titanium-muted block mb-1">
              {t('associatedVehicles')}
            </span>
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <Car className="w-4 h-4 text-racing-red" />
              <span>{brand._count?.vehicles ?? 0}</span>
              <span className="text-titanium-muted font-normal text-[11px]">
                {locale === 'ar' ? 'طراز' : 'models'}
              </span>
            </div>
          </div>
        </div>

        {/* Overview Description */}
        {brand.description && (
          <div className="p-3 rounded-lg bg-obsidian-850 border border-white/10 space-y-1">
            <span className="text-[11px] text-titanium-muted block">
              {locale === 'ar' ? 'الوصف' : 'Description'}
            </span>
            <p className="text-xs text-chrome leading-relaxed">{brand.description}</p>
          </div>
        )}

        {/* Metadata Dates */}
        <div className="p-2.5 rounded bg-black/40 border border-white/5 flex items-center justify-between text-[11px] text-titanium-subtle">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {locale === 'ar' ? 'تاريخ الإضافة:' : 'Created:'}{' '}
              {brand.createdAt ? new Date(brand.createdAt).toLocaleDateString() : '—'}
            </span>
          </div>
          <div>
            <span>
              {locale === 'ar' ? 'آخر تحديث:' : 'Updated:'}{' '}
              {brand.updatedAt ? new Date(brand.updatedAt).toLocaleDateString() : '—'}
            </span>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
