import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { Footer } from './Footer';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

function renderFooter(locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Footer />
    </NextIntlClientProvider>,
  );
}

describe('Footer Navigation Component', () => {
  it('renders all main section links with clean locale-prefixed routes in English', () => {
    const { container } = renderFooter('en');

    // Collection column links
    const inventoryLink = screen.getByRole('link', { name: 'Collection' });
    expect(inventoryLink).toHaveAttribute('href', '/en/inventory');

    const brandsLink = screen.getByRole('link', { name: 'Manufacturers' });
    expect(brandsLink).toHaveAttribute('href', '/en/brands');

    const servicesLink = screen.getByRole('link', { name: 'Services' });
    expect(servicesLink).toHaveAttribute('href', '/en/services');

    // The Showroom column links
    const aboutLink = screen.getByRole('link', { name: 'The Showroom' });
    expect(aboutLink).toHaveAttribute('href', '/en/about');

    const faqLink = screen.getByRole('link', { name: 'FAQ' });
    expect(faqLink).toHaveAttribute('href', '/en/faq');

    const contactLink = screen.getByRole('link', { name: 'Inquiries' });
    expect(contactLink).toHaveAttribute('href', '/en/contact');

    // Verify absence of fake phone, email, and social links
    const textContent = container.textContent || '';
    expect(textContent).not.toContain('555-');
    expect(textContent).not.toContain('example.com');
    expect(textContent).not.toContain('instagram.com');
    expect(textContent).not.toContain('twitter.com');
  });

  it('renders Arabic translated navigation links correctly with localized hrefs', () => {
    renderFooter('ar');

    expect(screen.getByRole('link', { name: 'المجموعة' })).toHaveAttribute('href', '/ar/inventory');
    expect(screen.getByRole('link', { name: 'الصناع' })).toHaveAttribute('href', '/ar/brands');
    expect(screen.getByRole('link', { name: 'الخدمات' })).toHaveAttribute('href', '/ar/services');
    expect(screen.getByRole('link', { name: 'عن الصالة' })).toHaveAttribute('href', '/ar/about');
    expect(screen.getByRole('link', { name: 'الأسئلة الشائعة' })).toHaveAttribute('href', '/ar/faq');
    expect(screen.getByRole('link', { name: 'الاستفسارات' })).toHaveAttribute('href', '/ar/contact');
  });
});
