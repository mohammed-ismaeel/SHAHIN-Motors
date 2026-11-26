import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import cookieParser from 'cookie-parser';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { AppointmentStatus, AppointmentType, InquiryStatus, VehicleStatus } from '@prisma/client';

describe('Admin Dashboard Overview API (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let configService: ConfigService;

  let ownerToken: string;
  let nonOwnerToken: string;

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
    adminUser: {
      findUnique: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();

    jwtService = app.get<JwtService>(JwtService);
    configService = app.get<ConfigService>(ConfigService);

    const jwtSecret =
      configService.get<string>('jwt.accessSecret') || 'test-jwt-secret-min-32-chars-long!';

    ownerToken = jwtService.sign(
      {
        sub: 'owner-uuid-1',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
        tokenVersion: 1,
      },
      { secret: jwtSecret, expiresIn: '15m' },
    );

    nonOwnerToken = jwtService.sign(
      {
        sub: 'user-uuid-1',
        email: 'user@ztrmotors.com',
        role: 'USER',
        tokenVersion: 1,
      },
      { secret: jwtSecret, expiresIn: '15m' },
    );

    mockPrisma.adminUser.findUnique.mockImplementation(
      (args: { where: { id?: string; email?: string } }) => {
        if (args.where.id === 'owner-uuid-1') {
          return Promise.resolve({
            id: 'owner-uuid-1',
            email: 'owner@ztrmotors.com',
            name: 'ZTR Owner',
            role: 'OWNER',
            tokenVersion: 1,
          });
        }
        return Promise.resolve(null);
      },
    );
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma.adminUser.findUnique.mockImplementation(
      (args: { where: { id?: string; email?: string } }) => {
        if (args.where.id === 'owner-uuid-1') {
          return Promise.resolve({
            id: 'owner-uuid-1',
            email: 'owner@ztrmotors.com',
            name: 'ZTR Owner',
            role: 'OWNER',
            tokenVersion: 1,
          });
        }
        return Promise.resolve(null);
      },
    );
  });

  describe('Security & Access Control', () => {
    it('rejects unauthenticated requests with HTTP 401', async () => {
      await request(app.getHttpServer()).get('/api/v1/admin/dashboard/overview').expect(401);
    });

    it('rejects non-owner token with HTTP 403', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/overview')
        .set('Authorization', `Bearer ${nonOwnerToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/admin/dashboard/overview', () => {
    it('returns aggregated KPIs, appointments, inquiries, and inventory for authenticated owner', async () => {
      mockPrisma.vehicle.count
        .mockResolvedValueOnce(20) // total
        .mockResolvedValueOnce(15); // published
      mockPrisma.brand.count
        .mockResolvedValueOnce(8) // total
        .mockResolvedValueOnce(7); // published
      mockPrisma.inquiry.count.mockResolvedValueOnce(6); // pending
      mockPrisma.appointment.count
        .mockResolvedValueOnce(4) // requested
        .mockResolvedValueOnce(5) // confirmed
        .mockResolvedValueOnce(9) // upcoming count
        .mockResolvedValueOnce(3); // today count

      const apptDate = new Date('2026-11-26T10:00:00.000Z');
      mockPrisma.appointment.findMany.mockResolvedValueOnce([
        {
          id: 'appt-100',
          customerName: 'Sheikh Mohammed',
          type: AppointmentType.TEST_DRIVE,
          appointmentDate: apptDate,
          timeSlot: '11:00 AM - 12:30 PM',
          status: AppointmentStatus.CONFIRMED,
          vehicle: {
            id: 'veh-100',
            model: 'Chiron Super Sport',
            year: 2024,
            brand: { name: 'Bugatti' },
          },
        },
      ]);

      const inqDate = new Date('2026-11-25T14:00:00.000Z');
      mockPrisma.inquiry.findMany.mockResolvedValueOnce([
        {
          id: 'inq-100',
          customerName: 'Hassan Al-Balooshi',
          email: 'hassan@example.com',
          phone: '+971509998877',
          status: InquiryStatus.PENDING,
          createdAt: inqDate,
          vehicle: {
            id: 'veh-100',
            model: 'Chiron Super Sport',
            year: 2024,
            brand: { name: 'Bugatti' },
          },
        },
      ]);

      mockPrisma.brand.findMany.mockResolvedValueOnce([
        { id: 'b-bugatti', name: 'Bugatti', _count: { vehicles: 4 } },
        { id: 'b-ferrari', name: 'Ferrari', _count: { vehicles: 8 } },
      ]);

      mockPrisma.vehicle.findMany.mockResolvedValueOnce([
        {
          id: 'veh-100',
          model: 'Chiron Super Sport',
          year: 2024,
          price: '3900000.00',
          currency: 'EUR',
          status: VehicleStatus.AVAILABLE,
          isPublished: true,
          brand: { name: 'Bugatti' },
          images: [{ url: '/uploads/vehicles/chiron.webp' }],
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/overview')
        .set('Cookie', `access_token=${ownerToken}`)
        .expect(200);

      const body = res.body.data;
      expect(body).toBeDefined();

      // Check KPIs
      expect(body.kpis.totalVehicles).toBe(20);
      expect(body.kpis.publishedVehicles).toBe(15);
      expect(body.kpis.draftVehicles).toBe(5);
      expect(body.kpis.totalBrands).toBe(8);
      expect(body.kpis.publishedBrands).toBe(7);
      expect(body.kpis.pendingInquiries).toBe(6);
      expect(body.kpis.requestedAppointments).toBe(4);
      expect(body.kpis.confirmedAppointments).toBe(5);
      expect(body.kpis.upcomingAppointments).toBe(9);
      expect(body.kpis.todayAppointments).toBe(3);

      // Check Appointments
      expect(body.upcomingAppointments).toHaveLength(1);
      expect(body.upcomingAppointments[0].customerName).toBe('Sheikh Mohammed');
      expect(body.upcomingAppointments[0].vehicle.brandName).toBe('Bugatti');
      // Verify no sensitive notes or internal fields leaked
      expect(body.upcomingAppointments[0].internalNotes).toBeUndefined();
      expect(body.upcomingAppointments[0].notes).toBeUndefined();

      // Check Inquiries
      expect(body.recentInquiries).toHaveLength(1);
      expect(body.recentInquiries[0].customerName).toBe('Hassan Al-Balooshi');
      expect(body.recentInquiries[0].vehicle.brandName).toBe('Bugatti');
      expect(body.recentInquiries[0].notes).toBeUndefined();
      expect(body.recentInquiries[0].message).toBeUndefined();

      // Check Inventory Snapshot
      expect(body.inventorySnapshot.publishedVehicles).toBe(15);
      expect(body.inventorySnapshot.draftVehicles).toBe(5);
      expect(body.inventorySnapshot.brandsDistribution).toEqual([
        { id: 'b-bugatti', name: 'Bugatti', vehicleCount: 4 },
        { id: 'b-ferrari', name: 'Ferrari', vehicleCount: 8 },
      ]);
      expect(body.inventorySnapshot.recentVehicles[0].model).toBe('Chiron Super Sport');
      expect(body.inventorySnapshot.recentVehicles[0].vin).toBeUndefined();
    });
  });
});
