import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import AboutPage, { generateMetadata as generateAboutMetadata } from './page';
import enMessages from '../../../../messages/en.json';
import arMessages from '../../../../messages/ar.json';

// Mock next-intl/server
vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ locale, namespace }: { locale?: string; namespace?: string }) => {
    const msgs = locale === 'ar' ? arMessages : enMessages;
    return (key: string, values?: Record<string, any>) => {
      const section = namespace ? (msgs as Record<string, any>)[namespace] : msgs;
      const keys = key.split('.');
      let val: any = section;
      for (const k of keys) {
        val = val?.[k];
      }
      if (typeof val === 'string' && values) {
        Object.entries(values).forEach(([k, v]) => {
          val = val.replace(`{${k}}`, String(v));
        });
      }
      return val ?? key;
    };
  }),
}));

function renderWithIntl(ui: React.ReactElement | null, locale = 'en') {
  if (!ui) throw new Error('Expected non-null UI');
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('AboutPage Route Integration Tests', () => {
  it('renders breadcrumbs, hero, philosophy, approach, principles, journey, and CTAs in English', async () => {
    const pageEl = await AboutPage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    expect(screen.getByTestId('about-page')).toBeInTheDocument();

    // Breadcrumb navigation
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('The Showroom')).toBeInTheDocument();

    // 1. Hero
    expect(
      screen.getByRole('heading', { level: 1, name: /Curators of Precision Engineering & Automotive Mastery/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('About ZTR Motors')).toBeInTheDocument();

    // 2. Showroom Philosophy
    expect(screen.getByText('The Showroom Philosophy')).toBeInTheDocument();

    // 3. Our Customer-Centric Approach (4 cards)
    expect(screen.getByText('Our Customer-Centric Approach')).toBeInTheDocument();
    expect(screen.getByText('Curated Portfolio Discovery')).toBeInTheDocument();
    expect(screen.getByText('Marque Heritage Exploration')).toBeInTheDocument();
    expect(screen.getByText('Private Viewing Arrangements')).toBeInTheDocument();
    expect(screen.getByText('Discreet & Confidential Communication')).toBeInTheDocument();

    // 4. Principles (4 items)
    expect(screen.getByText('Our Core Principles')).toBeInTheDocument();
    expect(screen.getByText('Transparency & Integrity')).toBeInTheDocument();
    expect(screen.getByText('Discretion & Privacy')).toBeInTheDocument();
    expect(screen.getByText('Engineering Appreciation')).toBeInTheDocument();
    expect(screen.getByText('Measured & Truthful Expectations')).toBeInTheDocument();

    // 5. Acquisition Journey (4 steps)
    expect(screen.getByText('The Acquisition Journey')).toBeInTheDocument();
    expect(screen.getAllByText('Explore Collection').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Submit Request')).toBeInTheDocument();
    expect(screen.getByText('Concierge Review')).toBeInTheDocument();
    expect(screen.getByText('Private Viewing')).toBeInTheDocument();

    // 6. Strategic Calls to Action
    expect(screen.getByText('Experience Automotive Distinction')).toBeInTheDocument();
    expect(screen.getByText('Discover Marques')).toBeInTheDocument();
    expect(screen.getByText('Client Services')).toBeInTheDocument();
    expect(screen.getByText('Contact Showroom')).toBeInTheDocument();

    // Check CTA links point to valid localized routes
    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href') || '');
    expect(hrefs.some((h) => h.includes('/inventory'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/brands'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/services'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/contact'))).toBe(true);
  });

  it('renders correctly in Arabic with proper typography and localized headings', async () => {
    const pageEl = await AboutPage({ params: { locale: 'ar' } });
    renderWithIntl(pageEl, 'ar');

    expect(screen.getByTestId('about-page')).toBeInTheDocument();
    expect(screen.getByText('الرئيسية')).toBeInTheDocument();
    expect(screen.getByText('عن الصالة')).toBeInTheDocument();
    expect(screen.getByText('عن زد تي آر موتورز')).toBeInTheDocument();
    expect(screen.getByText('رواد الهندسة الدقيقة والتميز في عالم السيارات')).toBeInTheDocument();
    expect(screen.getByText('فلسفة صالة العرض')).toBeInTheDocument();
    expect(screen.getByText('نهجنا في خدمة العملاء')).toBeInTheDocument();
    expect(screen.getByText('مبادئنا الأساسية')).toBeInTheDocument();
    expect(screen.getByText('رحلة العميل')).toBeInTheDocument();
    expect(screen.getByText('اختبر التميز الهندسي في عالم السيارات')).toBeInTheDocument();
    expect(screen.getAllByText('استكشف المجموعة').length).toBeGreaterThanOrEqual(1);
  });

  it('does not contain fabricated claims, numbers, fake certifications, or placeholder text', async () => {
    const pageEl = await AboutPage({ params: { locale: 'en' } });
    const { container } = renderWithIntl(pageEl, 'en');
    const textContent = container.textContent || '';

    // Verify absence of fabricated numbers or superlatives
    expect(textContent).not.toContain('number one in the world');
    expect(textContent).not.toContain('unmatched global network');
    expect(textContent).not.toContain('555-');
    expect(textContent).not.toContain('example.com');
    expect(textContent).not.toContain('ISO-');
    expect(textContent).not.toContain('100% satisfaction guaranteed');
  });

  it('generates localized metadata without development fixtures', async () => {
    const metadataEn = await generateAboutMetadata({ params: { locale: 'en' } });
    expect(metadataEn.title).toContain('Curators of Precision Engineering & Automotive Mastery');
    expect(metadataEn.title).toContain('ZTR Motors');
    expect(metadataEn.description).toBeDefined();
    expect(metadataEn.title).not.toContain('[DEV-TEST]');

    const metadataAr = await generateAboutMetadata({ params: { locale: 'ar' } });
    expect(metadataAr.title).toContain('رواد الهندسة الدقيقة والتميز في عالم السيارات');
    expect(metadataAr.title).toContain('زد تي آر موتورز');
    expect(metadataAr.title).not.toContain('[DEV-TEST]');
  });
});
