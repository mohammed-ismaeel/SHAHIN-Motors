import React, { useState, useEffect } from 'react';
import { Inquiry } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { InquiryStatusBadge } from './InquiryStatusBadge';
import { inquiriesApi } from '../../../api/inquiries';
import { getOptimizedImageUrl } from '../../../lib/media';
import {
  Mail,
  Phone,
  Calendar,
  MessageSquare,
  Car,
  FileText,
  Edit2,
  Check,
  X,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';

interface InquiryDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  inquiry: Inquiry | null;
  onOpenStatusModal: (inquiry: Inquiry) => void;
  onNotesUpdated: (updated: Inquiry) => void;
}

export const InquiryDetailsModal: React.FC<InquiryDetailsModalProps> = ({
  isOpen,
  onClose,
  inquiry,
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
    if (inquiry) {
      setNotesDraft(inquiry.notes || '');
      setIsEditingNotes(false);
      setNotesError(null);
      setNotesSuccess(false);
    }
  }, [inquiry, isOpen]);

  if (!inquiry) return null;

  const vehicle = inquiry.vehicle;
  const primaryImage = vehicle?.images?.find((img) => img.isPrimary) || vehicle?.images?.[0];

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    setNotesError(null);
    setNotesSuccess(false);

    try {
      const updated = await inquiriesApi.updateNotes(inquiry.id, {
        notes: notesDraft.trim(),
      });
      onNotesUpdated(updated);
      setIsEditingNotes(false);
      setNotesSuccess(true);
      setTimeout(() => setNotesSuccess(false), 3000);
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

  const formattedDate = new Date(inquiry.createdAt).toLocaleDateString(
    locale === 'ar' ? 'ar-SA' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('inquiryDetails')}
      description={`${inquiry.customerName} — ${formattedDate}`}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenStatusModal(inquiry)}
            className="gap-1.5 border-racing-red/50 hover:bg-racing-red/10 text-white"
          >
            <Edit2 className="w-3.5 h-3.5 text-racing-red" />
            <span>{t('changeStatus')}</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-white max-h-[70vh] overflow-y-auto pr-1">
        {/* Top Header Card: Status & Customer Summary */}
        <div className="p-4 rounded-lg bg-obsidian-850 border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-obsidian-900 border border-white/15 flex items-center justify-center font-bold text-sm text-racing-red">
              {inquiry.customerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{inquiry.customerName}</h3>
              <p className="text-[11px] text-titanium-muted flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3 h-3" />
                <span>{formattedDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <InquiryStatusBadge status={inquiry.status} />
          </div>
        </div>

        {/* Contact Information Card */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider">
            {t('customerInformation')}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2.5 p-2 rounded bg-obsidian-900/60 border border-white/5">
              <Mail className="w-4 h-4 text-titanium-muted shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-titanium-muted block">
                  {t('contactMethodEmail')}
                </span>
                <a
                  href={`mailto:${inquiry.email}`}
                  className="text-white hover:text-racing-red transition-colors truncate block"
                >
                  {inquiry.email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded bg-obsidian-900/60 border border-white/5">
              <Phone className="w-4 h-4 text-titanium-muted shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-titanium-muted block">
                  {t('colContactMethod')} ({inquiry.preferredContactMethod || 'EMAIL'})
                </span>
                <a
                  href={`tel:${inquiry.phone}`}
                  className="text-white hover:text-racing-red transition-colors truncate block font-mono"
                >
                  {inquiry.phone}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Associated Vehicle Card or General Inquiry Notice */}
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
            <div className="p-3 rounded-lg bg-obsidian-900/40 border border-dashed border-white/10 flex items-center gap-2.5 text-titanium-muted">
              <HelpCircle className="w-4 h-4 text-titanium-muted shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">{t('generalInquiry')}</p>
                <p className="text-[10px] text-titanium-muted">{t('noVehicleAssociated')}</p>
              </div>
            </div>
          )}
        </div>

        {/* Customer Message */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2">
          <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('customerMessage')}</span>
          </h4>
          <div className="p-3 rounded-lg bg-obsidian-900/80 border border-white/5 text-xs text-titanium leading-relaxed whitespace-pre-wrap">
            {inquiry.message || '—'}
          </div>
        </div>

        {/* Internal Follow-up Notes Section */}
        <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('internalNotes')}</span>
            </h4>

            {!isEditingNotes && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingNotes(true)}
                className="h-6 px-2 text-[11px] gap-1 text-titanium-muted hover:text-white"
              >
                <Edit2 className="w-3 h-3" />
                <span>{t('editNotes')}</span>
              </Button>
            )}
          </div>

          {notesSuccess && (
            <div className="p-2 bg-emerald-950/40 border border-emerald-500/30 rounded text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{t('notesUpdatedSuccess')}</span>
            </div>
          )}

          {notesError && (
            <div className="p-2 bg-red-950/40 border border-red-500/30 rounded text-[11px] text-red-300 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>{notesError}</span>
            </div>
          )}

          {isEditingNotes ? (
            <div className="space-y-2">
              <textarea
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value.slice(0, 2000))}
                maxLength={2000}
                rows={4}
                placeholder={t('notesPlaceholder')}
                className="w-full bg-obsidian-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors resize-none"
              />
              <div className="flex items-center justify-between text-[10px] text-titanium-muted">
                <span>{notesDraft.length} / 2000 {t('notesCharCount')}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setNotesDraft(inquiry.notes || '');
                      setIsEditingNotes(false);
                      setNotesError(null);
                    }}
                    disabled={isSavingNotes}
                    className="h-6 px-2 text-[10px]"
                  >
                    <X className="w-3 h-3 mr-1" />
                    <span>{t('cancel')}</span>
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="h-6 px-2.5 text-[10px] bg-racing-red text-white"
                  >
                    {isSavingNotes ? (
                      <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                    ) : (
                      <Check className="w-3 h-3 mr-1" />
                    )}
                    <span>{t('saveNotes')}</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-obsidian-900/60 border border-white/5 text-xs text-titanium leading-relaxed">
              {inquiry.notes ? (
                <p className="whitespace-pre-wrap">{inquiry.notes}</p>
              ) : (
                <p className="text-titanium-muted italic">{t('internalNotesHelp')}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
