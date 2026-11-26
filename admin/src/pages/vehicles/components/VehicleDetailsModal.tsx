import React from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Vehicle } from '../../../types';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { getOptimizedImageUrl } from '../../../lib/media';
import { Car, ShieldCheck, Calendar, Sparkles, MessageSquare, Clock, Edit2, Trash2, ImageIcon } from 'lucide-react';

interface VehicleDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
  onManageMedia?: (vehicle: Vehicle) => void;
}

export const VehicleDetailsModal: React.FC<VehicleDetailsModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  onEdit,
  onDelete,
  onManageMedia,
}) => {
  const { t, locale } = useI18n();

  if (!vehicle) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`${vehicle.brand?.name} ${vehicle.model}`}
      description={`${vehicle.year} • ${vehicle.trim || vehicle.bodyType}`}
      maxWidth="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onManageMedia?.(vehicle);
              }}
              className="gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5 text-racing-red" />
              <span>{t('btnManageMedia')}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(vehicle);
              }}
              className="gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>{t('btnEdit')}</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onClose();
                onDelete(vehicle);
              }}
              className="gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('btnDelete')}</span>
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 text-white">
        {/* Image Preview & Badges */}
        <div className="w-full h-64 rounded-lg bg-black overflow-hidden relative border border-white/15">
          {vehicle.primaryImage?.url || vehicle.images?.[0]?.url ? (
            <img
              src={getOptimizedImageUrl(vehicle.primaryImage?.url || vehicle.images[0].url, 'medium')}
              alt={vehicle.model}
              crossOrigin="use-credentials"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-titanium-subtle">
              <Car className="w-16 h-16" />
            </div>
          )}
          <div className="absolute top-3 ltr:right-3 rtl:left-3 flex gap-2">
            {vehicle.isFeatured && (
              <Badge variant="primary" className="flex items-center gap-1 shadow-md">
                <Sparkles className="w-3 h-3 text-racing-red" />
                <span>{t('badgeFeatured')}</span>
              </Badge>
            )}
            <Badge variant={vehicle.isPublished ? 'primary' : 'neutral'} className="shadow-md">
              {vehicle.isPublished ? t('visibilityPublished') : t('visibilityDraft')}
            </Badge>
            <Badge
              variant={
                vehicle.status === 'AVAILABLE'
                  ? 'success'
                  : vehicle.status === 'RESERVED'
                    ? 'warning'
                    : 'neutral'
              }
              className="shadow-md"
            >
              {vehicle.status === 'AVAILABLE'
                ? t('statusAvailable')
                : vehicle.status === 'RESERVED'
                  ? t('statusReserved')
                  : t('statusSold')}
            </Badge>
          </div>
        </div>

        {/* Private VIN Banner (Admin Exclusive) */}
        <div className="p-3 bg-obsidian-850 rounded-lg border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="text-[10px] text-titanium-muted uppercase tracking-wider block font-semibold">
                {t('fieldVin')} • {locale === 'ar' ? 'سري للإدارة' : 'Confidential Admin VIN'}
              </span>
              <span className="font-mono text-sm font-bold text-white tracking-widest">
                {vehicle.vin || (locale === 'ar' ? 'غير مسجل' : 'Not Registered')}
              </span>
            </div>
          </div>
          <div className="text-right rtl:text-left text-[11px] text-titanium-muted">
            <span className="block">{t('colCreated')}</span>
            <span className="text-white font-medium">{formatDate(vehicle.createdAt, locale)}</span>
          </div>
        </div>

        {/* Core Metrics Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-obsidian-850 p-4 rounded-lg border border-white/10 text-xs">
          <div>
            <span className="text-titanium-muted block font-medium uppercase text-[10px]">
              {t('colPrice')}
            </span>
            <span className="font-bold text-white text-sm mt-0.5 block">
              {formatCurrency(vehicle.price, vehicle.currency, locale)}
            </span>
          </div>
          <div>
            <span className="text-titanium-muted block font-medium uppercase text-[10px]">
              {t('fieldMileage')}
            </span>
            <span className="font-semibold text-chrome text-xs mt-1 block">
              {vehicle.mileage.toLocaleString()} {vehicle.mileageUnit}
            </span>
          </div>
          <div>
            <span className="text-titanium-muted block font-medium uppercase text-[10px]">
              {t('fieldTransmission')}
            </span>
            <span className="font-semibold text-chrome text-xs mt-1 block">
              {vehicle.transmission}
            </span>
          </div>
          <div>
            <span className="text-titanium-muted block font-medium uppercase text-[10px]">
              {t('fieldBodyType')}
            </span>
            <span className="font-semibold text-chrome text-xs mt-1 block">
              {vehicle.bodyType}
            </span>
          </div>
        </div>

        {/* Detailed Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-obsidian-900/60 p-4 rounded-lg border border-white/10 text-xs">
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldFuelType')}</span>
            <span className="text-white font-medium">{vehicle.fuelType}</span>
          </div>
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldDrivetrain')}</span>
            <span className="text-white font-medium">{vehicle.drivetrain || '-'}</span>
          </div>
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldPowerHp')}</span>
            <span className="text-white font-medium">{vehicle.powerHp ? `${vehicle.powerHp} HP` : '-'}</span>
          </div>
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldExteriorColor')}</span>
            <span className="text-white font-medium">{vehicle.exteriorColor}</span>
          </div>
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldInteriorColor')}</span>
            <span className="text-white font-medium">{vehicle.interiorColor}</span>
          </div>
          <div>
            <span className="text-titanium-muted text-[11px] block">{t('fieldEngineSize')}</span>
            <span className="text-white font-medium">{vehicle.engineSize || '-'}</span>
          </div>
        </div>

        {/* Relation Counts / CRM References */}
        {vehicle._count && (
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-obsidian-850 rounded-lg border border-white/10 flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-chrome" />
              <div>
                <span className="text-[10px] text-titanium-muted uppercase block font-semibold">
                  {t('inquiriesTitle')}
                </span>
                <span className="text-sm font-bold text-white">{vehicle._count.inquiries}</span>
              </div>
            </div>
            <div className="p-3 bg-obsidian-850 rounded-lg border border-white/10 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-chrome" />
              <div>
                <span className="text-[10px] text-titanium-muted uppercase block font-semibold">
                  {t('appointmentsTitle')}
                </span>
                <span className="text-sm font-bold text-white">{vehicle._count.appointments}</span>
              </div>
            </div>
            <div className="p-3 bg-obsidian-850 rounded-lg border border-white/10 flex items-center gap-3">
              <Clock className="w-5 h-5 text-chrome" />
              <div>
                <span className="text-[10px] text-titanium-muted uppercase block font-semibold">
                  Images
                </span>
                <span className="text-sm font-bold text-white">{vehicle._count.images || vehicle.images?.length || 0}</span>
              </div>
            </div>
          </div>
        )}

        {/* Descriptions */}
        {(vehicle.descriptionEn || vehicle.descriptionAr) && (
          <div className="space-y-2 text-xs">
            <h5 className="font-semibold text-chrome uppercase tracking-wider text-[11px]">
              Showroom Descriptions
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {vehicle.descriptionEn && (
                <div className="bg-obsidian-850 p-3 rounded border border-white/10">
                  <span className="text-[10px] text-titanium-subtle block font-semibold uppercase mb-1">English</span>
                  <p className="text-titanium-muted leading-relaxed whitespace-pre-wrap">{vehicle.descriptionEn}</p>
                </div>
              )}
              {vehicle.descriptionAr && (
                <div dir="rtl" className="bg-obsidian-850 p-3 rounded border border-white/10">
                  <span className="text-[10px] text-titanium-subtle block font-semibold uppercase mb-1">العربية</span>
                  <p className="text-titanium-muted leading-relaxed whitespace-pre-wrap">{vehicle.descriptionAr}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
};
