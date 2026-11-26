'use client';

import * as React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Menu, X } from 'lucide-react';

type NavHref = '/' | '/inventory' | '/brands' | '/services' | '/about' | '/contact';

interface NavItem {
  href: NavHref;
  label: string;
}

export function Header() {
  const t = useTranslations('nav');
  const common = useTranslations('common');
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const toggleButtonRef = React.useRef<HTMLButtonElement>(null);

  const navLinks: NavItem[] = [
    { href: '/', label: t('home') },
    { href: '/inventory', label: t('inventory') },
    { href: '/brands', label: t('brands') },
    { href: '/services', label: t('services') },
    { href: '/about', label: t('about') },
    { href: '/contact', label: t('contact') },
  ];

  const isLinkActive = (href: NavHref) => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(href);
  };

  // Keyboard accessibility: Close mobile drawer on Escape key and return focus
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 glass-panel bg-obsidian-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-8">
        {/* Genuine Brand Identity */}
        <Link href="/" className="group flex items-center gap-3.5 transition-opacity hover:opacity-95">
          <div className="relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center overflow-hidden rounded border border-white/15 bg-black transition-all duration-300 group-hover:border-racing-red/60 group-hover:shadow-glow-red shrink-0">
            <Image
              src="/brand/logo.png"
              alt="SHAHIN Motors Official Logo"
              width={48}
              height={48}
              priority
              className="object-contain"
            />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-base sm:text-xl font-black tracking-widest text-white uppercase font-sans">
              <span className="text-racing-red">SHAHIN</span>
              <span className="text-chrome">MOTORS</span>
            </div>
            <span className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-titanium-muted font-medium">
              {common('showroom')}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center space-x-3.5 lg:space-x-6 xl:space-x-8 rtl:space-x-reverse text-xs uppercase tracking-wider lg:tracking-widest font-medium"
        >
          {navLinks.map((link) => {
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`py-2 relative group focus:outline-none focus:text-white transition-colors ${
                  active ? 'text-white font-semibold' : 'text-titanium-muted hover:text-white'
                }`}
              >
                <span>{link.label}</span>
                <span
                  className={`absolute bottom-0 left-0 rtl:left-auto rtl:right-0 h-[2px] bg-racing-red transition-all duration-300 ${
                    active ? 'w-full' : 'w-0 group-hover:w-full group-focus:w-full'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Desktop Language Switcher */}
        <div className="hidden md:flex items-center gap-4">
          <LanguageSwitcher />
        </div>

        {/* Mobile Controls (Language Switcher & Hamburger Button) */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher />
          <button
            ref={toggleButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2.5 text-titanium-muted hover:text-white focus:outline-none focus:ring-1 focus:ring-racing-red rounded border border-white/10 bg-obsidian-900 touch-manipulation"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          role="region"
          aria-label="Mobile Navigation"
          className="md:hidden border-b border-white/10 bg-obsidian-950/98 backdrop-blur-xl px-6 py-4 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <nav className="flex flex-col space-y-2 text-xs font-semibold uppercase tracking-wider">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between py-3 px-4 border rounded transition-all duration-200 ${
                    active
                      ? 'border-racing-red/50 bg-racing-red/10 text-white shadow-glow-red/10'
                      : 'border-white/5 bg-obsidian-900/60 text-titanium-muted hover:text-white hover:border-racing-red/30'
                  }`}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-racing-red shadow-glow-red" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
