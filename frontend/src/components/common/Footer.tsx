'use client';

import * as React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export function Footer() {
  const common = useTranslations('common');
  const nav = useTranslations('nav');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-white/10 bg-obsidian-950 py-16 text-titanium-muted">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group focus:outline-none">
              <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded border border-white/15 bg-black transition-all group-hover:border-racing-red/60">
                <Image
                  src="/brand/logo.png"
                  alt="SHAHIN Motors Official Logo"
                  width={36}
                  height={36}
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-black tracking-widest text-white uppercase font-sans">
                  <span className="text-racing-red">SHAHIN</span>{' '}
                  <span className="text-chrome">MOTORS</span>
                </span>
                <span className="text-xs uppercase tracking-[0.2em] text-titanium-muted">
                  {common('showroom')}
                </span>
              </div>
            </Link>
            <p className="max-w-md text-xs sm:text-sm leading-relaxed text-titanium-muted">
              {common('tagline')}
            </p>
          </div>

          {/* Collection & Portfolios */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-white">
              {nav('inventory')}
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link
                  href="/inventory"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('inventory')}
                </Link>
              </li>
              <li>
                <Link
                  href="/brands"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('brands')}
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('services')}
                </Link>
              </li>
            </ul>
          </div>

          {/* The Showroom & Inquiries */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-white">
              {nav('about')}
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link
                  href="/about"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('about')}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('faq')}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-racing-red transition-colors focus:outline-none focus:text-white"
                >
                  {nav('contact')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs tracking-wider text-titanium-muted gap-4">
          <p>
            &copy; {currentYear} {common('brandName')}. {common('allRightsReserved')}
          </p>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-racing-red" />
            <span className="text-xs uppercase tracking-wider text-titanium-muted">
              Official Automotive Showroom
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
