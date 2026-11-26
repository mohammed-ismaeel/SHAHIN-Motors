import React, { useState, useEffect } from 'react';
import { Appointment } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { AppointmentTypeBadge } from './AppointmentTypeBadge';
import { appointmentsApi } from '../../../api/appointments';
import { formatDamascusDate } from '../../../utils/timezone';
import { getOptimizedImageUrl } from '../../../lib/media';
import {
  Mail,
  Phone,
  Calendar,
  Clock,
  Car,
  FileText,
  Edit2,
  Check,
  X,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface AppointmentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  onOpenStatusModal: (appointment: Appointment) => void;
  onNotesUpdated: (updated: Appointment) => void;
}

export const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onOpenStatusModal,
  onNotesUpdated,
}) => {
  const { t, locale } = useI18n();

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [notesSuccess, setNotesSuccess] = useState(false);

  useEffect(() => {
    if (appointment) {
      setNotesDraft(appointment.internalNotes || '');
      setIsEditingNotes(false);
      setNotesError(null);
      setNotesSuccess(false);
    }
  }, [appointment, isOpen]);

  if (!appointment) return null;

  const vehicle = appointment.vehicle;
  const primaryImage = vehicle?.images?.find((img) => img.isPrimary) || vehicle?.images?.[0];

  // Format scheduled calendar date explicitly in Asia/Damascus
  const formattedScheduledDate = formatDamascusDate(appointment.appointmentDate, locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });

  const formattedSubmissionDate = new Date(appointment.createdAt).toLocaleDateString(
    locale === 'ar' ? 'ar-SA' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    setNotesError(null);
    setNotesSuccess(false);

    try {
      const updated = await appointmentsApi.updateNotes(appointment.id, {
        internalNotes: notesDraft.trim() || null,
      });
      setIsEditingNotes(false);
      setNotesSuccess(true);
      onNotesUpdated(updated);
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { message?: string; error?: string } };
      };
      const message =
        errorObj?.response?.data?.message ||
        errorObj?.response?.data?.error ||
        'Failed to save internal notes.';
      setNotesError(typeof message === 'string' ? message : JSON.stringify(message));
    } finally {
      setIsSavingNotes(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('appointmentDetails')}
      description={`${appointment.customerName} — ${formattedScheduledDate}`}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenStatusModal(appointment)}
            className="gap-1.5 border-racing-red/50 hover:bg-racing-red/10 text-white"
          >
            <Edit2 className="w-3.5 h-3.5 text-racing-red" />
            <span>{t('changeAppointmentStatus')}</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-white max-h-[70vh] overflow-y-auto pr-1">
        {/* Top Header Card: Customer Summary & Badges */}
        <div className="p-4 rounded-lg bg-obsidian-850 border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-obsidian-900 border border-white/15 flex items-center justify-center font-bold text-sm text-racing-red">
              {appointment.customerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appointment.customerName}</h3>
              <p className="text-[11px] text-titanium-muted flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3 h-3" />
                <span>
                  {t('inquiryReceivedAt')} {formattedSubmissionDate}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AppointmentTypeBadge type={appointment.type} />
            <AppointmentStatusBadge status={appointment.status} />
          </div>
        </div>

        {/* Schedule & Timing Card */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-racing-red" />
            <span>{t('appointmentInfo')}</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-2.5 rounded bg-obsidian-900/60 border border-white/5 flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-racing-red shrink-0" />
              <div>
                <span className="text-[10px] text-titanium-muted block">{t('colRequestedDate')}</span>
                <span className="text-xs font-bold text-white">{formattedScheduledDate}</span>
              </div>
            </div>

            <div className="p-2.5 rounded bg-obsidian-900/60 border border-white/5 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-racing-red shrink-0" />
              <div>
                <span className="text-[10px] text-titanium-muted block">{t('colTimeSlot')}</span>
                <span className="text-xs font-bold text-white">{appointment.timeSlot}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information Card */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider">
            {t('customerInformation')}
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2.5 p-2 rounded bg-obsidian-900/60 border border-white/5">
              <Mail className="w-4 h-4 text-titanium-muted shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-titanium-muted block">
                  {t('contactMethodEmail')}
                </span>
                <a
                  href={`mailto:${appointment.email}`}
                  className="text-white hover:text-racing-red transition-colors truncate block"
                >
                  {appointment.email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded bg-obsidian-900/60 border border-white/5">
              <Phone className="w-4 h-4 text-titanium-muted shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-titanium-muted block">
                  {t('contactMethodPhone')}
                </span>
                <a
                  href={`tel:${appointment.phone}`}
                  className="text-white hover:text-racing-red transition-colors truncate block font-mono"
                  dir="ltr"
                >
                  {appointment.phone}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Associated Vehicle Card or General Showroom Fallback */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-racing-red" />
            <span>{t('colVehicleInterested')}</span>
          </h4>

          {vehicle ? (
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-obsidian-900/80 border border-white/10">
              <div className="w-16 h-12 rounded bg-obsidian-800 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                {primaryImage ? (
                  <img
                    src={getOptimizedImageUrl(primaryImage.url, 'thumb')}
                    alt={vehicle.model}
                    crossOrigin="use-credentials"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Car className="w-6 h-6 text-titanium-muted/40" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  {vehicle.brand && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-titanium-muted">
                      {vehicle.brand.name}
                    </span>
                  )}
                  <span className="text-[10px] text-titanium-muted">·</span>
                  <span className="text-[10px] font-mono text-titanium-muted">{vehicle.year}</span>
                </div>
                <h5 className="text-xs font-bold text-white truncate">
                  {vehicle.model} {vehicle.trim ? `(${vehicle.trim})` : ''}
                </h5>
                {vehicle.price && (
                  <p className="text-[11px] font-mono text-emerald-400 mt-0.5">
                    {Number(vehicle.price).toLocaleString()} {vehicle.currency || 'USD'}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-obsidian-900/40 border border-dashed border-white/10 text-titanium-muted flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-titanium-muted/50 shrink-0" />
              <p className="text-[11px]">{t('generalInquiry')}</p>
            </div>
          )}
        </div>

        {/* Customer Message / Special Requests */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-racing-red" />
            <span>{t('appointmentCustomerMessage')}</span>
          </h4>

          {appointment.notes ? (
            <div className="p-3 rounded-lg bg-obsidian-900/80 border border-white/5 text-xs text-neutral-200 leading-relaxed whitespace-pre-wrap">
              {appointment.notes}
            </div>
          ) : (
            <p className="text-xs text-titanium-muted/60 italic">{t('noCustomerMessage')}</p>
          )}
        </div>

        {/* Internal Showroom Notes (Private Staff Notes) */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('internalShowroomNotes')}</span>
            </h4>

            {!isEditingNotes && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingNotes(true)}
                className="h-7 px-2 text-xs gap-1 text-titanium-muted hover:text-white hover:bg-white/5"
              >
                <Edit2 className="w-3 h-3 text-racing-red" />
                <span>{t('editNotes')}</span>
              </Button>
            )}
          </div>

          <p className="text-[11px] text-titanium-muted">{t('internalShowroomNotesHelp')}</p>

          {notesSuccess && (
            <div className="p-2 bg-emerald-950/40 border border-emerald-500/30 rounded text-emerald-300 text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('appointmentNotesUpdatedSuccess')}</span>
            </div>
          )}

          {notesError && (
            <div className="p-2 bg-red-950/40 border border-red-500/30 rounded text-red-300 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{notesError}</span>
            </div>
          )}

          {isEditingNotes ? (
            <div className="space-y-2">
              <textarea
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value.slice(0, 2000))}
                rows={3}
                maxLength={2000}
                placeholder={t('notesPlaceholder')}
                className="w-full p-2.5 bg-obsidian-900 border border-white/15 rounded-lg text-xs text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors resize-none"
              />

              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-mono ${
                    notesDraft.length > 1900 ? 'text-amber-400 font-bold' : 'text-titanium-muted'
                  }`}
                >
                  {notesDraft.length} / 2000 {t('notesCharCount')}
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsEditingNotes(false);
                      setNotesDraft(appointment.internalNotes || '');
                      setNotesError(null);
                    }}
                    disabled={isSavingNotes}
                    className="h-7 px-2.5 text-xs text-titanium-muted hover:text-white"
                  >
                    <X className="w-3 h-3 mr-1" />
                    <span>{t('cancel')}</span>
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="h-7 px-2.5 text-xs gap-1.5 bg-racing-red hover:bg-racing-red/90 text-white"
                  >
                    {isSavingNotes ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    <span>{isSavingNotes ? t('saving') : t('saveAppointmentNotes')}</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-obsidian-900/60 border border-white/5 text-xs min-h-[50px] text-neutral-300">
              {appointment.internalNotes ? (
                <p className="whitespace-pre-wrap">{appointment.internalNotes}</p>
              ) : (
                <span className="text-titanium-muted/50 italic text-[11px]">
                  {t('notesPlaceholder')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
