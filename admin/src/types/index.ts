export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: User;
  message: string;
}

export interface VehicleImage {
  id: string;
  url: string;
  altText?: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  country: string;
  logoUrl?: string | null;
  description?: string | null;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    vehicles: number;
  };
}

export interface BrandListResponse {
  items: Brand[];
  meta: PaginationMeta;
}

export interface AdminBrandQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isPublished?: boolean;
  sortBy?: 'name' | 'country' | 'createdAt' | 'vehiclesCount';
  sortOrder?: 'asc' | 'desc';
  all?: boolean;
}

export interface CreateBrandInput {
  name: string;
  slug?: string;
  country: string;
  description?: string;
  logoUrl?: string;
  isPublished?: boolean;
}

export interface UpdateBrandInput extends Partial<CreateBrandInput> {}

export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';
export type BodyType = 'SEDAN' | 'COUPE' | 'SUV' | 'CABRIOLET' | 'SUPERCAR';
export type FuelType = 'PETROL' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';
export type Transmission = 'AUTOMATIC' | 'MANUAL' | 'DUAL_CLUTCH';

export type AdminVehicleSortBy =
  | 'createdAt_desc'
  | 'createdAt_asc'
  | 'price_desc'
  | 'price_asc'
  | 'year_desc'
  | 'year_asc'
  | 'model_asc'
  | 'model_desc';

export interface Vehicle {
  id: string;
  brandId: string;
  model: string;
  trim?: string | null;
  year: number;
  price?: string | null;
  isPriceOnRequest: boolean;
  currency: string;
  mileage: number;
  mileageUnit: string;
  bodyType: BodyType;
  fuelType: FuelType;
  transmission: Transmission;
  drivetrain?: string | null;
  engineSize?: string | null;
  powerHp?: number | null;
  exteriorColor: string;
  interiorColor: string;
  vin?: string | null;
  status: VehicleStatus;
  isFeatured: boolean;
  isPublished: boolean;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  specifications?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  brand: Brand;
  images: VehicleImage[];
  primaryImage?: VehicleImage | null;
  _count?: {
    inquiries: number;
    appointments: number;
    images: number;
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VehicleListResponse {
  items: Vehicle[];
  meta: PaginationMeta;
}

export interface CreateVehicleInput {
  brandId: string;
  model: string;
  trim?: string;
  year: number;
  price?: number;
  isPriceOnRequest?: boolean;
  currency?: string;
  mileage?: number;
  mileageUnit?: string;
  bodyType: BodyType;
  fuelType: FuelType;
  transmission: Transmission;
  drivetrain?: string;
  engineSize?: string;
  powerHp?: number;
  exteriorColor: string;
  interiorColor: string;
  vin?: string;
  status?: VehicleStatus;
  isFeatured?: boolean;
  isPublished?: boolean;
  specifications?: Record<string, unknown>;
  descriptionEn?: string;
  descriptionAr?: string;
}

export type UpdateVehicleInput = Partial<CreateVehicleInput>;

export interface VehicleQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
  brandId?: string;
  brandSlug?: string;
  status?: VehicleStatus | '';
  isPublished?: boolean;
  isFeatured?: boolean;
  sortBy?: AdminVehicleSortBy;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export type InquiryStatus = 'PENDING' | 'CONTACTED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface InquiryVehicle {
  id: string;
  model: string;
  trim?: string | null;
  year: number;
  price?: number | string | null;
  currency?: string | null;
  isPublished?: boolean;
  exteriorColor?: string | null;
  interiorColor?: string | null;
  brand?: {
    id: string;
    name: string;
    slug?: string;
    logoUrl?: string | null;
  } | null;
  images?: Array<{
    id: string;
    url: string;
    altText?: string | null;
    isPrimary: boolean;
  }>;
}

export interface Inquiry {
  id: string;
  vehicleId?: string | null;
  vehicle?: InquiryVehicle | null;
  customerName: string;
  email: string;
  phone: string;
  message: string;
  preferredContactMethod: string;
  status: InquiryStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryListResponse {
  items: Inquiry[];
  meta: PaginationMeta;
}

export interface AdminInquiryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: InquiryStatus;
  vehicleId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'customerName' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface UpdateInquiryStatusInput {
  status: InquiryStatus;
  notes?: string;
}

export interface UpdateInquiryNotesInput {
  notes: string;
}

export type AppointmentStatus = 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
export type AppointmentType = 'TEST_DRIVE' | 'SHOWROOM_CONSULTATION' | 'TRADE_IN_VALUATION';

export interface AppointmentVehicle {
  id: string;
  model: string;
  trim?: string | null;
  year: number;
  price?: string | null;
  currency?: string;
  isPublished: boolean;
  status?: VehicleStatus;
  vin?: string | null;
  brand: {
    id: string;
    name: string;
    slug?: string;
    logoUrl?: string | null;
  } | null;
  images?: Array<{
    id: string;
    url: string;
    altText?: string | null;
    isPrimary: boolean;
  }>;
}

export interface Appointment {
  id: string;
  vehicleId?: string | null;
  vehicle?: AppointmentVehicle | null;
  customerName: string;
  email: string;
  phone: string;
  type: AppointmentType;
  appointmentDate: string;
  timeSlot: string;
  notes?: string | null;
  internalNotes?: string | null;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentListResponse {
  items: Appointment[];
  meta: PaginationMeta;
}

export interface AdminAppointmentQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AppointmentStatus;
  type?: AppointmentType;
  vehicleId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'appointmentDate' | 'createdAt' | 'customerName' | 'status' | 'type';
  sortOrder?: 'asc' | 'desc';
}

export interface UpdateAppointmentStatusInput {
  status: AppointmentStatus;
  internalNotes?: string;
}

export interface UpdateAppointmentNotesInput {
  internalNotes: string | null;
}

export interface DashboardKpis {
  totalVehicles: number;
  publishedVehicles: number;
  draftVehicles: number;
  totalBrands: number;
  publishedBrands: number;
  pendingInquiries: number;
  requestedAppointments: number;
  confirmedAppointments: number;
  upcomingAppointments: number;
  todayAppointments: number;
}

export interface DashboardVehicleSummary {
  id: string;
  model: string;
  year: number;
  brandName: string;
}

export interface DashboardAppointmentItem {
  id: string;
  customerName: string;
  type: AppointmentType;
  appointmentDate: string;
  timeSlot: string;
  status: AppointmentStatus;
  vehicle: DashboardVehicleSummary | null;
}

export interface DashboardInquiryItem {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  status: InquiryStatus;
  createdAt: string;
  vehicle: DashboardVehicleSummary | null;
}

export interface DashboardBrandDistribution {
  id: string;
  name: string;
  vehicleCount: number;
}

export interface DashboardRecentVehicle {
  id: string;
  model: string;
  year: number;
  price: string | null;
  currency: string;
  status: VehicleStatus;
  isPublished: boolean;
  brandName: string;
  primaryImageUrl: string | null;
}

export interface DashboardInventorySnapshot {
  publishedVehicles: number;
  draftVehicles: number;
  brandsDistribution: DashboardBrandDistribution[];
  recentVehicles: DashboardRecentVehicle[];
}

export interface DashboardOverviewResponse {
  kpis: DashboardKpis;
  upcomingAppointments: DashboardAppointmentItem[];
  recentInquiries: DashboardInquiryItem[];
  inventorySnapshot: DashboardInventorySnapshot;
}


