import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider, useI18n } from './I18nContext';
import { describe, it, expect, beforeEach } from 'vitest';

const TestComponent = () => {
  const { t, locale, direction, toggleLocale, setLocale } = useI18n();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="dir">{direction}</span>
      <span data-testid="brand">{t('brandName')}</span>
      <span data-testid="param">{t('showingResults', { from: 1, to: 10, total: 25 })}</span>
      <button data-testid="toggle-btn" onClick={toggleLocale}>
        Toggle
      </button>
      <button data-testid="set-ar-btn" onClick={() => setLocale('ar')}>
        Set Arabic
      </button>
    </div>
  );
};

describe('I18nContext & Translation Engine', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders with default english locale and ltr direction', () => {
    render(
      <I18nProvider>
        <TestComponent />
      </I18nProvider>,
    );

    expect(screen.getByTestId('locale')).toHaveTextContent('en');
    expect(screen.getByTestId('dir')).toHaveTextContent('ltr');
    expect(screen.getByTestId('brand')).toHaveTextContent('SHAHIN Motors');
  });

  it('interpolates dynamic parameters into translation templates', () => {
    render(
      <I18nProvider>
        <TestComponent />
      </I18nProvider>,
    );

    expect(screen.getByTestId('param')).toHaveTextContent('Showing 1 to 10 of 25 vehicles');
  });

  it('switches to arabic locale and rtl direction upon toggle', () => {
    render(
      <I18nProvider>
        <TestComponent />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByTestId('toggle-btn'));

    expect(screen.getByTestId('locale')).toHaveTextContent('ar');
    expect(screen.getByTestId('dir')).toHaveTextContent('rtl');
    expect(document.documentElement.dir).toBe('rtl');
  });
});
