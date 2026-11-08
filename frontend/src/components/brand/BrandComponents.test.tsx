import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { BrandCard } from './BrandCard';
import { BrandDirectoryView } from './BrandDirectoryView';
import { VehicleBrand } from '@/lib/api/vehicles';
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

const mockBrandPorsche: VehicleBrand = {
  id: 'b-porsche',
  name: 'Porsche',
  slug: 'porsche',
  country: 'Germany',
  logoUrl: null,
  description: 'Precision performance sports cars from Stuttgart.',
};

const mockBrandFerrari: VehicleBrand = {
  id: 'b-ferrari',
  name: 'Ferrari',
  slug: 'ferrari',
  country: 'Italy',
  logoUrl: 'https://images.unsplash.com/ferrari-emblem.png',
  description: 'Maranello passion, engineering, and racing pedigree.',
};

const mockBrandAMG: VehicleBrand = {
  id: 'b-amg',
  name: 'Mercedes-AMG',
  slug: 'mercedes-amg',
  country: 'Germany',
  logoUrl: null,
  description: 'Driving performance crafted in Affalterbach.',
};

describe('BrandCard Component', () => {
  it('renders brand name, country, and view allocations link', () => {
    renderWithIntl(<BrandCard brand={mockBrandPorsche} locale="en" />);

    expect(screen.getByRole('heading', { level: 3, name: 'Porsche' })).toBeInTheDocument();
    expect(screen.getByText('Germany')).toBeInTheDocument();
    expect(screen.getByText('Precision performance sports cars from Stuttgart.')).toBeInTheDocument();
    expect(screen.getByText('View Allocations')).toBeInTheDocument();

    const link = screen.getByTestId('brand-card');
    expect(link).toHaveAttribute('href', expect.stringContaining('/brands/porsche'));
  });

  it('renders initials badge when logoUrl is null', () => {
    renderWithIntl(<BrandCard brand={mockBrandPorsche} locale="en" />);
    // Monogram initials for "Porsche" is "P"
    expect(screen.getByText('P')).toBeInTheDocument();
  });

  it('renders logo image when logoUrl is provided', () => {
    renderWithIntl(<BrandCard brand={mockBrandFerrari} locale="en" />);
    const logoImg = screen.getByAltText('Ferrari Emblem');
    expect(logoImg).toBeInTheDocument();
  });

  it('renders in Arabic locale properly with translated CTA', () => {
    renderWithIntl(<BrandCard brand={mockBrandPorsche} locale="ar" />, 'ar');
    expect(screen.getByRole('heading', { level: 3, name: 'Porsche' })).toBeInTheDocument();
    expect(screen.getByText('عرض المعروضات')).toBeInTheDocument();
  });

  it('does not expose internal database IDs in the visible text', () => {
    const { container } = renderWithIntl(<BrandCard brand={mockBrandPorsche} locale="en" />);
    expect(container.textContent).not.toContain('b-porsche');
  });
});

describe('BrandDirectoryView Component', () => {
  const sampleBrands = [mockBrandPorsche, mockBrandFerrari, mockBrandAMG];

  it('renders brand directory header and grid of brand cards', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={sampleBrands} initialError={null} locale="en" />,
    );

    expect(screen.getByText('Prestigious Marques & Manufacturers')).toBeInTheDocument();
    expect(screen.getByTestId('brand-grid')).toBeInTheDocument();
    expect(screen.getAllByTestId('brand-card')).toHaveLength(3);
    expect(screen.getByText('Porsche')).toBeInTheDocument();
    expect(screen.getByText('Ferrari')).toBeInTheDocument();
    expect(screen.getByText('Mercedes-AMG')).toBeInTheDocument();
  });

  it('filters brands by name in real time', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={sampleBrands} initialError={null} locale="en" />,
    );

    const searchInput = screen.getByTestId('brand-search-input');
    fireEvent.change(searchInput, { target: { value: 'ferrari' } });

    expect(screen.getAllByTestId('brand-card')).toHaveLength(1);
    expect(screen.getByText('Ferrari')).toBeInTheDocument();
    expect(screen.queryByText('Porsche')).not.toBeInTheDocument();
  });

  it('filters brands by country in real time', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={sampleBrands} initialError={null} locale="en" />,
    );

    const searchInput = screen.getByTestId('brand-search-input');
    fireEvent.change(searchInput, { target: { value: 'italy' } });

    expect(screen.getAllByTestId('brand-card')).toHaveLength(1);
    expect(screen.getByText('Ferrari')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'germany' } });
    expect(screen.getAllByTestId('brand-card')).toHaveLength(2);
    expect(screen.getByText('Porsche')).toBeInTheDocument();
    expect(screen.getByText('Mercedes-AMG')).toBeInTheDocument();
  });

  it('renders empty search state when no marques match filter and allows clearing', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={sampleBrands} initialError={null} locale="en" />,
    );

    const searchInput = screen.getByTestId('brand-search-input');
    fireEvent.change(searchInput, { target: { value: 'Bugatti' } });

    expect(screen.getByTestId('brand-directory-empty-search')).toBeInTheDocument();
    expect(screen.getByText('No Marques Found')).toBeInTheDocument();

    const clearBtns = screen.getAllByRole('button', { name: 'Clear Search' });
    expect(clearBtns.length).toBeGreaterThan(0);
    fireEvent.click(clearBtns[0]);

    expect(screen.getAllByTestId('brand-card')).toHaveLength(3);
  });

  it('renders error state when initialError is present', () => {
    renderWithIntl(
      <BrandDirectoryView
        initialBrands={[]}
        initialError="Connection to catalog service timed out"
        locale="en"
      />,
    );

    expect(screen.getByTestId('brand-directory-error')).toBeInTheDocument();
    expect(screen.getByText('Unable to Load Marque Directory')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('renders empty directory state when initialBrands is empty and no error occurred', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={[]} initialError={null} locale="en" />,
    );

    expect(screen.getByTestId('brand-directory-empty')).toBeInTheDocument();
    expect(screen.getByText('No Marques Found')).toBeInTheDocument();
  });

  it('renders in Arabic locale properly', () => {
    renderWithIntl(
      <BrandDirectoryView initialBrands={sampleBrands} initialError={null} locale="ar" />,
      'ar',
    );

    expect(screen.getByText('نخبة الصناع والعلامات الفاخرة')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('تصفية الصناع بالاسم أو بلد المنشأ...')).toBeInTheDocument();
  });
});
