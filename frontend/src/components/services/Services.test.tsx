import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ServiceCard } from './ServiceCard';
import { SpecialOrdersSection } from './SpecialOrdersSection';
import { Car } from 'lucide-react';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

function renderWithIntl(ui: React.ReactElement, locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('ServiceCard Component', () => {
  const defaultProps = {
    badge: 'Inventory Discovery',
    title: 'Vehicle Discovery & Acquisition',
    description: 'Explore our live showroom catalog of prestige supercars and grand tourers.',
    notice: 'All listings reflect live showroom availability status (Available or Reserved).',
    actionText: 'Explore Live Collection',
    actionHref: '/inventory',
    icon: Car,
    locale: 'en',
  };

  it('renders badge, title, description, notice, and CTA button', () => {
    renderWithIntl(<ServiceCard {...defaultProps} />);

    expect(screen.getByText('Inventory Discovery')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Vehicle Discovery & Acquisition' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Explore our live showroom catalog of prestige supercars/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/All listings reflect live showroom availability status/),
    ).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Explore Live Collection/i });
    expect(link).toHaveAttribute('href', expect.stringContaining('/inventory'));
  });

  it('renders in Arabic locale properly with valid RTL link', () => {
    renderWithIntl(
      <ServiceCard
        {...defaultProps}
        badge="استكشاف المعروضات"
        title="استكشاف واقتناء المركبات"
        description="تصفح مجموعتنا الحية من السيارات الخارقة والفاخرة."
        notice="كافة المعروضات تعكس حالة التوفر الفعلية في الصالة."
        actionText="استكشف المجموعة الحية"
        locale="ar"
      />,
      'ar',
    );

    expect(screen.getByText('استكشاف واقتناء المركبات')).toBeInTheDocument();
    expect(screen.getByText('استكشف المجموعة الحية')).toBeInTheDocument();
  });
});

describe('SpecialOrdersSection Component', () => {
  it('renders section title, badge, narrative, parameters, and 4-step process', () => {
    renderWithIntl(<SpecialOrdersSection locale="en" />);

    expect(screen.getByTestId('special-orders-section')).toBeInTheDocument();
    expect(screen.getByText('Institutional & Fleet Procurement')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Special Vehicle Orders' }),
    ).toBeInTheDocument();

    // Verify key parameters
    expect(
      screen.getByText(/Vehicle Quantity \(Single or Fleet Allocations\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Specified Make, Model & Preferred Year Range/),
    ).toBeInTheDocument();

    // Verify 4 steps
    expect(screen.getByText('1. Expression of Interest')).toBeInTheDocument();
    expect(screen.getByText('2. Feasibility Assessment')).toBeInTheDocument();
    expect(screen.getByText('3. Direct Consultation')).toBeInTheDocument();
    expect(screen.getByText('4. Explicit Confirmation')).toBeInTheDocument();
  });

  it('displays the non-guaranteed commercial clarification disclaimer prominently', () => {
    renderWithIntl(<SpecialOrdersSection locale="en" />);

    const disclaimer = screen.getByTestId('special-orders-disclaimer');
    expect(disclaimer).toBeInTheDocument();
    expect(screen.getByText('Important Commercial Clarification')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Submitting an expression of interest does NOT constitute an accepted purchase order/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/commercial contract, binding quote, or guarantee of vehicle availability/i),
    ).toBeInTheDocument();
  });

  it('displays the privacy and confidentiality advisory', () => {
    renderWithIntl(<SpecialOrdersSection locale="en" />);

    const privacy = screen.getByTestId('special-orders-privacy');
    expect(privacy).toBeInTheDocument();
    expect(
      screen.getByText(
        /Please do not include classified materials, sensitive state or institutional secrets/i,
      ),
    ).toBeInTheDocument();
  });

  it('provides a CTA link directing to consultation without creating a fake form submission', () => {
    renderWithIntl(<SpecialOrdersSection locale="en" />);

    const ctaLink = screen.getByRole('link', { name: /Request Preliminary Consultation/i });
    expect(ctaLink).toHaveAttribute('href', expect.stringContaining('#inquiries'));

    // Verify notice about future dedicated digital portal
    expect(
      screen.getByText(
        /A dedicated, structured digital special-order submission portal is planned for a future phase/i,
      ),
    ).toBeInTheDocument();

    // Ensure no form inputs exist in the special orders section
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('renders in Arabic locale properly with accurate translations', () => {
    renderWithIntl(<SpecialOrdersSection locale="ar" />, 'ar');

    expect(screen.getByText('طلبات المركبات الخاصة والمؤسسية')).toBeInTheDocument();
    expect(screen.getByText('توضيح تجاري وقانوني هام')).toBeInTheDocument();
    expect(
      screen.getByText(/تقديم إبداء الرغبة لا يعد بأي حال من الأحوال أمر شراء مقبولاً/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /طلب استشارة مبدئية/i }),
    ).toBeInTheDocument();
  });

  it('contains no fabricated claims such as armored vehicles, crypto, or guaranteed financing', () => {
    const { container } = renderWithIntl(<SpecialOrdersSection locale="en" />);
    const text = container.textContent?.toLowerCase() || '';

    expect(text).not.toContain('armored');
    expect(text).not.toContain('cryptocurrency');
    expect(text).not.toContain('bitcoin');
    expect(text).not.toContain('letter of credit');
    expect(text).not.toContain('guaranteed delivery');
  });
});
