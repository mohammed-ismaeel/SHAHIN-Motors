import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-racing-red/50 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-racing-red text-white font-semibold hover:bg-racing-red-hover hover:shadow-glow-red border border-racing-red/60',
        secondary:
          'bg-obsidian-800 text-chrome border border-white/10 hover:bg-carbon-700 hover:border-chrome/40 hover:text-white',
        outline:
          'border border-chrome/30 text-chrome hover:border-racing-red hover:text-racing-red hover:bg-racing-red/10',
        ghost:
          'text-titanium-muted hover:text-white hover:bg-white/5',
        link:
          'text-racing-red underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        default: 'h-11 px-6 py-2.5 rounded-none',
        sm: 'h-9 px-4 text-xs rounded-none',
        lg: 'h-13 px-8 text-base rounded-none font-semibold tracking-wide',
        icon: 'h-10 w-10 rounded-none',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
