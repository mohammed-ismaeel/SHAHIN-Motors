import { AppointmentStatus, AppointmentType, InquiryStatus, VehicleStatus } from '@prisma/client';

export class DashboardKpiDto {
  totalVehicles!: number;
  publishedVehicles!: number;
  draftVehicles!: number;
  totalBrands!: number;
  publishedBrands!: number;
  pendingInquiries!: number;
  requestedAppointments!: number;
  confirmedAppointments!: number;
  upcomingAppointments!: number;
  todayAppointments!: number;
}

export class DashboardVehicleSummaryDto {
  id!: string;
  model!: string;
  year!: number;
  brandName!: string;
}

export class DashboardAppointmentItemDto {
  id!: string;
  customerName!: string;
  type!: AppointmentType;
  appointmentDate!: string;
  timeSlot!: string;
  status!: AppointmentStatus;
  vehicle!: DashboardVehicleSummaryDto | null;
}

export class DashboardInquiryItemDto {
  id!: string;
  customerName!: string;
  email!: string;
  phone!: string;
  status!: InquiryStatus;
  createdAt!: string;
  vehicle!: DashboardVehicleSummaryDto | null;
}

export class DashboardBrandDistributionDto {
  id!: string;
  name!: string;
  vehicleCount!: number;
}

export class DashboardRecentVehicleDto {
  id!: string;
  model!: string;
  year!: number;
  price!: string | null;
  currency!: string;
  status!: VehicleStatus;
  isPublished!: boolean;
  brandName!: string;
  primaryImageUrl!: string | null;
}

export class DashboardInventorySnapshotDto {
  publishedVehicles!: number;
  draftVehicles!: number;
  brandsDistribution!: DashboardBrandDistributionDto[];
  recentVehicles!: DashboardRecentVehicleDto[];
}

export class DashboardOverviewResponseDto {
  kpis!: DashboardKpiDto;
  upcomingAppointments!: DashboardAppointmentItemDto[];
  recentInquiries!: DashboardInquiryItemDto[];
  inventorySnapshot!: DashboardInventorySnapshotDto;
}
