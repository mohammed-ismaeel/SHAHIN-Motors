import React, { useState, useEffect } from 'react';
import { Appointment, AppointmentStatus } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { appointmentsApi } from '../../../api/appointments';
import { AlertCircle, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export const ALLOWED_STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  REQUESTED: ['CONFIRMED', 'CANCELLED', 'COMPLETED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED', 'REQUESTED'],
  COMPLETED: ['CONFIRMED'],
  CANCELLED: ['REQUESTED', 'CONFIRMED'],
};

interface AppointmentStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  onSuccess: (updated: Appointment) => void;
}

export const AppointmentStatusModal: React.FC<AppointmentStatusModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onSuccess,
}) => {
  const { t } = useI18n();

  const [selectedStatus, setSelectedStatus] = useState<AppointmentStatus | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (appointment) {
      setSelectedStatus(null);
      setInternalNotes(appointment.internalNotes || '');
      setErrorMessage(null);
    }
  }, [appointment, isOpen]);

  if (!appointment) return null;

  const permittedTransitions = ALLOWED_STATUS_TRANSITIONS[appointment.status] || [];

  const isCorrectionTransition =
    (appointment.status === 'COMPLETED' && selectedStatus === 'CONFIRMED') ||
    (appointment.status === 'CANCELLED' && selectedStatus === 'REQUESTED') ||
    (appointment.status === 'CANCELLED' && selectedStatus === 'CONFIRMED');

  const handleUpdate = async () => {
    if (!selectedStatus && internalNotes === (appointment.internalNotes || '')) {
      onClose();
      return;
    }

    const targetStatus = selectedStatus || appointment.status;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await appointmentsApi.updateStatus(appointment.id, {
        status: targetStatus,
        internalNotes: internalNotes.trim() || undefined,
      });
      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { message?: string; error?: string } };
      };
      const message =
        errorObj?.response?.data?.message ||
        errorObj?.response?.data?.error ||
        'Failed to update appointment status. Please try again.';
      setErrorMessage(typeof message === 'string' ? message : JSON.stringify(message));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('changeAppointmentStatus')}
      description={appointment.customerName}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('cancel')}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleUpdate}
            disabled={isSubmitting || (!selectedStatus && internalNotes === (appointment.internalNotes || ''))}
            className="gap-2 bg-racing-red hover:bg-racing-red/90 text-white"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{t('updatingStatus')}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('saveChanges')}</span>
              </>
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-white">
        {errorMessage && (
          <div className="p-3 bg-red-950/50 border border-red-500/40 rounded-lg flex items-start gap-2.5 text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Current Status Row */}
        <div className="p-3 rounded-lg bg-obsidian-850 border border-white/10 flex items-center justify-between">
          <span className="text-titanium-muted">{t('colAppointmentStatus')}:</span>
          <AppointmentStatusBadge status={appointment.status} />
        </div>

        {/* Permitted Transitions */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-white">
            {t('selectNewAppointmentStatus')}
          </label>

          {permittedTransitions.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {permittedTransitions.map((statusOption) => {
                const isSelected = selectedStatus === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setSelectedStatus(statusOption)}
                    className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-racing-red bg-racing-red/10 text-white shadow-sm ring-1 ring-racing-red'
                        : 'border-white/10 bg-obsidian-850/60 hover:bg-obsidian-850 text-titanium-muted hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AppointmentStatusBadge status={statusOption} showIcon={false} />
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-racing-red" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-titanium-muted italic">
              {t('noTransitionsAvailable')}
            </p>
          )}
        </div>

        {/* Administrative Correction Warning */}
        {isCorrectionTransition && (
          <div className="p-3 bg-amber-950/40 border border-amber-500/30 rounded-lg flex items-start gap-2 text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">{t('adminCorrectionNotice')}</p>
          </div>
        )}

        {/* Optional Follow-up Internal Notes */}
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-white">
              {t('internalShowroomNotes')}
            </label>
            <span
              className={`text-[10px] font-mono ${
                internalNotes.length > 1900 ? 'text-amber-400 font-bold' : 'text-titanium-muted'
              }`}
            >
              {internalNotes.length} / 2000 {t('notesCharCount')}
            </span>
          </div>

          <p className="text-[11px] text-titanium-muted">{t('internalShowroomNotesHelp')}</p>

          <textarea
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value.slice(0, 2000))}
            rows={3}
            maxLength={2000}
            placeholder={t('notesPlaceholder')}
            className="w-full p-2.5 bg-obsidian-900 border border-white/15 rounded-lg text-xs text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors resize-none"
          />
        </div>
      </div>
    </Dialog>
  );
};
