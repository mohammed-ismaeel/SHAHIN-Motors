'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Shield } from 'lucide-react';

export function Footer() {
  const common = useTranslations('common');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-white/10 bg-obsidian-950 py-12 text-titanium-muted">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center border border-gold/40 bg-obsidian-900">
              <Shield className="h-4 w-4 text-gold" />
            </div>
            <span className="text-sm font-semibold tracking-widest text-white uppercase">
              {common('brandName')}
            </span>
          </div>
          <p className="text-xs tracking-wider text-titanium-muted text-center md:text-start">
            {common('tagline')}
          </p>
          <div className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-titanium">{common('phaseNotice')}</span>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] tracking-wider text-titanium-muted/70 gap-4">
          <p>
            &copy; {currentYear} {common('brandName')}. {common('allRightsReserved')}
          </p>
          <p className="font-mono text-[10px]">
            ARCH: MODULAR MONOLITH REST + NEXT-INTL APP ROUTER
          </p>
        </div>
      </div>
    </footer>
  );
}
