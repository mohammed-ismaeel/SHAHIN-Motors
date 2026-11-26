import { render, screen, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '../lib/api';

vi.mock('../lib/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const TestAuthConsumer = () => {
  const { user, isAuthenticated, isLoading, login, logout, refreshProfile } = useAuth();
  return (
    <div>
      <span data-testid="loading">{isLoading ? 'loading' : 'ready'}</span>
      <span data-testid="auth">{isAuthenticated ? 'authenticated' : 'unauthenticated'}</span>
      <span data-testid="user-email">{user?.email || 'none'}</span>
      <button data-testid="login-btn" onClick={() => login('owner@ztrmotors.com', 'ValidP@ss123!')}>
        Login
      </button>
      <button data-testid="logout-btn" onClick={() => logout()}>
        Logout
      </button>
      <button data-testid="refresh-btn" onClick={() => refreshProfile()}>
        Refresh
      </button>
    </div>
  );
};

describe('AuthContext Authentication Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with unauthenticated state when /auth/me returns 401', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Unauthorized'));

    await act(async () => {
      render(
        <AuthProvider>
          <TestAuthConsumer />
        </AuthProvider>,
      );
    });

    expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    expect(screen.getByTestId('auth')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('user-email')).toHaveTextContent('none');
  });

  it('restores authenticated user on load if /auth/me succeeds with NestJS ApiResponse wrapper', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          id: 'u-123',
          email: 'owner@ztrmotors.com',
          name: 'Showroom Owner',
          role: 'OWNER',
        },
      },
    });

    await act(async () => {
      render(
        <AuthProvider>
          <TestAuthConsumer />
        </AuthProvider>,
      );
    });

    expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    expect(screen.getByTestId('auth')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('user-email')).toHaveTextContent('owner@ztrmotors.com');
  });

  it('updates authentication state immediately upon successful login', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Unauthorized'));
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          user: {
            id: 'u-123',
            email: 'owner@ztrmotors.com',
            name: 'Showroom Owner',
            role: 'OWNER',
          },
          message: 'Authentication successful',
        },
      },
    });

    await act(async () => {
      render(
        <AuthProvider>
          <TestAuthConsumer />
        </AuthProvider>,
      );
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('unauthenticated');

    await act(async () => {
      screen.getByTestId('login-btn').click();
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('user-email')).toHaveTextContent('owner@ztrmotors.com');
  });

  it('clears authenticated state upon logout', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          id: 'u-123',
          email: 'owner@ztrmotors.com',
          name: 'Showroom Owner',
          role: 'OWNER',
        },
      },
    });
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { success: true, data: { message: 'Logged out successfully' } },
    });

    await act(async () => {
      render(
        <AuthProvider>
          <TestAuthConsumer />
        </AuthProvider>,
      );
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('authenticated');

    await act(async () => {
      screen.getByTestId('logout-btn').click();
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('user-email')).toHaveTextContent('none');
  });
});
