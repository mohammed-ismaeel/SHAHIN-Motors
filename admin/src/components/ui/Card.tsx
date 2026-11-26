import React from 'react';
import { cn } from '../../lib/utils';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({
  children,
  className,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-obsidian-900/90 border border-white/10 rounded-lg shadow-luxury-card backdrop-blur-md overflow-hidden text-white transition-all duration-300 hover:border-racing-red/40',
        className,
      )}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, className }) => {
  return (
    <div
      className={cn(
        'px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-obsidian-850/60',
        className,
      )}
    >
      <div>
        <h3 className="text-base font-semibold text-white tracking-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-titanium-muted mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const CardContent: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return <div className={cn('p-6', className)}>{children}</div>;
};
