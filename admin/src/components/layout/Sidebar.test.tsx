import { render, screen } from '@testing-library/react';
import { Sidebar } from './Sidebar';
import { I18nProvider } from '../../i18n/I18nContext';
import { AuthProvider } from '../../context/AuthContext';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../lib/api', () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({
      data: { id: 'u-1', email: 'owner@ztrmotors.com', name: 'Showroom Owner', role: 'OWNER' },
    }),
    post: vi.fn(),
  },
}));

describe('Sidebar Component', () => {
  it('renders all 6 navigation links', () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <AuthProvider>
            <Sidebar
              isCollapsed={false}
              onToggleCollapse={vi.fn()}
              isMobileOpen={false}
              onCloseMobile={vi.fn()}
            />
          </AuthProvider>
        </I18nProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /overview/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /vehicles/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /brands/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /inquiries/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /appointments/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument();
  });
});
