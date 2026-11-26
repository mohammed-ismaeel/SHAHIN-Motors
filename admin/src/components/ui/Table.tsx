import React from 'react';
import { cn } from '../../lib/utils';

export const Table: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div className="w-full overflow-x-auto rounded-md border border-white/10 bg-obsidian-900/60">
    <table className={cn('w-full text-left text-sm text-chrome', className)}>
      {children}
    </table>
  </div>
);

export const TableHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <thead
    className={cn(
      'bg-obsidian-850/90 text-xs font-semibold text-titanium-muted uppercase tracking-wider border-b border-white/10',
      className,
    )}
  >
    {children}
  </thead>
);

export const TableBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => <tbody className={cn('divide-y divide-white/5 bg-transparent', className)}>{children}</tbody>;

export const TableRow: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className, onClick }) => (
  <tr
    onClick={onClick}
    className={cn(
      'hover:bg-white/[0.04] transition-colors duration-150',
      onClick && 'cursor-pointer',
      className,
    )}
  >
    {children}
  </tr>
);

export const TableHead: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className, onClick }) => (
  <th
    scope="col"
    onClick={onClick}
    className={cn('px-4 py-3.5 whitespace-nowrap', onClick && 'cursor-pointer', className)}
  >
    {children}
  </th>
);

export const TableCell: React.FC<{
  children?: React.ReactNode;
  className?: string;
  colSpan?: number;
}> = ({ children, className, colSpan }) => (
  <td
    colSpan={colSpan}
    className={cn('px-4 py-3.5 whitespace-nowrap align-middle text-white', className)}
  >
    {children}
  </td>
);
