import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center px-2.5 py-0.5 text-xs font-semibold tracking-wider uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-racing-red/40',
  {
    variants: {
      variant: {
        default: 'bg-racing-red/10 text-racing-red border border-racing-red/30',
        secondary: 'bg-obsidian-800 text-chrome border border-white/10',
        racing: 'bg-racing-red text-white border border-racing-red/80 font-bold',
        success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
        destructive: 'bg-red-500/15 text-red-400 border border-red-500/30',
        outline: 'border border-chrome/30 text-chrome bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
