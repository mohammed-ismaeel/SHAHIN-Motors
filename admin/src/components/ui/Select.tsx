import React, { SelectHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, id, ...props }, ref) => {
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
        <select
          id={id}
          ref={ref}
          className={cn(
            'w-full px-3 py-2 text-sm bg-obsidian-800 border rounded-md shadow-sm transition-colors duration-150',
            'focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red',
            'text-white border-white/15 cursor-pointer',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-obsidian-900',
            error && 'border-red-500',
            className,
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-obsidian-900 text-white">
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
      </div>
    );
  },
);

Select.displayName = 'Select';
void React;
