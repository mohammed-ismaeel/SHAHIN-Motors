import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import ServicesPage, { generateMetadata as generateServicesMetadata } from './page';
import enMessages from '../../../../messages/en.json';
import arMessages from '../../../../messages/ar.json';

// Mock next-intl/server
vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ locale, namespace }: { locale?: string; namespace?: string }) => {
    const msgs = locale === 'ar' ? arMessages : enMessages;
    return (key: string, values?: Record<string, any>) => {
      // Support nested key lookups (e.g., service1.title)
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

describe('ServicesPage Route Integration Tests', () => {
  it('renders breadcrumbs, page hero, core services grid, and special orders section', async () => {
    const pageEl = await ServicesPage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    expect(screen.getByTestId('services-page')).toBeInTheDocument();

    // Verify breadcrumbs
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Services')).toBeInTheDocument();

    // Verify hero
    expect(screen.getByText('Automotive Services')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /Tailored Services for Discerning Clients/i }),
    ).toBeInTheDocument();

    // Verify 5 core service cards are rendered
    const serviceCards = screen.getAllByTestId('service-card');
    expect(serviceCards).toHaveLength(5);

    expect(screen.getByText('Vehicle Discovery & Acquisition')).toBeInTheDocument();
    expect(screen.getByText('Marque & Manufacturer Portfolios')).toBeInTheDocument();
    expect(screen.getByText('Private Showroom Consultations')).toBeInTheDocument();
    expect(screen.getByText('VIP Test-Drive Requests')).toBeInTheDocument();
    expect(screen.getByText('Vehicle Appraisal & Trade-In Consultation')).toBeInTheDocument();

    // Verify Special Orders section is present
    expect(screen.getByTestId('special-orders-section')).toBeInTheDocument();
  });

  it('renders in Arabic locale properly with accurate translations', async () => {
    const pageEl = await ServicesPage({ params: { locale: 'ar' } });
    renderWithIntl(pageEl, 'ar');

    expect(screen.getByText('الرئيسية')).toBeInTheDocument();
    expect(screen.getByText('الخدمات')).toBeInTheDocument();
    expect(screen.getByText('خدمات السيارات الفاخرة')).toBeInTheDocument();
    expect(screen.getByText('خدمات مصممة خصيصاً لعملائنا المتميزين')).toBeInTheDocument();
    expect(screen.getByText('استكشاف واقتناء المركبات')).toBeInTheDocument();
  });

  it('generates localized metadata for Services page without dev fixtures', async () => {
    const metadata = await generateServicesMetadata({ params: { locale: 'en' } });
    expect(metadata.title).toContain('Tailored Services for Discerning Clients');
    expect(metadata.description).toBeDefined();
    expect(metadata.title).not.toContain('[DEV-TEST]');
  });
});
