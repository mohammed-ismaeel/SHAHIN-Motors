import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLElement> {
  className?: string;
  as?: 'div' | 'span';
  /**
   * When true, this skeleton element acts as a standalone status region with
   * role="status", aria-busy="true", and a screen-reader loading announcement.
   * By default (false), skeleton shapes are marked aria-hidden="true" to avoid
   * duplicate or nested announcements inside composite loading containers.
   */
  asStatus?: boolean;
  label?: string;
}

/**
 * Base Skeleton primitive matching SHAHIN Motors dark obsidian luxury theme.
 * Respects prefers-reduced-motion with motion-reduce:animate-none.
 * By default aria-hidden="true" to keep decorative shapes invisible to assistive tech.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  as = 'div',
  asStatus = false,
  label = 'Loading...',
  ...props
}) => {
  const Component = as as any;
  if (asStatus) {
    return (
      <Component
        role="status"
        aria-busy="true"
        className={cn(
          'bg-white/[0.08] animate-pulse motion-reduce:animate-none rounded',
          as === 'span' ? 'inline-block' : '',
          className,
        )}
        {...props}
      >
        <span className="sr-only">{label}</span>
      </Component>
    );
  }

  return (
    <Component
      aria-hidden="true"
      className={cn(
        'bg-white/[0.08] animate-pulse motion-reduce:animate-none rounded',
        as === 'span' ? 'inline-block' : '',
        className,
      )}
      {...props}
    />
  );
};

export interface SkeletonTextProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  lines?: number;
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  className,
  lines = 1,
  ...props
}) => {
  if (lines > 1) {
    return (
      <div
        aria-hidden="true"
        className={cn('space-y-2 w-full', className)}
        {...props}
      >
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-4 bg-white/[0.08] animate-pulse motion-reduce:animate-none rounded',
              i === lines - 1 ? 'w-3/4' : 'w-full',
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'h-4 bg-white/[0.08] animate-pulse motion-reduce:animate-none rounded w-full',
        className,
      )}
      {...props}
    />
  );
};

export interface SkeletonCircleProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  size?: number | string;
}

export const SkeletonCircle: React.FC<SkeletonCircleProps> = ({
  className,
  size,
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-full bg-white/[0.08] animate-pulse motion-reduce:animate-none shrink-0',
        typeof size === 'string' ? size : '',
        className,
      )}
      {...props}
    />
  );
};

export interface SkeletonButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SkeletonButton: React.FC<SkeletonButtonProps> = ({
  className,
  size = 'md',
  ...props
}) => {
  const sizeClasses = {
    sm: 'h-8 w-20',
    md: 'h-9 w-24',
    lg: 'h-11 w-32',
  };

  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-white/[0.08] animate-pulse motion-reduce:animate-none rounded-lg',
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
};
