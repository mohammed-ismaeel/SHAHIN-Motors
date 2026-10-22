'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Shield, Sparkles } from 'lucide-react';

export function Header() {
  const t = useTranslations('nav');
  const common = useTranslations('common');

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 glass-panel">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-8">
        {/* Brand Identity */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border border-gold/40 bg-obsidian-900 group-hover:border-gold group-hover:shadow-glow-gold transition-all duration-300">
            <Shield className="h-5 w-5 text-gold" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-widest text-white uppercase group-hover:text-gold transition-colors">
              {common('brandName')}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-titanium-muted">
              Atelier
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-8 rtl:space-x-reverse text-xs uppercase tracking-widest font-medium text-titanium-muted">
          <Link href="/" className="hover:text-gold transition-colors py-2">
            {t('inventory')}
          </Link>
          <Link href="/" className="hover:text-gold transition-colors py-2">
            {t('brands')}
          </Link>
          <Link href="/" className="hover:text-gold transition-colors py-2">
            {t('vipServices')}
          </Link>
          <Link href="/" className="hover:text-gold transition-colors py-2">
            {t('about')}
          </Link>
          <Link href="/" className="hover:text-gold transition-colors py-2">
            {t('contact')}
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-4">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
