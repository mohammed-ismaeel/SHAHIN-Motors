import React from 'react';
import { InquiryStatus } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Clock, PhoneCall, RefreshCw, CheckCircle2, Archive } from 'lucide-react';

interface InquiryStatusBadgeProps {
  status: InquiryStatus;
  className?: string;
  showIcon?: boolean;
}

export const InquiryStatusBadge: React.FC<InquiryStatusBadgeProps> = ({
  status,
  className = '',
  showIcon = true,
}) => {
  const { t } = useI18n();

  const config: Record<
    InquiryStatus,
    { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    PENDING: {
      label: t('statusPending'),
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      icon: <Clock className="w-3 h-3" />,
    },
    CONTACTED: {
      label: t('statusContacted'),
      bg: 'bg-sky-500/10',
      text: 'text-sky-400',
      border: 'border-sky-500/30',
      icon: <PhoneCall className="w-3 h-3" />,
    },
    IN_PROGRESS: {
      label: t('statusInProgress'),
      bg: 'bg-purple-500/10',
      text: 'text-purple-400',
      border: 'border-purple-500/30',
      icon: <RefreshCw className="w-3 h-3" />,
    },
    RESOLVED: {
      label: t('statusResolved'),
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    CLOSED: {
      label: t('statusClosed'),
      bg: 'bg-zinc-500/10',
      text: 'text-zinc-400',
      border: 'border-zinc-500/30',
      icon: <Archive className="w-3 h-3" />,
    },
  };

  const current = config[status] || config.PENDING;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${current.bg} ${current.text} ${current.border} ${className}`}
    >
      {showIcon && current.icon}
      <span>{current.label}</span>
    </span>
  );
};
