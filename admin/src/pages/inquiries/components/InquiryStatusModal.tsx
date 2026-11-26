import React, { useState, useEffect } from 'react';
import { Inquiry, InquiryStatus } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { InquiryStatusBadge } from './InquiryStatusBadge';
import { inquiriesApi } from '../../../api/inquiries';
import { AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';

export const ALLOWED_STATUS_TRANSITIONS: Record<InquiryStatus, InquiryStatus[]> = {
  PENDING: ['CONTACTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  CONTACTED: ['IN_PROGRESS', 'RESOLVED', 'CLOSED', 'PENDING'],
  IN_PROGRESS: ['RESOLVED', 'CLOSED', 'CONTACTED', 'PENDING'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS', 'PENDING'],
  CLOSED: ['IN_PROGRESS', 'PENDING'],
};

interface InquiryStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  inquiry: Inquiry | null;
  onSuccess: (updated: Inquiry) => void;
}

export const InquiryStatusModal: React.FC<InquiryStatusModalProps> = ({
  isOpen,
  onClose,
  inquiry,
  onSuccess,
}) => {
  const { t } = useI18n();

  const [selectedStatus, setSelectedStatus] = useState<InquiryStatus | null>(null);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (inquiry) {
      setSelectedStatus(null);
      setFollowUpNotes(inquiry.notes || '');
      setErrorMessage(null);
    }
  }, [inquiry, isOpen]);

  if (!inquiry) return null;

  const permittedTransitions = ALLOWED_STATUS_TRANSITIONS[inquiry.status] || [];

  const handleUpdate = async () => {
    if (!selectedStatus && followUpNotes === (inquiry.notes || '')) {
      onClose();
      return;
    }

    const targetStatus = selectedStatus || inquiry.status;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await inquiriesApi.updateStatus(inquiry.id, {
        status: targetStatus,
        notes: followUpNotes.trim() ? followUpNotes.trim() : undefined,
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
        'Failed to update inquiry status. Please try again.';
      setErrorMessage(typeof message === 'string' ? message : JSON.stringify(message));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('updateStatus')}
      description={inquiry.customerName}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('cancel')}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleUpdate}
            disabled={isSubmitting || (!selectedStatus && followUpNotes === (inquiry.notes || ''))}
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
          <span className="text-titanium-muted">{t('colInquiryStatus')}:</span>
          <InquiryStatusBadge status={inquiry.status} />
        </div>

        {/* Permitted Transitions */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-white">
            {t('selectNewStatus')}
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
                    className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-racing-red/10 border-racing-red ring-1 ring-racing-red'
                        : 'bg-obsidian-850 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <InquiryStatusBadge status={statusOption} />
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-racing-red" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-titanium-muted italic">{t('noTransitionsAvailable')}</p>
          )}
        </div>

        {/* Follow-up Notes input */}
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <label className="block text-xs font-semibold text-white">
            {t('internalNotes')}
          </label>
          <textarea
            value={followUpNotes}
            onChange={(e) => setFollowUpNotes(e.target.value.slice(0, 2000))}
            maxLength={2000}
            rows={3}
            placeholder={t('notesPlaceholder')}
            className="w-full bg-obsidian-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors resize-none"
          />
          <div className="flex justify-between items-center text-[10px] text-titanium-muted">
            <span>{t('internalNotesHelp')}</span>
            <span>{followUpNotes.length} / 2000 {t('notesCharCount')}</span>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
