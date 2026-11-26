import { render, screen, fireEvent } from '@testing-library/react';
import { LoginPage } from './LoginPage';
import { I18nProvider } from '../../i18n/I18nContext';
import { AuthProvider } from '../../context/AuthContext';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

// Mock axios API
vi.mock('../../lib/api', () => ({
  apiClient: {
    get: vi.fn().mockRejectedValue(new Error('Unauthenticated')),
    post: vi.fn(),
  },
}));

describe('LoginPage Component', () => {
  it('renders login form with branding, email, and password fields', () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </I18nProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /shahin motors/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('toggles password visibility when the eye button is clicked', () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </I18nProvider>
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText(/password/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = passwordInput.parentElement?.querySelector('button');
    expect(toggleButton).toBeInTheDocument();

    if (toggleButton) {
      fireEvent.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'text');
    }
  });
});
