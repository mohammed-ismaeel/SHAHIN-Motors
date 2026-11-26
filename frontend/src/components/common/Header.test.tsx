import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { Header } from './Header';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

// Mock routing hooks
const mockUsePathname = vi.fn();
const mockRouter = { push: vi.fn(), replace: vi.fn() };

vi.mock('@/i18n/routing', async () => {
  const actual = await vi.importActual<any>('@/i18n/routing');
  return {
    ...actual,
    usePathname: () => mockUsePathname(),
    useRouter: () => mockRouter,
  };
});

function renderHeader(locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Header />
    </NextIntlClientProvider>,
  );
}

describe('Header Navigation Component', () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue('/');
  });

  it('renders official brand logo, title, and all 6 primary navigation destinations in English', () => {
    mockUsePathname.mockReturnValue('/inventory');
    renderHeader('en');

    // Brand logo & title
    expect(screen.getByAltText('SHAHIN Motors Official Logo')).toBeInTheDocument();
    expect(screen.getByText('MOTORS')).toBeInTheDocument();

    // 6 primary destinations in desktop navigation
    const nav = screen.getByRole('navigation', { name: 'Main Navigation' });
    expect(nav).toBeInTheDocument();

    const homeLink = screen.getByRole('link', { name: 'Home' });
    expect(homeLink).toHaveAttribute('href', '/en');

    const inventoryLink = screen.getByRole('link', { name: 'Collection' });
    expect(inventoryLink).toHaveAttribute('href', '/en/inventory');
    expect(inventoryLink).toHaveAttribute('aria-current', 'page');

    const brandsLink = screen.getByRole('link', { name: 'Manufacturers' });
    expect(brandsLink).toHaveAttribute('href', '/en/brands');

    const servicesLink = screen.getByRole('link', { name: 'Services' });
    expect(servicesLink).toHaveAttribute('href', '/en/services');

    const aboutLink = screen.getByRole('link', { name: 'The Showroom' });
    expect(aboutLink).toHaveAttribute('href', '/en/about');

    const contactLink = screen.getByRole('link', { name: 'Inquiries' });
    expect(contactLink).toHaveAttribute('href', '/en/contact');
  });

  it('renders Arabic translated navigation links with localized hrefs', () => {
    mockUsePathname.mockReturnValue('/');
    renderHeader('ar');

    expect(screen.getByRole('link', { name: 'الرئيسية' })).toHaveAttribute('href', '/ar');
    expect(screen.getByRole('link', { name: 'المجموعة' })).toHaveAttribute('href', '/ar/inventory');
    expect(screen.getByRole('link', { name: 'الصناع' })).toHaveAttribute('href', '/ar/brands');
    expect(screen.getByRole('link', { name: 'الخدمات' })).toHaveAttribute('href', '/ar/services');
    expect(screen.getByRole('link', { name: 'عن الصالة' })).toHaveAttribute('href', '/ar/about');
    expect(screen.getByRole('link', { name: 'الاستفسارات' })).toHaveAttribute('href', '/ar/contact');
  });

  it('toggles mobile drawer on hamburger click and closes on link click or Escape key', () => {
    mockUsePathname.mockReturnValue('/services');
    renderHeader('en');

    const toggleButton = screen.getByRole('button', { name: /open navigation menu/i });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

    // Click to open
    fireEvent.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

    const mobileDrawer = screen.getByRole('region', { name: 'Mobile Navigation' });
    expect(mobileDrawer).toBeInTheDocument();

    // Verify Escape key closes the drawer
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'Mobile Navigation' })).not.toBeInTheDocument();

    // Reopen and click a link to close
    fireEvent.click(toggleButton);
    expect(screen.getByRole('region', { name: 'Mobile Navigation' })).toBeInTheDocument();

    const mobileLinks = screen.getAllByRole('link', { name: 'The Showroom' });
    // Click the mobile link (last in list)
    fireEvent.click(mobileLinks[mobileLinks.length - 1]);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('correctly identifies active link for nested routes such as brand or vehicle details', () => {
    mockUsePathname.mockReturnValue('/brands/ferrari');
    renderHeader('en');

    const brandsLink = screen.getByRole('link', { name: 'Manufacturers' });
    expect(brandsLink).toHaveAttribute('aria-current', 'page');

    const homeLink = screen.getByRole('link', { name: 'Home' });
    expect(homeLink).not.toHaveAttribute('aria-current');
  });
});
