import { QueryClient } from '@tanstack/react-query';

/**
 * Production-tuned TanStack QueryClient for SHAHIN Motors Admin Dashboard.
 *
 * Policies:
 * - Exponential backoff retry with immediate rejection on 401/403 auth failures
 * - Reconnection refetch enabled, window focus disabled to prevent jarring table refreshes
 * - Baseline staleTime: 2 minutes; gcTime: 15 minutes (inactive cache preserved for fast back-navigation)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Never retry unauthorized or forbidden requests
        const status = error?.response?.status;
        if (status === 401 || status === 403 || status === 404) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: true,
      staleTime: 1000 * 60 * 2, // 2 minutes baseline
      gcTime: 1000 * 60 * 15, // 15 minutes cache retention
    },
    mutations: {
      retry: 0,
    },
  },
});

/**
 * Specific caching policies for distinct administrative data types.
 */
export const QUERY_POLICIES = {
  // Dashboard Overview: 60s staleTime; polls every 60s while tab is active; strictly pauses in background
  overview: {
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: false,
  },
  // Catalog lists (Vehicles, Brands): 3 minutes staleTime; serves instantly without refetching while fresh (< 3m), refreshes on return when stale
  catalogList: {
    staleTime: 3 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnMount: true,
  },
  // Operational lists (Inquiries, Appointments): 60s staleTime; refetches on mount when stale
  operationalList: {
    staleTime: 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnMount: true,
  },
  // Static dropdown options (e.g. Brands list for vehicle filters): 5 minutes staleTime
  dropdownList: {
    staleTime: 5 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
    refetchOnMount: true,
  },
  // Entity details by ID: 5 minutes staleTime
  entityDetail: {
    staleTime: 5 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
    refetchOnMount: true,
  },
  // Settings: 15 minutes staleTime
  settings: {
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: true,
  },
};
