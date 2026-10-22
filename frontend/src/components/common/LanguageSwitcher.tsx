'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LanguageSwitcher() {
  const t = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLanguage = () => {
    const nextLocale = locale === 'en' ? 'ar' : 'en';
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <button
      onClick={toggleLanguage}
      className={cn(
        'group flex items-center gap-2 px-3 py-1.5 text-xs font-medium tracking-wider uppercase',
        'border border-white/10 bg-carbon-800/80 text-titanium hover:border-gold/40 hover:text-gold transition-all duration-300',
      )}
      aria-label="Switch Language"
    >
      <Globe className="h-3.5 w-3.5 text-gold group-hover:rotate-12 transition-transform duration-300" />
      <span>{locale === 'en' ? t('arabic') : t('english')}</span>
    </button>
  );
}
