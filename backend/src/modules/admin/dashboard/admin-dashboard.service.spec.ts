import { Test, TestingModule } from '@nestjs/testing';
import { AdminDashboardService } from './admin-dashboard.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { TimezoneService } from '../../../common/timezone/timezone.service';
import { ConfigService } from '@nestjs/config';
import { AppointmentStatus, AppointmentType, InquiryStatus, VehicleStatus } from '@prisma/client';

describe('AdminDashboardService', () => {
  let service: AdminDashboardService;

  const mockPrisma = {
    vehicle: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    brand: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    inquiry: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    appointment: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminDashboardService,
        TimezoneService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'businessTimezone') return 'Asia/Damascus';
              return undefined;
            }),
          },
        },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AdminDashboardService>(AdminDashboardService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getOverview', () => {
    it('aggregates and maps all KPIs, appointments, inquiries, and inventory accurately', async () => {
      // Mock counts:
      // 1. totalVehicles: 15
      // 2. publishedVehicles: 10
      // 3. totalBrands: 6
      // 4. publishedBrands: 5
      // 5. pendingInquiries: 4
      // 6. requestedAppointments: 3
      // 7. confirmedAppointments: 2
      // 8. upcomingAppointmentsCount: 5
      // 9. todayAppointmentsCount: 2
      mockPrisma.vehicle.count
        .mockResolvedValueOnce(15) // total
        .mockResolvedValueOnce(10); // published
      mockPrisma.brand.count
        .mockResolvedValueOnce(6) // total
        .mockResolvedValueOnce(5); // published
      mockPrisma.inquiry.count.mockResolvedValueOnce(4); // pending
      mockPrisma.appointment.count
        .mockResolvedValueOnce(3) // requested
        .mockResolvedValueOnce(2) // confirmed
        .mockResolvedValueOnce(5) // upcoming count
        .mockResolvedValueOnce(2); // today count

      const mockApptDate = new Date('2026-11-25T10:00:00.000Z');
      mockPrisma.appointment.findMany.mockResolvedValueOnce([
        {
          id: 'appt-1',
          customerName: 'Sultan Al-Otaibi',
          type: AppointmentType.TEST_DRIVE,
          appointmentDate: mockApptDate,
          timeSlot: '10:00 AM - 11:30 AM',
          status: AppointmentStatus.CONFIRMED,
          vehicle: {
            id: 'veh-1',
            model: '911 GT3 RS',
            year: 2024,
            brand: { name: 'Porsche' },
          },
        },
      ]);

      const mockInquiryDate = new Date('2026-11-24T15:30:00.000Z');
      mockPrisma.inquiry.findMany.mockResolvedValueOnce([
        {
          id: 'inq-1',
          customerName: 'Fatima Al-Zahra',
          email: 'fatima@example.com',
          phone: '+971501112233',
          status: InquiryStatus.PENDING,
          createdAt: mockInquiryDate,
          vehicle: {
            id: 'veh-2',
            model: 'Revuelto',
            year: 2024,
            brand: { name: 'Lamborghini' },
          },
        },
      ]);

      mockPrisma.brand.findMany.mockResolvedValueOnce([
        { id: 'b-1', name: 'Porsche', _count: { vehicles: 7 } },
        { id: 'b-2', name: 'Ferrari', _count: { vehicles: 5 } },
      ]);

      mockPrisma.vehicle.findMany.mockResolvedValueOnce([
        {
          id: 'veh-1',
          model: '911 GT3 RS',
          year: 2024,
          price: '295000.00',
          currency: 'USD',
          status: VehicleStatus.AVAILABLE,
          isPublished: true,
          brand: { name: 'Porsche' },
          images: [{ url: '/uploads/vehicles/gt3.webp' }],
        },
      ]);

      const result = await service.getOverview();

      // Assert KPIs
      expect(result.kpis.totalVehicles).toBe(15);
      expect(result.kpis.publishedVehicles).toBe(10);
      expect(result.kpis.draftVehicles).toBe(5); // 15 - 10
      expect(result.kpis.totalBrands).toBe(6);
      expect(result.kpis.publishedBrands).toBe(5);
      expect(result.kpis.pendingInquiries).toBe(4);
      expect(result.kpis.requestedAppointments).toBe(3);
      expect(result.kpis.confirmedAppointments).toBe(2);
      expect(result.kpis.upcomingAppointments).toBe(5);
      expect(result.kpis.todayAppointments).toBe(2);

      // Assert Upcoming Appointments
      expect(result.upcomingAppointments).toHaveLength(1);
      expect(result.upcomingAppointments[0].customerName).toBe('Sultan Al-Otaibi');
      expect(result.upcomingAppointments[0].type).toBe(AppointmentType.TEST_DRIVE);
      expect(result.upcomingAppointments[0].timeSlot).toBe('10:00 AM - 11:30 AM');
      expect(result.upcomingAppointments[0].vehicle?.brandName).toBe('Porsche');
      expect(result.upcomingAppointments[0].vehicle?.model).toBe('911 GT3 RS');

      // Assert Recent Inquiries
      expect(result.recentInquiries).toHaveLength(1);
      expect(result.recentInquiries[0].customerName).toBe('Fatima Al-Zahra');
      expect(result.recentInquiries[0].email).toBe('fatima@example.com');
      expect(result.recentInquiries[0].status).toBe(InquiryStatus.PENDING);
      expect(result.recentInquiries[0].vehicle?.brandName).toBe('Lamborghini');

      // Assert Inventory Snapshot
      expect(result.inventorySnapshot.publishedVehicles).toBe(10);
      expect(result.inventorySnapshot.draftVehicles).toBe(5);
      expect(result.inventorySnapshot.brandsDistribution).toEqual([
        { id: 'b-1', name: 'Porsche', vehicleCount: 7 },
        { id: 'b-2', name: 'Ferrari', vehicleCount: 5 },
      ]);
      expect(result.inventorySnapshot.recentVehicles).toHaveLength(1);
      expect(result.inventorySnapshot.recentVehicles[0].model).toBe('911 GT3 RS');
      expect(result.inventorySnapshot.recentVehicles[0].primaryImageUrl).toBe(
        '/uploads/vehicles/gt3.webp',
      );
    });

    it('handles empty database gracefully with zero counts and empty arrays', async () => {
      mockPrisma.vehicle.count.mockResolvedValue(0);
      mockPrisma.brand.count.mockResolvedValue(0);
      mockPrisma.inquiry.count.mockResolvedValue(0);
      mockPrisma.appointment.count.mockResolvedValue(0);
      mockPrisma.appointment.findMany.mockResolvedValue([]);
      mockPrisma.inquiry.findMany.mockResolvedValue([]);
      mockPrisma.brand.findMany.mockResolvedValue([]);
      mockPrisma.vehicle.findMany.mockResolvedValue([]);

      const result = await service.getOverview();

      expect(result.kpis).toEqual({
        totalVehicles: 0,
        publishedVehicles: 0,
        draftVehicles: 0,
        totalBrands: 0,
        publishedBrands: 0,
        pendingInquiries: 0,
        requestedAppointments: 0,
        confirmedAppointments: 0,
        upcomingAppointments: 0,
        todayAppointments: 0,
      });
      expect(result.upcomingAppointments).toEqual([]);
      expect(result.recentInquiries).toEqual([]);
      expect(result.inventorySnapshot.brandsDistribution).toEqual([]);
      expect(result.inventorySnapshot.recentVehicles).toEqual([]);
    });

    it('correctly maps general showroom inquiries and general consultations with null vehicle', async () => {
      mockPrisma.vehicle.count.mockResolvedValue(0);
      mockPrisma.brand.count.mockResolvedValue(0);
      mockPrisma.inquiry.count.mockResolvedValue(0);
      mockPrisma.appointment.count.mockResolvedValue(0);

      mockPrisma.appointment.findMany.mockResolvedValueOnce([
        {
          id: 'appt-gen',
          customerName: 'VIP Client',
          type: AppointmentType.SHOWROOM_CONSULTATION,
          appointmentDate: new Date('2026-11-26T14:00:00.000Z'),
          timeSlot: '02:00 PM - 03:00 PM',
          status: AppointmentStatus.REQUESTED,
          vehicle: null,
        },
      ]);

      mockPrisma.inquiry.findMany.mockResolvedValueOnce([
        {
          id: 'inq-gen',
          customerName: 'General Prospect',
          email: 'prospect@example.com',
          phone: '+971550009988',
          status: InquiryStatus.PENDING,
          createdAt: new Date('2026-11-25T11:00:00.000Z'),
          vehicle: null,
        },
      ]);

      mockPrisma.brand.findMany.mockResolvedValue([]);
      mockPrisma.vehicle.findMany.mockResolvedValue([]);

      const result = await service.getOverview();

      expect(result.upcomingAppointments[0].vehicle).toBeNull();
      expect(result.recentInquiries[0].vehicle).toBeNull();
    });

    it('enforces deterministic ordering and status filtering for upcoming appointments', async () => {
      mockPrisma.vehicle.count.mockResolvedValue(0);
      mockPrisma.brand.count.mockResolvedValue(0);
      mockPrisma.inquiry.count.mockResolvedValue(0);
      mockPrisma.appointment.count.mockResolvedValue(0);
      mockPrisma.appointment.findMany.mockResolvedValue([]);
      mockPrisma.inquiry.findMany.mockResolvedValue([]);
      mockPrisma.brand.findMany.mockResolvedValue([]);
      mockPrisma.vehicle.findMany.mockResolvedValue([]);

      await service.getOverview();

      // Verify upcoming count filters out COMPLETED and CANCELLED
      expect(mockPrisma.appointment.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED] },
            appointmentDate: expect.objectContaining({
              gte: expect.any(Date),
            }),
          }),
        }),
      );

      // Verify upcoming findMany deterministic ordering
      expect(mockPrisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED] },
          }),
          orderBy: [{ appointmentDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
          take: 5,
        }),
      );

      // Verify inquiries deterministic ordering
      expect(mockPrisma.inquiry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 5,
        }),
      );

      // Verify brand distribution deterministic ordering
      expect(mockPrisma.brand.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ vehicles: { _count: 'desc' } }, { name: 'asc' }],
          take: 6,
        }),
      );

      // Verify vehicles deterministic ordering
      expect(mockPrisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 5,
        }),
      );
    });

    it('uses strict UTC midnight and end-of-day boundaries for date calculations', async () => {
      mockPrisma.vehicle.count.mockResolvedValue(0);
      mockPrisma.brand.count.mockResolvedValue(0);
      mockPrisma.inquiry.count.mockResolvedValue(0);
      mockPrisma.appointment.count.mockResolvedValue(0);
      mockPrisma.appointment.findMany.mockResolvedValue([]);
      mockPrisma.inquiry.findMany.mockResolvedValue([]);
      mockPrisma.brand.findMany.mockResolvedValue([]);
      mockPrisma.vehicle.findMany.mockResolvedValue([]);

      await service.getOverview();

      // Find the call for todayAppointmentsCount
      const todayCountCall = (
        mockPrisma.appointment.count.mock.calls as Array<
          [{ where?: { appointmentDate?: { gte: Date; lte: Date } } }]
        >
      ).find((call) => call[0]?.where?.appointmentDate?.lte !== undefined);

      expect(todayCountCall).toBeDefined();
      const where = todayCountCall?.[0]?.where?.appointmentDate;
      expect(where).toBeDefined();
      const { gte, lte } = where!;

      // Verify that gte corresponds to Damascus midnight (00:00:00.000)
      const dtfStart = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Damascus',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      expect(dtfStart.format(gte)).toContain('00:00:00');

      // Verify that lte corresponds to Damascus end of day (23:59:59)
      const dtfEnd = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Damascus',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      expect(dtfEnd.format(lte)).toContain('23:59:59');
    });
  });
});
