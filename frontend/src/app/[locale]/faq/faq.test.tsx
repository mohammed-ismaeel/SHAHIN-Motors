import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import FaqPage, { generateMetadata as generateFaqMetadata } from './page';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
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

describe('FaqAccordion Component', () => {
  const sampleItems = [
    {
      id: 'q1',
      question: 'How can I browse available vehicles?',
      answer: 'You can browse our entire live public inventory through the Collection page.',
    },
    {
      id: 'q2',
      question: 'Does sending a request confirm a booking?',
      answer: 'No. Submitting an appointment request submits a calendar preference only.',
    },
  ];

  it('renders all questions and displays the initial open item with correct ARIA attributes', () => {
    renderWithIntl(<FaqAccordion items={sampleItems} locale="en" />);

    expect(screen.getByTestId('faq-accordion')).toBeInTheDocument();
    expect(screen.getByText('How can I browse available vehicles?')).toBeInTheDocument();
    expect(screen.getByText('Does sending a request confirm a booking?')).toBeInTheDocument();

    // First item is open by default
    const firstBtn = screen.getByRole('button', { name: /How can I browse available vehicles\?/ });
    expect(firstBtn).toHaveAttribute('aria-expanded', 'true');
    expect(firstBtn).toHaveAttribute('aria-controls', 'faq-panel-q1');
    expect(screen.getByTestId('faq-answer-q1')).toBeInTheDocument();

    // Second item is collapsed by default
    const secondBtn = screen.getByRole('button', { name: /Does sending a request confirm a booking\?/ });
    expect(secondBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('faq-answer-q2')).not.toBeInTheDocument();
  });

  it('toggles accordion items open and closed on click', () => {
    renderWithIntl(<FaqAccordion items={sampleItems} locale="en" />);

    const secondBtn = screen.getByRole('button', { name: /Does sending a request confirm a booking\?/ });
    fireEvent.click(secondBtn);

    expect(secondBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('faq-answer-q2')).toBeInTheDocument();
    expect(
      screen.getByText(/Submitting an appointment request submits a calendar preference only/),
    ).toBeInTheDocument();

    // Click again to collapse
    fireEvent.click(secondBtn);
    expect(secondBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('faq-answer-q2')).not.toBeInTheDocument();
  });
});

describe('FaqPage Route Integration Tests', () => {
  it('renders page hero, all 10 approved FAQ questions, and consultation CTA card', async () => {
    const pageEl = await FaqPage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    expect(screen.getByTestId('faq-page')).toBeInTheDocument();

    // Verify breadcrumbs
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('FAQ')).toBeInTheDocument();

    // Verify hero
    expect(screen.getByText('Frequently Asked Questions')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Answers & Showroom Policies' }),
    ).toBeInTheDocument();

    // Verify all 10 questions are rendered
    expect(screen.getByText('How can I browse available vehicles?')).toBeInTheDocument();
    expect(screen.getByText('How do I explore a particular brand or manufacturer?')).toBeInTheDocument();
    expect(screen.getByText('Can I inquire about a specific vehicle in the showroom?')).toBeInTheDocument();
    expect(screen.getByText('Does sending a showroom consultation or test-drive request confirm my booking?')).toBeInTheDocument();
    expect(screen.getByText('What happens after I send a consultation or appointment request?')).toBeInTheDocument();
    expect(screen.getByText('What does “Price on Request” mean?')).toBeInTheDocument();
    expect(screen.getByText('Can I request multiple vehicles or a specific bespoke configuration?')).toBeInTheDocument();
    expect(screen.getByText('Does a Special Vehicle Orders inquiry guarantee supply or delivery?')).toBeInTheDocument();
    expect(screen.getByText('What should I include in a preliminary special-order inquiry?')).toBeInTheDocument();
    expect(screen.getByText('How can I contact SHAHIN Motors if I need more information?')).toBeInTheDocument();

    // Verify bottom CTA card
    expect(screen.getByTestId('faq-cta-card')).toBeInTheDocument();
    expect(screen.getByText('Still Have Questions?')).toBeInTheDocument();
    const ctaLink = screen.getByRole('link', { name: /Request a Consultation/i });
    expect(ctaLink).toHaveAttribute('href', expect.stringContaining('#inquiries'));
  });

  it('renders in Arabic locale properly with all 10 questions translated', async () => {
    const pageEl = await FaqPage({ params: { locale: 'ar' } });
    renderWithIntl(pageEl, 'ar');

    expect(screen.getByText('الرئيسية')).toBeInTheDocument();
    expect(screen.getAllByText('الأسئلة الشائعة').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('الإجابات وسياسات صالة العرض')).toBeInTheDocument();

    expect(screen.getByText('كيف يمكنني استعراض المركبات المتاحة؟')).toBeInTheDocument();
    expect(screen.getByText('هل يؤدي إرسال طلب استشارة أو تجربة قيادة إلى تأكيد الموعد فوراً؟')).toBeInTheDocument();
    expect(screen.getByText('ماذا يعني \'السعر عند الطلب\'؟')).toBeInTheDocument();
    expect(screen.getByText('هل يضمن الاستفسار عن الطلبات الخاصة توفير المركبات أو تسليمها؟')).toBeInTheDocument();
  });

  it('verifies truthful disclaimers are present in FAQ answers', async () => {
    const pageEl = await FaqPage({ params: { locale: 'en' } });
    renderWithIntl(pageEl, 'en');

    // Click on Question 4 (booking confirmation disclaimer)
    const q4Btn = screen.getByRole('button', {
      name: /Does sending a showroom consultation or test-drive request confirm my booking\?/,
    });
    fireEvent.click(q4Btn);

    expect(
      screen.getByText(
        /It does not reserve a calendar slot or guarantee vehicle availability until our concierge team reviews the request and contacts you directly to confirm/i,
      ),
    ).toBeInTheDocument();

    // Click on Question 8 (special orders guarantee disclaimer)
    const q8Btn = screen.getByRole('button', {
      name: /Does a Special Vehicle Orders inquiry guarantee supply or delivery\?/,
    });
    fireEvent.click(q8Btn);

    expect(
      screen.getByText(
        /It does not constitute an accepted order, purchase contract, confirmed sourcing, or guaranteed delivery date/i,
      ),
    ).toBeInTheDocument();
  });

  it('does not contain fabricated contact information or unverified claims', async () => {
    const pageEl = await FaqPage({ params: { locale: 'en' } });
    const { container } = renderWithIntl(pageEl, 'en');
    const text = container.textContent?.toLowerCase() || '';

    // No invented physical addresses or fake phone numbers
    expect(text).not.toContain('123 fake street');
    expect(text).not.toContain('+1 (800)');
    expect(text).not.toContain('cryptocurrency');
    expect(text).not.toContain('armored');
  });

  it('generates localized metadata for FAQ page without dev fixtures', async () => {
    const metadata = await generateFaqMetadata({ params: { locale: 'en' } });
    expect(metadata.title).toContain('Answers & Showroom Policies');
    expect(metadata.description).toBeDefined();
    expect(metadata.title).not.toContain('[DEV-TEST]');
  });
});
