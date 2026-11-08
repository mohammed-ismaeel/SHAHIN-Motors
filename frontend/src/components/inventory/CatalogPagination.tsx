'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CatalogPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  locale: string;
}

export function CatalogPagination({
  page,
  totalPages,
  onPageChange,
  locale,
}: CatalogPaginationProps) {
  const t = useTranslations('catalog');
  const isRtl = locale === 'ar';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  if (totalPages <= 1) return null;

  return (
    <div
      data-testid="catalog-pagination"
      className="flex items-center justify-between border-t border-white/10 pt-6 mt-10 w-full"
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="text-xs uppercase tracking-wider disabled:opacity-30 disabled:pointer-events-none"
      >
        <PrevIcon className="h-4 w-4 mr-1.5 rtl:ml-1.5 rtl:mr-0" />
        {t('pagination.previous')}
      </Button>

      <span className="text-xs font-mono text-titanium-muted tracking-widest uppercase">
        {t('pagination.pageOf', { page, totalPages })}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="text-xs uppercase tracking-wider disabled:opacity-30 disabled:pointer-events-none"
      >
        {t('pagination.next')}
        <NextIcon className="h-4 w-4 ml-1.5 rtl:mr-1.5 rtl:ml-0" />
      </Button>
    </div>
  );
}
