import React, { useState } from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Vehicle } from '../../../types';
import { vehicleApi } from '../../../api/vehicles';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import axios from 'axios';

interface DeleteVehicleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  onSuccess: (message: string) => void;
}

export const DeleteVehicleDialog: React.FC<DeleteVehicleDialogProps> = ({
  isOpen,
  onClose,
  vehicle,
  onSuccess,
}) => {
  const { t } = useI18n();
  const [isDeleting, setIsDeleting] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  if (!vehicle) return null;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setConflictError(null);
      await vehicleApi.deleteVehicle(vehicle.id);
      onSuccess(t('vehicleDeletedSuccess'));
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 409) {
          // HTTP 409 Conflict: linked to inquiries or appointments
          const message = err.response.data?.message || t('deleteConflictMessage');
          setConflictError(message);
        } else {
          setConflictError(err.response?.data?.message || t('errorGeneric'));
        }
      } else {
        setConflictError(t('errorGeneric'));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    if (!isDeleting) {
      setConflictError(null);
      onClose();
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title={t('dialogDeleteVehicle')}
      description={`${vehicle.brand?.name} ${vehicle.model} (${vehicle.year})`}
      maxWidth="md"
      footer={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isDeleting}
          >
            {t('cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? t('btnDeleting') : t('btnConfirmDelete')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {conflictError ? (
          <div className="p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-red-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h5 className="font-bold text-red-100 text-sm">{t('deleteConflictTitle')}</h5>
              <p className="leading-relaxed">{conflictError}</p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 bg-amber-950/40 border border-amber-500/30 rounded-lg text-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium leading-relaxed">{t('deleteWarning')}</p>
            </div>
          </div>
        )}

        <div className="bg-obsidian-850 p-3 rounded border border-white/10 space-y-1 text-titanium-muted">
          <div>
            <span className="text-white font-semibold">{vehicle.brand?.name} {vehicle.model}</span>
            {vehicle.trim && <span> • {vehicle.trim}</span>}
          </div>
          {vehicle.vin && (
            <div className="font-mono text-[11px]">
              VIN: <span className="text-chrome">{vehicle.vin}</span>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
