import { apiClient } from '../lib/api';
import {
  Vehicle,
  VehicleImage,
  VehicleListResponse,
  CreateVehicleInput,
  UpdateVehicleInput,
  VehicleQueryFilters,
  Brand,
  ApiResponse,
} from '../types';

export const vehicleApi = {
  /**
   * Retrieves paginated vehicles with filtering and sorting for the admin dashboard.
   */
  async getVehicles(filters: VehicleQueryFilters = {}, signal?: AbortSignal): Promise<VehicleListResponse> {
    const activeSignal = (filters as any)?.signal || signal;
    const params = new URLSearchParams();

    if (filters.page) params.append('page', String(filters.page));
    if (filters.limit) params.append('limit', String(filters.limit));
    if (filters.search && filters.search.trim()) {
      params.append('search', filters.search.trim());
    }
    if (filters.brandId) params.append('brandId', filters.brandId);
    if (filters.brandSlug) params.append('brandSlug', filters.brandSlug);
    if (filters.status) params.append('status', filters.status);
    if (filters.isPublished !== undefined) {
      params.append('isPublished', String(filters.isPublished));
    }
    if (filters.isFeatured !== undefined) {
      params.append('isFeatured', String(filters.isFeatured));
    }
    if (filters.sortBy) params.append('sortBy', filters.sortBy);

    const res = await apiClient.get<ApiResponse<VehicleListResponse>>(
      `/admin/vehicles?${params.toString()}`,
      { signal: activeSignal },
    );
    return res.data.data;
  },

  /**
   * Retrieves single complete vehicle record (including private VIN and specs)
   */
  async getVehicle(id: string, signal?: AbortSignal): Promise<Vehicle> {
    const res = await apiClient.get<ApiResponse<Vehicle>>(`/admin/vehicles/${id}`, { signal });
    return res.data.data;
  },

  /**
   * Creates a new vehicle record in the showroom catalog.
   */
  async createVehicle(payload: CreateVehicleInput): Promise<Vehicle> {
    const res = await apiClient.post<ApiResponse<Vehicle>>('/admin/vehicles', payload);
    return res.data.data;
  },

  /**
   * Updates an existing vehicle with partial specifications.
   */
  async updateVehicle(id: string, payload: UpdateVehicleInput): Promise<Vehicle> {
    const res = await apiClient.patch<ApiResponse<Vehicle>>(
      `/admin/vehicles/${id}`,
      payload,
    );
    return res.data.data;
  },

  /**
   * Permanently deletes a vehicle (rejected with 409 if active inquiries/appointments exist).
   */
  async deleteVehicle(id: string): Promise<{ success: boolean; id: string; message: string }> {
    const res = await apiClient.delete<
      ApiResponse<{ success: boolean; id: string; message: string }>
    >(`/admin/vehicles/${id}`);
    return res.data.data;
  },

  /**
   * Toggles or sets the public visibility state of a vehicle.
   */
  async publishVehicle(
    id: string,
    isPublished: boolean,
  ): Promise<{ success: boolean; id: string; isPublished: boolean; message: string }> {
    const res = await apiClient.patch<
      ApiResponse<{ success: boolean; id: string; isPublished: boolean; message: string }>
    >(`/admin/vehicles/${id}/publish`, { isPublished });
    return res.data.data;
  },

  /**
   * Retrieves all partner and showcase brands (including unpublished) for assignment.
   */
  async getBrands(signal?: AbortSignal): Promise<Brand[]> {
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
   * Uploads multiple image files for a vehicle.
   */
  async uploadImages(vehicleId: string, files: File[]): Promise<VehicleImage[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const res = await apiClient.post<ApiResponse<VehicleImage[]>>(
      `/admin/vehicles/${vehicleId}/images`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return res.data.data;
  },

  /**
   * Reorders all vehicle images transactionally.
   */
  async reorderImages(vehicleId: string, imageIds: string[]): Promise<VehicleImage[]> {
    const res = await apiClient.patch<ApiResponse<VehicleImage[]>>(
      `/admin/vehicles/${vehicleId}/images/reorder`,
      { imageIds },
    );
    return res.data.data;
  },

  /**
   * Sets a specific image as the primary showcase image for the vehicle.
   */
  async setPrimaryImage(vehicleId: string, imageId: string): Promise<VehicleImage[]> {
    const res = await apiClient.patch<ApiResponse<VehicleImage[]>>(
      `/admin/vehicles/${vehicleId}/images/${imageId}/primary`,
    );
    return res.data.data;
  },

  /**
   * Safely deletes a vehicle image and promotes a fallback primary image if needed.
   */
  async deleteImage(
    vehicleId: string,
    imageId: string,
  ): Promise<{ success: boolean; id: string; message: string }> {
    const res = await apiClient.delete<
      ApiResponse<{ success: boolean; id: string; message: string }>
    >(`/admin/vehicles/${vehicleId}/images/${imageId}`);
    return res.data.data;
  },
};
