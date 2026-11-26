import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { queryClient } from '../../lib/queryClient';
import * as AuthContextModule from '../../context/AuthContext';

// Mock I18n Context
vi.mock('../../i18n/I18nContext', () => ({
  useI18n: () => ({
    t: (k: string) => k,
    direction: 'ltr',
    locale: 'en',
  }),
}));

describe('Sidebar Prefetch Hardening & Intent Delay', () => {
  let prefetchQuerySpy: any;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    prefetchQuerySpy = vi.spyOn(queryClient, 'prefetchQuery').mockImplementation(() => Promise.resolve());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not trigger prefetch immediately on incidental hover, but triggers after 150ms hover delay', () => {
    // Authenticated user
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-1', email: 'owner@shahinmotors.com', role: 'OWNER', name: 'Owner' },
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sidebar
          isCollapsed={false}
          onToggleCollapse={vi.fn()}
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>,
    );

    const vehiclesLink = screen.getByRole('link', { name: /navVehicles/i });

    // 1. Mouse enters
    fireEvent.mouseEnter(vehiclesLink);

    // Immediately at 0ms, prefetch should NOT have fired yet (debounced)
    expect(prefetchQuerySpy).not.toHaveBeenCalled();

    // Advance 50ms (still within hover intent window)
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(prefetchQuerySpy).not.toHaveBeenCalled();

    // Advance to 150ms -> hover intent confirmed
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(prefetchQuerySpy).toHaveBeenCalled();
  });

  it('cancels prefetch if mouse leaves before 150ms delay (incidental mouse flick)', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-1', email: 'owner@shahinmotors.com', role: 'OWNER', name: 'Owner' },
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sidebar
          isCollapsed={false}
          onToggleCollapse={vi.fn()}
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>,
    );

    const vehiclesLink = screen.getByRole('link', { name: /navVehicles/i });

    // Mouse enters and leaves after 40ms
    fireEvent.mouseEnter(vehiclesLink);
    act(() => {
      vi.advanceTimersByTime(40);
    });
    fireEvent.mouseLeave(vehiclesLink);

    // Advance past 150ms
    act(() => {
      vi.advanceTimersByTime(200);
    });

    // Prefetch must NOT have fired because user flicked past
    expect(prefetchQuerySpy).not.toHaveBeenCalled();
  });

  it('triggers prefetch immediately on keyboard focus for full accessibility', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-1', email: 'owner@shahinmotors.com', role: 'OWNER', name: 'Owner' },
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sidebar
          isCollapsed={false}
          onToggleCollapse={vi.fn()}
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>,
    );

    const brandsLink = screen.getByRole('link', { name: /navBrands/i });

    // Keyboard tab focus: intentional accessibility navigation
    fireEvent.focus(brandsLink);

    // Must fire immediately without waiting for hover timer
    expect(prefetchQuerySpy).toHaveBeenCalled();
  });

  it('strictly blocks prefetch when user is unauthenticated', () => {
    // Unauthenticated user
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sidebar
          isCollapsed={false}
          onToggleCollapse={vi.fn()}
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>,
    );

    const inquiriesLink = screen.getByRole('link', { name: /navInquiries/i });

    fireEvent.focus(inquiriesLink);
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Protected API prefetch must never occur for unauthenticated sessions
    expect(prefetchQuerySpy).not.toHaveBeenCalled();
  });
});
