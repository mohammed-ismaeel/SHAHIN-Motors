import React, { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-chrome uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <input
          id={id}
          ref={ref}
          className={cn(
            'w-full px-3.5 py-2 text-sm bg-obsidian-800 border rounded-md shadow-sm transition-colors duration-150',
            'focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red',
            'placeholder:text-titanium-subtle text-white',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-obsidian-900',
            error
              ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
              : 'border-white/15',
            className,
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
        {helperText && !error && (
          <p className="text-xs text-titanium-muted">{helperText}</p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
void React;
