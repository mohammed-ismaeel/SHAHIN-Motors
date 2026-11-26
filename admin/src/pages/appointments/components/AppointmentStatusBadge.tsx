import React from 'react';
import { AppointmentStatus } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Clock, CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';

interface AppointmentStatusBadgeProps {
  status: AppointmentStatus;
  className?: string;
  showIcon?: boolean;
}

export const AppointmentStatusBadge: React.FC<AppointmentStatusBadgeProps> = ({
  status,
  className = '',
  showIcon = true,
}) => {
  const { t } = useI18n();

  const config: Record<
    AppointmentStatus,
    { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    REQUESTED: {
      label: t('statusRequested'),
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      icon: <Clock className="w-3 h-3" />,
    },
    CONFIRMED: {
      label: t('statusConfirmed'),
      bg: 'bg-sky-500/10',
      text: 'text-sky-400',
      border: 'border-sky-500/30',
      icon: <CalendarCheck className="w-3 h-3" />,
    },
    COMPLETED: {
      label: t('statusCompleted'),
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    CANCELLED: {
      label: t('statusCancelled'),
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      border: 'border-rose-500/30',
      icon: <XCircle className="w-3 h-3" />,
    },
  };

  const current = config[status] || {
    label: status,
    bg: 'bg-neutral-800',
    text: 'text-neutral-300',
    border: 'border-neutral-700',
    icon: null,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${current.bg} ${current.text} ${current.border} ${className}`}
    >
      {showIcon && current.icon}
      <span>{current.label}</span>
    </span>
  );
};
