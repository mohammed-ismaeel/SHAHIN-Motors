import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RouteLoadingFallback } from './RouteLoadingFallback';
import { I18nProvider } from '../../i18n/I18nContext';

describe('RouteLoadingFallback Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders standard in-layout skeleton with status role and polite live region', () => {
    render(
      <I18nProvider>
        <RouteLoadingFallback />
      </I18nProvider>,
    );

    const statusEl = screen.getByRole('status');
    expect(statusEl).toBeInTheDocument();
    expect(statusEl).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Loading page content...')).toBeInTheDocument();
  });

  it('renders fullScreen loading spinner when fullScreen prop is true', () => {
    render(
      <I18nProvider>
        <RouteLoadingFallback fullScreen />
      </I18nProvider>,
    );

    const statusEl = screen.getByRole('status');
    expect(statusEl).toBeInTheDocument();
    expect(screen.getByText('Loading administration panel...')).toBeInTheDocument();
  });

  it('renders localized Arabic text and RTL direction when locale is ar', () => {
    localStorage.setItem('ztr_admin_locale', 'ar');

    render(
      <I18nProvider>
        <RouteLoadingFallback />
      </I18nProvider>,
    );

    const statusEl = screen.getByRole('status');
    expect(statusEl).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('جاري تحميل محتوى الصفحة...')).toBeInTheDocument();
  });

  it('renders exact page skeletons when specific variants are requested', () => {
    const { rerender } = render(
      <I18nProvider>
        <RouteLoadingFallback variant="overview" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('dashboard-skeleton')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <RouteLoadingFallback variant="vehicles" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('vehicle-management-skeleton')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <RouteLoadingFallback variant="brands" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('brand-management-skeleton')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <RouteLoadingFallback variant="inquiries" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('inquiry-list-skeleton')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <RouteLoadingFallback variant="appointments" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('appointment-list-skeleton')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <RouteLoadingFallback variant="settings" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('settings-skeleton')).toBeInTheDocument();
  });
});
