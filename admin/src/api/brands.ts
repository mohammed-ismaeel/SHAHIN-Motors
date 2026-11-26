import { apiClient } from '../lib/api';
import {
  Brand,
  BrandListResponse,
  AdminBrandQueryParams,
  CreateBrandInput,
  UpdateBrandInput,
  ApiResponse,
} from '../types';

export const brandsApi = {
  /**
   * Retrieves paginated brands with search and filtering.
   */
  async getBrands(params?: AdminBrandQueryParams, signal?: AbortSignal): Promise<BrandListResponse> {
    const activeSignal = (params as any)?.signal || signal;
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search) query.append('search', params.search);
    if (params?.isPublished !== undefined) query.append('isPublished', String(params.isPublished));
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.sortOrder) query.append('sortOrder', params.sortOrder);

    const queryString = query.toString();
    const url = `/admin/brands${queryString ? `?${queryString}` : ''}`;
    const res = await apiClient.get<ApiResponse<BrandListResponse>>(url, { signal: activeSignal });
    return res.data.data;
  },

  /**
   * Retrieves all brands without pagination (e.g. for vehicle forms).
   */
  async getAllBrands(signal?: AbortSignal): Promise<Brand[]> {
    const res = await apiClient.get<ApiResponse<Brand[] | { items: Brand[] }>>(
      '/admin/brands?all=true',
      { signal },
    );
    const data = res.data.data;
    if (Array.isArray(data)) return data;
    if (data && 'items' in data) return data.items;
    return [];
  },

  /**
   * Retrieves single brand details with vehicle counts.
   */
  async getBrand(id: string, signal?: AbortSignal): Promise<Brand> {
    const res = await apiClient.get<ApiResponse<Brand>>(`/admin/brands/${id}`, { signal });
    return res.data.data;
  },

  /**
   * Creates a new brand.
   */
  async createBrand(data: CreateBrandInput): Promise<Brand> {
    const res = await apiClient.post<ApiResponse<Brand>>('/admin/brands', data);
    return res.data.data;
  },

  /**
   * Updates an existing brand.
   */
  async updateBrand(id: string, data: UpdateBrandInput): Promise<Brand> {
    const res = await apiClient.patch<ApiResponse<Brand>>(`/admin/brands/${id}`, data);
    return res.data.data;
  },

  /**
   * Safely deletes a brand if it has 0 associated vehicles.
   */
  async deleteBrand(id: string): Promise<void> {
    await apiClient.delete(`/admin/brands/${id}`);
  },

  /**
   * Toggles brand publication state in the public showroom catalog.
   */
  async publishBrand(id: string, isPublished: boolean): Promise<Brand> {
    const res = await apiClient.patch<ApiResponse<Brand>>(`/admin/brands/${id}/publish`, {
      isPublished,
    });
    return res.data.data;
  },

  /**
   * Uploads or replaces the official manufacturer logo.
   */
  async uploadBrandLogo(id: string, file: File): Promise<Brand> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await apiClient.post<ApiResponse<Brand>>(`/admin/brands/${id}/logo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },
};
