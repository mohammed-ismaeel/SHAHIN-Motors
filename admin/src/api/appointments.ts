import { apiClient } from '../lib/api';
import {
  Appointment,
  AppointmentListResponse,
  AdminAppointmentQueryParams,
  UpdateAppointmentStatusInput,
  UpdateAppointmentNotesInput,
  ApiResponse,
} from '../types';

export const appointmentsApi = {
  /**
   * Retrieves paginated showroom appointments with searching, filtering, and sorting.
   */
  async getAppointments(params?: AdminAppointmentQueryParams, signal?: AbortSignal): Promise<AppointmentListResponse> {
    const activeSignal = (params as any)?.signal || signal;
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search && params.search.trim()) query.append('search', params.search.trim());
    if (params?.status) query.append('status', params.status);
    if (params?.type) query.append('type', params.type);
    if (params?.vehicleId) query.append('vehicleId', params.vehicleId);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.sortOrder) query.append('sortOrder', params.sortOrder);

    const queryString = query.toString();
    const url = `/admin/appointments${queryString ? `?${queryString}` : ''}`;
    const res = await apiClient.get<ApiResponse<AppointmentListResponse>>(url, { signal: activeSignal });
    return res.data.data;
  },

  /**
   * Retrieves single appointment details with associated vehicle and brand context.
   */
  async getAppointment(id: string, signal?: AbortSignal): Promise<Appointment> {
    const res = await apiClient.get<ApiResponse<Appointment>>(`/admin/appointments/${id}`, { signal });
    return res.data.data;
  },

  /**
   * Updates appointment status and optional internal staff follow-up notes.
   */
  async updateStatus(id: string, data: UpdateAppointmentStatusInput): Promise<Appointment> {
    const res = await apiClient.patch<ApiResponse<Appointment>>(
      `/admin/appointments/${id}/status`,
      data,
    );
    return res.data.data;
  },

  /**
   * Updates only internal staff follow-up notes for an appointment.
   */
  async updateNotes(id: string, data: UpdateAppointmentNotesInput): Promise<Appointment> {
    const res = await apiClient.patch<ApiResponse<Appointment>>(
      `/admin/appointments/${id}/notes`,
      data,
    );
    return res.data.data;
  },
};
