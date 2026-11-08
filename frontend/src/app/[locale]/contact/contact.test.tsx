import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import ContactPage, { generateMetadata as generateContactMetadata } from './page';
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

describe('ContactPage Route Integration Tests', () => {
  it('renders breadcrumbs, hero, 4 contact pathways, channel transparency card, and operational notice in English', async () => {
    const pageEl = await ContactPage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    expect(screen.getByTestId('contact-page')).toBeInTheDocument();

    // Breadcrumbs
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Inquiries')).toBeInTheDocument();

    // Hero
    expect(screen.getByRole('heading', { level: 1, name: /Connect with ZTR Motors/i })).toBeInTheDocument();
    expect(screen.getByText('Client Inquiries')).toBeInTheDocument();

    // Pathways section
    expect(screen.getByTestId('contact-pathways-grid')).toBeInTheDocument();

    // Pathway 1: Showroom Appointment -> /#inquiries
    expect(screen.getByText('Private Consultation & Viewing Request')).toBeInTheDocument();
    expect(screen.getByText('Request Showroom Appointment')).toBeInTheDocument();

    // Pathway 2: Vehicle Inquiries -> /inventory
    expect(screen.getByText('Specific Vehicle Inquiries')).toBeInTheDocument();
    expect(screen.getByText('Browse Live Inventory')).toBeInTheDocument();

    // Pathway 3: Marque Sourcing -> /brands
    expect(screen.getByText('Marque & Manufacturer Sourcing')).toBeInTheDocument();
    expect(screen.getByText('Explore Marque Directory')).toBeInTheDocument();

    // Pathway 4: Frequently Asked Questions -> /faq
    expect(screen.getByText('Frequently Asked Questions')).toBeInTheDocument();
    expect(screen.getByText('View Showroom FAQ')).toBeInTheDocument();

    // Verify links point to real, verified destinations
    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href') || '');
    expect(hrefs.some((h) => h.includes('#inquiries'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/inventory'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/brands'))).toBe(true);
    expect(hrefs.some((h) => h.includes('/faq'))).toBe(true);

    // Channel Transparency Notice Card
    expect(screen.getByTestId('channel-transparency-card')).toBeInTheDocument();
    expect(screen.getByText('Showroom Access & Direct Channels Notice')).toBeInTheDocument();

    // Operational Notice Banner
    expect(screen.getByTestId('operational-notice')).toBeInTheDocument();
    expect(screen.getByText('Important Operational Notice')).toBeInTheDocument();
  });

  it('renders correctly in Arabic with proper typography and localized headings', async () => {
    const pageEl = await ContactPage({ params: { locale: 'ar' } });
    renderWithIntl(pageEl, 'ar');

    expect(screen.getByTestId('contact-page')).toBeInTheDocument();
    expect(screen.getByText('الرئيسية')).toBeInTheDocument();
    expect(screen.getByText('الاستفسارات')).toBeInTheDocument();
    expect(screen.getByText('استفسارات العملاء')).toBeInTheDocument();
    expect(screen.getByText('تواصل مع زد تي آر موتورز')).toBeInTheDocument();
    expect(screen.getByText('مسارات التواصل المتاحة')).toBeInTheDocument();

    // 4 pathway titles in Arabic
    expect(screen.getByText('طلب استشارة ومعاينة في الصالة')).toBeInTheDocument();
    expect(screen.getByText('استفسار عن سيارة محددة')).toBeInTheDocument();
    expect(screen.getByText('تصفح الصناع وتوريد المعروضات')).toBeInTheDocument();
    expect(screen.getByText('الأسئلة الشائعة وسياسات الصالة')).toBeInTheDocument();

    // Channel transparency & operational notice in Arabic
    expect(screen.getByText('تنويه حول زيارة الصالة وقنوات الاتصال المباشرة')).toBeInTheDocument();
    expect(screen.getByText('تنبيه تشغيلي وتنظيمي هام')).toBeInTheDocument();
  });

  it('does not display fabricated phone numbers, email addresses, or unverified social media handles', async () => {
    const pageEl = await ContactPage({ params: { locale: 'en' } });
    const { container } = renderWithIntl(pageEl, 'en');
    const textContent = container.textContent || '';

    // Verify absence of fake contact channels
    expect(textContent).not.toContain('555-');
    expect(textContent).not.toContain('info@ztrmotors.com');
    expect(textContent).not.toContain('example.com');
    expect(textContent).not.toContain('+1 (800)');
    expect(textContent).not.toContain('@ztrmotors');

    // Check for absence of tel: or mailto: links
    const allLinks = container.querySelectorAll('a');
    allLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      expect(href.startsWith('tel:')).toBe(false);
      expect(href.startsWith('mailto:')).toBe(false);
      expect(href.includes('whatsapp.com')).toBe(false);
    });
  });

  it('generates localized metadata without development fixtures', async () => {
    const metadataEn = await generateContactMetadata({ params: { locale: 'en' } });
    expect(metadataEn.title).toContain('Connect with ZTR Motors');
    expect(metadataEn.title).toContain('ZTR Motors');
    expect(metadataEn.description).toBeDefined();
    expect(metadataEn.title).not.toContain('[DEV-TEST]');

    const metadataAr = await generateContactMetadata({ params: { locale: 'ar' } });
    expect(metadataAr.title).toContain('تواصل مع زد تي آر موتورز');
    expect(metadataAr.title).toContain('زد تي آر موتورز');
    expect(metadataAr.title).not.toContain('[DEV-TEST]');
  });
});
