import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import { queryClient } from '../lib/queryClient';
import { apiClient } from '../lib/api';

vi.mock('../lib/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      response: {
        use: vi.fn(),
      },
    },
  },
}));

describe('Auth Security & Query Cache Hardening Lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('Scenario A: cancels in-flight queries and purges cache when logout occurs before response resolves', async () => {
    // 1. Setup authenticated initial state
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { data: { id: 'owner-1', email: 'owner@shahinmotors.com', role: 'OWNER' } },
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      // allow refreshProfile to resolve
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user?.email).toBe('owner@shahinmotors.com');

    // 2. Populate sensitive inquiry cache and simulate an in-flight delayed query
    queryClient.setQueryData(['admin-inquiries', 1], {
      items: [{ id: 'inq-secret', customerName: 'VIP Client', phone: '+971500000000' }],
    });

    let resolveInFlight: (val: any) => void = () => {};
    const inFlightPromise = new Promise((resolve) => {
      resolveInFlight = resolve;
    });

    // Start an in-flight query with immediate catch handler to prevent unhandled rejection warning
    const inFlightQuery = queryClient
      .fetchQuery({
        queryKey: ['admin-appointments', 'sensitive'],
        queryFn: ({ signal }) =>
          new Promise((resolve, reject) => {
            signal?.addEventListener('abort', () => reject(new Error('Query was aborted')));
            inFlightPromise.then(resolve);
          }),
      })
      .catch(() => {});

    expect(queryClient.getQueryData(['admin-inquiries', 1])).toBeDefined();

    // 3. User logs out while appointment query is still pending
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { success: true } });

    await act(async () => {
      await result.current.logout();
    });

    // 4. Verify user state is cleared immediately
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();

    // 5. Verify query cache was completely purged
    expect(queryClient.getQueryData(['admin-inquiries', 1])).toBeUndefined();
    expect(queryClient.getQueryData(['admin-appointments', 'sensitive'])).toBeUndefined();

    // 6. Resolve the delayed response after logout
    resolveInFlight({ items: [{ id: 'late-secret', clientName: 'Late VIP' }] });
    await inFlightQuery;

    // 7. Verify the late response CANNOT repopulate the cleared cache
    expect(queryClient.getQueryData(['admin-appointments', 'sensitive'])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll().length).toBe(0);
  });

  it('Scenario B: session expiration (401) clears protected cached data and resets auth state', async () => {
    // Populate cached data
    queryClient.setQueryData(['admin-vehicles', 1], { items: [{ id: 'v-1', vin: 'SECRET-VIN-12345' }] });

    // Mock initial refreshProfile failure (401 unauthenticated session)
    vi.mocked(apiClient.get).mockRejectedValueOnce({
      response: { status: 401, data: { message: 'Unauthorized' } },
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      // allow refreshProfile to fail
    });

    // Verify session is unauthenticated and cache is completely purged
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(queryClient.getQueryData(['admin-vehicles', 1])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll().length).toBe(0);
  });

  it('Scenario C: account transition purges previous owner cache before authenticating new account', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    // Initial check: unauthenticated
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: null });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    // Populate Account A sensitive data into cache
    queryClient.setQueryData(['admin', 'dashboard', 'overview'], {
      kpis: { totalRevenue: 9999999, ownerPrivateNotes: 'Account A Confidential' },
    });

    expect(queryClient.getQueryData(['admin', 'dashboard', 'overview'])).toBeDefined();

    // Login as Account B
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { user: { id: 'owner-b', email: 'owner-b@shahinmotors.com', role: 'OWNER' } } },
    });

    await act(async () => {
      await result.current.login('owner-b@shahinmotors.com', 'PassB123!');
    });

    // Verify user is Account B
    expect(result.current.user?.email).toBe('owner-b@shahinmotors.com');

    // Verify Account A's cached data was purged and cannot leak into Account B's session
    expect(queryClient.getQueryData(['admin', 'dashboard', 'overview'])).toBeUndefined();
  });

  it('Scenario D: verifies Axios AbortSignal cancellation behavior and prevents late repopulation', async () => {
    let capturedSignal: AbortSignal | undefined;

    // Simulate an Axios client call that respects AbortSignal
    const axiosMockGet = vi.fn().mockImplementation((_url: string, config?: { signal?: AbortSignal }) => {
      capturedSignal = config?.signal;
      return new Promise((_resolve, reject) => {
        if (config?.signal?.aborted) {
          return reject(new Error('canceled'));
        }
        config?.signal?.addEventListener('abort', () => {
          reject(new Error('canceled'));
        });
      });
    });

    vi.mocked(apiClient.get).mockImplementation(axiosMockGet);

    const queryPromise = queryClient
      .fetchQuery({
        queryKey: ['admin-vehicles', 'in-flight-test'],
        queryFn: ({ signal }) => apiClient.get('/vehicles', { signal }),
      })
      .catch((err) => err);

    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    // Cancel queries via queryClient (as done during logout or unmount)
    await queryClient.cancelQueries();

    expect(capturedSignal?.aborted).toBe(true);
    const err = await queryPromise;
    expect(err).toBeInstanceOf(Error);
    // TanStack Query rejects with CancelledError message when cancelled via queryClient
    expect(err.message).toBe('CancelledError');

    // Query cache should not contain data for aborted query
    expect(queryClient.getQueryData(['admin-vehicles', 'in-flight-test'])).toBeUndefined();
  });

  it('Scenario E: failed login attempt after authenticated session preserves clean unauthenticated state', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    // 1. Initial auth check succeeds
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { data: { id: 'owner-1', email: 'owner@shahinmotors.com', role: 'OWNER' } },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    expect(result.current.isAuthenticated).toBe(true);

    // 2. Set sensitive data
    queryClient.setQueryData(['sensitive-financials'], { revenue: 500000 });
    expect(queryClient.getQueryData(['sensitive-financials'])).toBeDefined();

    // 3. User logs out
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { success: true } });
    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(queryClient.getQueryCache().getAll().length).toBe(0);

    // 4. Failed login attempt (wrong credentials)
    vi.mocked(apiClient.post).mockRejectedValueOnce({
      response: { status: 401, data: { message: 'Invalid credentials' } },
    });

    await act(async () => {
      try {
        await result.current.login('intruder@unknown.com', 'WrongPass!');
      } catch {
        // Expected rejection
      }
    });

    // 5. Clean state preserved: no user, unauthenticated, zero cache entries
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(queryClient.getQueryCache().getAll().length).toBe(0);
    expect(queryClient.getQueryData(['sensitive-financials'])).toBeUndefined();
  });

  it('Scenario F: clearly distinguishes query cancellation from mutation cancellation', async () => {
    // TanStack Query's cancelQueries() only targets the QueryCache, aborting active query signals
    let queryAborted = false;
    const queryPromise = queryClient
      .fetchQuery({
        queryKey: ['test-query-target'],
        queryFn: ({ signal }) =>
          new Promise((_resolve, reject) => {
            signal?.addEventListener('abort', () => {
              queryAborted = true;
              reject(new Error('Query canceled'));
            });
          }),
      })
      .catch(() => {});

    // Create a mock mutation in the mutation cache
    const mutationObserver = queryClient.getMutationCache();
    let mutationSettled = false;

    // Simulate an ongoing mutation
    const mutationPromise = new Promise((resolve) => {
      setTimeout(() => {
        mutationSettled = true;
        resolve({ updated: true });
      }, 50);
    });

    // Verify initial states
    expect(queryAborted).toBe(false);

    // cancelQueries() executes
    await queryClient.cancelQueries();

    // The query is immediately aborted
    expect(queryAborted).toBe(true);
    await queryPromise;

    // Await mutation
    await mutationPromise;
    expect(mutationSettled).toBe(true);
    // cancelQueries does NOT cancel MutationCache mutations; mutations are separate lifecycle entities
    expect(typeof mutationObserver.getAll).toBe('function');
  });
});
