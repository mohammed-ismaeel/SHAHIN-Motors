import React from 'react';
import { AppointmentType } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Gauge, Compass, RefreshCw } from 'lucide-react';

interface AppointmentTypeBadgeProps {
  type: AppointmentType;
  className?: string;
  showIcon?: boolean;
}

export const AppointmentTypeBadge: React.FC<AppointmentTypeBadgeProps> = ({
  type,
  className = '',
  showIcon = true,
}) => {
  const { t } = useI18n();

  const config: Record<
    AppointmentType,
    { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    TEST_DRIVE: {
      label: t('typeTestDrive'),
      bg: 'bg-red-500/10',
      text: 'text-racing-red',
      border: 'border-racing-red/30',
      icon: <Gauge className="w-3.5 h-3.5" />,
    },
    SHOWROOM_CONSULTATION: {
      label: t('typeShowroomConsultation'),
      bg: 'bg-indigo-500/10',
      text: 'text-indigo-400',
      border: 'border-indigo-500/30',
      icon: <Compass className="w-3.5 h-3.5" />,
    },
    TRADE_IN_VALUATION: {
      label: t('typeTradeInValuation'),
      bg: 'bg-teal-500/10',
      text: 'text-teal-400',
      border: 'border-teal-500/30',
      icon: <RefreshCw className="w-3.5 h-3.5" />,
    },
  };

  const current = config[type] || {
    label: type,
    bg: 'bg-neutral-800',
    text: 'text-neutral-300',
    border: 'border-neutral-700',
    icon: null,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${current.bg} ${current.text} ${current.border} ${className}`}
    >
      {showIcon && current.icon}
      <span>{current.label}</span>
    </span>
  );
};
