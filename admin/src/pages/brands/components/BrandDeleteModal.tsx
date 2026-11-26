import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { brandsApi } from '../../../api/brands';
import { Brand } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { AlertTriangle, AlertCircle, Car, Loader2 } from 'lucide-react';

interface BrandDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  brand: Brand | null;
  onSuccess?: () => void;
}

export const BrandDeleteModal: React.FC<BrandDeleteModalProps> = ({
  isOpen,
  onClose,
  brand,
  onSuccess,
}) => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!brand) return;
      setErrorMessage(null);
      await brandsApi.deleteBrand(brand.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to delete brand';
      setErrorMessage(typeof msg === 'string' ? msg : JSON.stringify(msg));
    },
  });

  if (!brand) return null;

  const vehicleCount = brand._count?.vehicles ?? 0;
  const hasAssociatedVehicles = vehicleCount > 0;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('brandDeleteConfirm')}
      description={
        locale === 'ar'
          ? `حذف الشركة المصنعة: ${brand.name}`
          : `Permanently delete manufacturer: ${brand.name}`
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={mutation.isPending}>
            {t('cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={hasAssociatedVehicles || mutation.isPending}
            className="gap-2"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{locale === 'ar' ? 'جاري الحذف...' : 'Deleting...'}</span>
              </>
            ) : (
              <span>{locale === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Deletion Conflict Warning if vehicles are linked (HTTP 409 guard) */}
        {hasAssociatedVehicles ? (
          <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-white space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-semibold text-amber-400 text-xs">
                  {locale === 'ar' ? 'تعذر حذف العلامة التجارية' : 'Cannot Delete Brand'}
                </h5>
                <p className="text-[11px] text-titanium-muted mt-1 leading-relaxed">
                  {t('cannotDeleteBrandWithVehicles')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 rounded bg-black/40 border border-amber-500/20 text-chrome text-xs">
              <Car className="w-4 h-4 text-amber-500" />
              <span className="font-semibold text-white">{vehicleCount}</span>
              <span>{locale === 'ar' ? 'طراز مرتبط بهذه العلامة' : 'associated vehicle models'}</span>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-lg bg-racing-red/10 border border-racing-red/25 text-white flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-racing-red shrink-0 mt-0.5" />
            <p className="text-xs text-titanium-muted leading-relaxed">
              {t('brandDeleteWarning')}
            </p>
          </div>
        )}

        {/* API Error Message */}
        {errorMessage && (
          <div className="p-3 rounded-lg bg-racing-red/10 border border-racing-red/30 text-racing-red font-medium text-xs">
            {errorMessage}
          </div>
        )}

        {/* Brand Summary Card */}
        <div className="p-3 rounded-lg bg-obsidian-850 border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-obsidian-900 border border-white/15 p-1 flex items-center justify-center shrink-0">
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  crossOrigin="use-credentials"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-xs font-bold text-titanium-muted">
                  {brand.name.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <span className="font-semibold text-white block">{brand.name}</span>
              <span className="text-[11px] text-titanium-muted block">{brand.country}</span>
            </div>
          </div>

          <div className="text-right rtl:text-left text-xs font-mono text-titanium-subtle">
            {brand.slug}
          </div>
        </div>
      </div>
    </Dialog>
  );
};
