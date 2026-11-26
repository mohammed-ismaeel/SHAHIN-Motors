import { apiClient } from '../lib/api';
import { ApiResponse, DashboardOverviewResponse } from '../types';

/**
 * Fetches aggregated showroom executive metrics, appointments, inquiries,
 * and inventory distribution for the owner overview dashboard.
 */
export const getDashboardOverview = async (signal?: AbortSignal): Promise<DashboardOverviewResponse> => {
  const response = await apiClient.get<ApiResponse<DashboardOverviewResponse>>(
    '/admin/dashboard/overview',
    { signal },
  );

  return response.data.data;
};
