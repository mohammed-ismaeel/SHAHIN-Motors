import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-racing-red disabled:opacity-50 disabled:cursor-not-allowed select-none rounded-md';

    const variants = {
      primary:
        'bg-racing-red text-white hover:bg-racing-red-hover hover:shadow-glow-red border border-racing-red/60 font-semibold shadow-sm',
      secondary:
        'bg-obsidian-800 text-chrome border border-white/10 hover:bg-carbon-700 hover:border-chrome/40 hover:text-white',
      outline:
        'border border-white/20 bg-transparent text-chrome hover:border-racing-red hover:text-racing-red hover:bg-racing-red/10',
      danger:
        'bg-red-950/60 text-red-300 border border-red-800/60 hover:bg-red-900/80 hover:text-white',
      ghost:
        'bg-transparent text-titanium-muted hover:text-white hover:bg-white/5',
    };

    const sizes = {
      sm: 'text-xs px-2.5 py-1.5 gap-1.5',
      md: 'text-sm px-4 py-2 gap-2',
      lg: 'text-base px-5 py-2.5 gap-2.5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
void React;
