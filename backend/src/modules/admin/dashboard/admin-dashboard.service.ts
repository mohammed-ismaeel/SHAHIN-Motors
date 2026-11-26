import { Injectable, Logger } from '@nestjs/common';
import { AppointmentStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { TimezoneService } from '../../../common/timezone/timezone.service';
import {
  DashboardOverviewResponseDto,
  DashboardAppointmentItemDto,
  DashboardInquiryItemDto,
  DashboardRecentVehicleDto,
} from './dto/dashboard-overview.dto';

@Injectable()
export class AdminDashboardService {
  private readonly logger = new Logger(AdminDashboardService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly timezoneService: TimezoneService,
  ) {}

  /**
   * Retrieves aggregated dashboard overview metrics, upcoming appointments,
   * recent inquiries, and inventory snapshot for showroom owners.
   */
  async getOverview(): Promise<DashboardOverviewResponseDto> {
    const { start: todayStart, end: todayEnd } = this.timezoneService.getDayBounds();

    const [
      totalVehicles,
      publishedVehicles,
      totalBrands,
      publishedBrands,
      pendingInquiries,
      requestedAppointments,
      confirmedAppointments,
      upcomingAppointmentsCount,
      todayAppointmentsCount,
      upcomingAppointmentsRaw,
      recentInquiriesRaw,
      brandsDistributionRaw,
      recentVehiclesRaw,
    ] = await Promise.all([
      // 1. Total Vehicles
      this.prisma.vehicle.count(),
      // 2. Published Vehicles
      this.prisma.vehicle.count({ where: { isPublished: true } }),
      // 3. Total Brands
      this.prisma.brand.count(),
      // 4. Published Brands
      this.prisma.brand.count({ where: { isPublished: true } }),
      // 5. Pending Inquiries
      this.prisma.inquiry.count({ where: { status: 'PENDING' } }),
      // 6. Requested Appointments
      this.prisma.appointment.count({ where: { status: 'REQUESTED' } }),
      // 7. Confirmed Appointments
      this.prisma.appointment.count({ where: { status: 'CONFIRMED' } }),
      // 8. Upcoming Appointments Count (scheduled today or later, active only)
      this.prisma.appointment.count({
        where: {
          appointmentDate: { gte: todayStart },
          status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED] },
        },
      }),
      // 9. Today Appointments Count
      this.prisma.appointment.count({
        where: {
          appointmentDate: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),
      // 10. Next 5 Upcoming Appointments (scheduled today or later, active only)
      this.prisma.appointment.findMany({
        where: {
          appointmentDate: { gte: todayStart },
          status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED] },
        },
        orderBy: [{ appointmentDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        take: 5,
        select: {
          id: true,
          customerName: true,
          type: true,
          appointmentDate: true,
          timeSlot: true,
          status: true,
          vehicle: {
            select: {
              id: true,
              model: true,
              year: true,
              brand: { select: { name: true } },
            },
          },
        },
      }),
      // 11. 5 Most Recent Inquiries
      this.prisma.inquiry.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 5,
        select: {
          id: true,
          customerName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          vehicle: {
            select: {
              id: true,
              model: true,
              year: true,
              brand: { select: { name: true } },
            },
          },
        },
      }),
      // 12. Brands distribution (top 6 brands by vehicle count)
      this.prisma.brand.findMany({
        select: {
          id: true,
          name: true,
          _count: { select: { vehicles: true } },
        },
        orderBy: [{ vehicles: { _count: 'desc' } }, { name: 'asc' }],
        take: 6,
      }),
      // 13. 5 Most Recently Added Vehicles
      this.prisma.vehicle.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 5,
        select: {
          id: true,
          model: true,
          year: true,
          price: true,
          currency: true,
          status: true,
          isPublished: true,
          brand: { select: { name: true } },
          images: {
            where: { isPrimary: true },
            select: { url: true },
            take: 1,
          },
        },
      }),
    ]);

    const draftVehicles = Math.max(0, totalVehicles - publishedVehicles);

    const upcomingAppointments: DashboardAppointmentItemDto[] = upcomingAppointmentsRaw.map(
      (item) => ({
        id: item.id,
        customerName: item.customerName,
        type: item.type,
        appointmentDate: item.appointmentDate.toISOString(),
        timeSlot: item.timeSlot,
        status: item.status,
        vehicle: item.vehicle
          ? {
              id: item.vehicle.id,
              model: item.vehicle.model,
              year: item.vehicle.year,
              brandName: item.vehicle.brand?.name || '',
            }
          : null,
      }),
    );

    const recentInquiries: DashboardInquiryItemDto[] = recentInquiriesRaw.map((item) => ({
      id: item.id,
      customerName: item.customerName,
      email: item.email,
      phone: item.phone,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      vehicle: item.vehicle
        ? {
            id: item.vehicle.id,
            model: item.vehicle.model,
            year: item.vehicle.year,
            brandName: item.vehicle.brand?.name || '',
          }
        : null,
    }));

    const recentVehicles: DashboardRecentVehicleDto[] = recentVehiclesRaw.map((item) => ({
      id: item.id,
      model: item.model,
      year: item.year,
      price: item.price ? item.price.toString() : null,
      currency: item.currency,
      status: item.status,
      isPublished: item.isPublished,
      brandName: item.brand?.name || '',
      primaryImageUrl: item.images[0]?.url || null,
    }));

    return {
      kpis: {
        totalVehicles,
        publishedVehicles,
        draftVehicles,
        totalBrands,
        publishedBrands,
        pendingInquiries,
        requestedAppointments,
        confirmedAppointments,
        upcomingAppointments: upcomingAppointmentsCount,
        todayAppointments: todayAppointmentsCount,
      },
      upcomingAppointments,
      recentInquiries,
      inventorySnapshot: {
        publishedVehicles,
        draftVehicles,
        brandsDistribution: brandsDistributionRaw.map((b) => ({
          id: b.id,
          name: b.name,
          vehicleCount: b._count.vehicles,
        })),
        recentVehicles,
      },
    };
  }
}
