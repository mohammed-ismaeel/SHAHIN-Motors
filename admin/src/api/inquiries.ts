import { apiClient } from '../lib/api';
import {
  Inquiry,
  InquiryListResponse,
  AdminInquiryQueryParams,
  UpdateInquiryStatusInput,
  UpdateInquiryNotesInput,
  ApiResponse,
} from '../types';

export const inquiriesApi = {
  /**
   * Retrieves paginated customer inquiries with searching, filtering, and sorting.
   */
  async getInquiries(params?: AdminInquiryQueryParams, signal?: AbortSignal): Promise<InquiryListResponse> {
    const activeSignal = (params as any)?.signal || signal;
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search && params.search.trim()) query.append('search', params.search.trim());
    if (params?.status) query.append('status', params.status);
    if (params?.vehicleId) query.append('vehicleId', params.vehicleId);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.sortOrder) query.append('sortOrder', params.sortOrder);

    const queryString = query.toString();
    const url = `/admin/inquiries${queryString ? `?${queryString}` : ''}`;
    const res = await apiClient.get<ApiResponse<InquiryListResponse>>(url, { signal: activeSignal });
    return res.data.data;
  },

  /**
   * Retrieves single inquiry details with vehicle and brand context.
   */
  async getInquiry(id: string, signal?: AbortSignal): Promise<Inquiry> {
    const res = await apiClient.get<ApiResponse<Inquiry>>(`/admin/inquiries/${id}`, { signal });
    return res.data.data;
  },

  /**
   * Updates inquiry status and optional internal follow-up notes.
   */
  async updateStatus(id: string, data: UpdateInquiryStatusInput): Promise<Inquiry> {
    const res = await apiClient.patch<ApiResponse<Inquiry>>(`/admin/inquiries/${id}/status`, data);
    return res.data.data;
  },

  /**
   * Updates only internal notes of an inquiry.
   */
  async updateNotes(id: string, data: UpdateInquiryNotesInput): Promise<Inquiry> {
    const res = await apiClient.patch<ApiResponse<Inquiry>>(`/admin/inquiries/${id}/notes`, data);
    return res.data.data;
  },
};
