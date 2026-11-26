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
import { AppointmentStatus, AppointmentType } from '@prisma/client';

describe('Admin Appointments Management API (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let configService: ConfigService;

  let ownerToken: string;
  let nonOwnerToken: string;

  const testVehicleId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const testBrandId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

  const mockBrand = {
    id: testBrandId,
    name: 'Porsche',
    slug: 'porsche',
    country: 'Germany',
    isPublished: true,
  };

  const mockVehicle = {
    id: testVehicleId,
    brandId: testBrandId,
    model: '911 GT3 RS',
    trim: 'Weissach',
    year: 2024,
    price: '315000',
    currency: 'USD',
    isPublished: true,
    status: 'AVAILABLE',
    brand: mockBrand,
    images: [
      {
        id: 'img-uuid-1',
        url: '/uploads/vehicles/gt3-front.webp',
        altText: 'Front View',
        isPrimary: true,
      },
    ],
  };

  const testAppointment1Id = '11111111-1111-4111-8111-111111111111';
  const testAppointment2Id = '22222222-2222-4222-8222-222222222222';
  const testAppointment3Id = '33333333-3333-4333-8333-333333333333';

  const mockAppointments = [
    {
      id: testAppointment1Id,
      customerName: 'Tariq Al-Mansoor',
      email: 'tariq@example.com',
      phone: '+971501112233',
      type: AppointmentType.TEST_DRIVE,
      appointmentDate: new Date('2026-12-05T10:00:00.000Z'),
      timeSlot: '10:00 AM - 11:30 AM',
      notes: 'Interested in track configuration comparison',
      internalNotes: null as string | null,
      status: AppointmentStatus.REQUESTED,
      vehicleId: testVehicleId,
      vehicle: mockVehicle,
      createdAt: new Date('2026-11-20T10:00:00Z'),
      updatedAt: new Date('2026-11-20T10:00:00Z'),
    },
    {
      id: testAppointment2Id,
      customerName: 'Fatima Al-Zahra',
      email: 'fatima@example.com',
      phone: '+971502223344',
      type: AppointmentType.SHOWROOM_CONSULTATION,
      appointmentDate: new Date('2026-12-08T14:00:00.000Z'),
      timeSlot: '02:00 PM - 03:00 PM',
      notes: 'General consultation on luxury fleet acquisition',
      internalNotes: 'VIP client, prepare coffee & executive presentation',
      status: AppointmentStatus.CONFIRMED,
      vehicleId: null as string | null,
      vehicle: null,
      createdAt: new Date('2026-11-21T11:00:00Z'),
      updatedAt: new Date('2026-11-21T12:00:00Z'),
    },
    {
      id: testAppointment3Id,
      customerName: 'James Kensington',
      email: 'james@example.com',
      phone: '+442079460912',
      type: AppointmentType.TRADE_IN_VALUATION,
      appointmentDate: new Date('2026-12-10T16:00:00.000Z'),
      timeSlot: '04:00 PM - 05:00 PM',
      notes: 'Trade-in valuation for 2022 Ferrari Roma',
      internalNotes: 'Inspection completed, valuation accepted',
      status: AppointmentStatus.COMPLETED,
      vehicleId: testVehicleId,
      vehicle: mockVehicle,
      createdAt: new Date('2026-11-22T09:00:00Z'),
      updatedAt: new Date('2026-11-22T17:00:00Z'),
    },
  ];

  const mockOwnerUser = {
    id: 'owner-uuid-apt-1',
    email: 'owner@ztrmotors.com',
    role: 'OWNER',
    tokenVersion: 1,
  };

  const mockRegularUser = {
    id: 'user-uuid-reg-1',
    email: 'user@example.com',
    role: 'USER',
    tokenVersion: 1,
  };

  const mockPrisma = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    adminUser: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id === mockOwnerUser.id) return Promise.resolve(mockOwnerUser);
        if (where.id === mockRegularUser.id) return Promise.resolve(mockRegularUser);
        return Promise.resolve(null);
      }),
    },
    vehicle: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id === testVehicleId) return Promise.resolve(mockVehicle);
        return Promise.resolve(null);
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        if (where.id === testVehicleId) return Promise.resolve(mockVehicle);
        return Promise.resolve(null);
      }),
    },
    appointment: {
      findMany: jest.fn().mockImplementation(({ where, skip = 0, take = 10, orderBy }) => {
        let list = [...mockAppointments];

        if (where?.status) {
          list = list.filter((apt) => apt.status === where.status);
        }

        if (where?.type) {
          list = list.filter((apt) => apt.type === where.type);
        }

        if (where?.vehicleId) {
          list = list.filter((apt) => apt.vehicleId === where.vehicleId);
        }

        if (where?.OR) {
          list = list.filter((apt) =>
            where.OR.some(
              (clause: {
                customerName?: { contains: string };
                email?: { contains: string };
                phone?: { contains: string };
              }) => {
                if (
                  clause.customerName &&
                  apt.customerName
                    .toLowerCase()
                    .includes(clause.customerName.contains.toLowerCase())
                ) {
                  return true;
                }
                if (
                  clause.email &&
                  apt.email.toLowerCase().includes(clause.email.contains.toLowerCase())
                ) {
                  return true;
                }
                if (
                  clause.phone &&
                  apt.phone.toLowerCase().includes(clause.phone.contains.toLowerCase())
                ) {
                  return true;
                }
                return false;
              },
            ),
          );
        }

        if (where?.appointmentDate) {
          if (where.appointmentDate.gte) {
            list = list.filter((apt) => apt.appointmentDate >= where.appointmentDate.gte);
          }
          if (where.appointmentDate.lte) {
            list = list.filter((apt) => apt.appointmentDate <= where.appointmentDate.lte);
          }
        }

        // Handle sorting
        if (orderBy?.customerName) {
          list.sort((a, b) =>
            orderBy.customerName === 'asc'
              ? a.customerName.localeCompare(b.customerName)
              : b.customerName.localeCompare(a.customerName),
          );
        } else if (orderBy?.appointmentDate) {
          list.sort((a, b) =>
            orderBy.appointmentDate === 'asc'
              ? a.appointmentDate.getTime() - b.appointmentDate.getTime()
              : b.appointmentDate.getTime() - a.appointmentDate.getTime(),
          );
        }

        return Promise.resolve(list.slice(skip, skip + take));
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        let list = [...mockAppointments];
        if (where?.status) {
          list = list.filter((apt) => apt.status === where.status);
        }
        if (where?.type) {
          list = list.filter((apt) => apt.type === where.type);
        }
        if (where?.vehicleId) {
          list = list.filter((apt) => apt.vehicleId === where.vehicleId);
        }
        if (where?.appointmentDate) {
          if (where.appointmentDate.gte) {
            list = list.filter((apt) => apt.appointmentDate >= where.appointmentDate.gte);
          }
          if (where.appointmentDate.lte) {
            list = list.filter((apt) => apt.appointmentDate <= where.appointmentDate.lte);
          }
        }
        return Promise.resolve(list.length);
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const found = mockAppointments.find((apt) => apt.id === where.id);
        return Promise.resolve(found ? { ...found } : null);
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const found = mockAppointments.find((apt) => apt.id === where.id);
        if (!found) return Promise.resolve(null);
        const updated = {
          ...found,
          ...data,
          updatedAt: new Date(),
        };
        return Promise.resolve(updated);
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const created = {
          id: 'new-apt-uuid',
          ...data,
          internalNotes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        return Promise.resolve(created);
      }),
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
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();

    jwtService = app.get<JwtService>(JwtService);
    configService = app.get<ConfigService>(ConfigService);
    const jwtSecret = configService.get<string>('JWT_ACCESS_SECRET', 'test-access-secret');

    ownerToken = jwtService.sign(
      {
        sub: mockOwnerUser.id,
        email: mockOwnerUser.email,
        role: mockOwnerUser.role,
        tokenVersion: mockOwnerUser.tokenVersion,
      },
      { secret: jwtSecret, expiresIn: '15m' },
    );

    nonOwnerToken = jwtService.sign(
      {
        sub: mockRegularUser.id,
        email: mockRegularUser.email,
        role: mockRegularUser.role,
        tokenVersion: mockRegularUser.tokenVersion,
      },
      { secret: jwtSecret, expiresIn: '15m' },
    );
  });

  afterAll(async () => {
    await app.close();
  });

  // =========================================================================
  // 1. Authorization
  // =========================================================================
  describe('Authorization on /api/v1/admin/appointments', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/admin/appointments');
      expect(res.status).toBe(401);
    });

    it('rejects non-owner requests with 403', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments')
        .set('Authorization', `Bearer ${nonOwnerToken}`);
      expect(res.status).toBe(403);
    });

    it('allows owner requests via Authorization Bearer token with 200', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments')
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
    });

    it('allows owner requests via HTTP-only access_token cookie with 200', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments')
        .set('Cookie', [`access_token=${ownerToken}`]);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
    });
  });

  // =========================================================================
  // 2. Listing, Filtering, and Pagination
  // =========================================================================
  describe('GET /api/v1/admin/appointments (Listing & Filters)', () => {
    it('returns paginated appointments with correct metadata', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?page=1&limit=2')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(2);
      expect(res.body.data.meta).toEqual({
        total: 3,
        page: 1,
        limit: 2,
        totalPages: 2,
      });
    });

    it('filters by status correctly', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?status=CONFIRMED')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('filters by type correctly', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?type=TEST_DRIVE')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].type).toBe(AppointmentType.TEST_DRIVE);
    });

    it('filters by vehicleId correctly', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/admin/appointments?vehicleId=${testVehicleId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
      res.body.data.items.forEach((item: { vehicleId: string }) => {
        expect(item.vehicleId).toBe(testVehicleId);
      });
    });

    it('filters by appointmentDate range correctly', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?startDate=2026-12-01&endDate=2026-12-06')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].customerName).toBe('Tariq Al-Mansoor');
    });

    it('rejects query when startDate is after endDate with 400', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?startDate=2026-12-20&endDate=2026-12-10')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error || res.body.message).toMatch(/startDate cannot be after endDate/i);
    });

    it('sorts appointments by customerName ascending', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?sortBy=customerName&sortOrder=asc')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      const names = res.body.data.items.map((i: { customerName: string }) => i.customerName);
      expect(names).toEqual(['Fatima Al-Zahra', 'James Kensington', 'Tariq Al-Mansoor']);
    });

    it('rejects invalid query parameters (forbidNonWhitelisted)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments?maliciousField=drop_tables')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // 3. Details Endpoint
  // =========================================================================
  describe('GET /api/v1/admin/appointments/:id', () => {
    it('returns complete details for an existing appointment with vehicle context', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/admin/appointments/${testAppointment1Id}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(testAppointment1Id);
      expect(res.body.data.customerName).toBe('Tariq Al-Mansoor');
      expect(res.body.data.vehicle).toBeDefined();
      expect(res.body.data.vehicle.model).toBe('911 GT3 RS');
      expect(res.body.data.vehicle.brand.name).toBe('Porsche');
    });

    it('handles appointments without associated vehicle gracefully (vehicle: null)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/admin/appointments/${testAppointment2Id}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testAppointment2Id);
      expect(res.body.data.customerName).toBe('Fatima Al-Zahra');
      expect(res.body.data.vehicle).toBeNull();
    });

    it('returns 404 for non-existent appointment UUID', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments/99999999-9999-4999-8999-999999999999')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error || res.body.message).toMatch(/not found/i);
    });

    it('returns 400 for non-UUID parameter', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/appointments/not-a-valid-uuid')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // 4. Status Management & Transition Validation
  // =========================================================================
  describe('PATCH /api/v1/admin/appointments/:id/status', () => {
    it('allows valid status transition from REQUESTED to CONFIRMED with internal notes', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment1Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: AppointmentStatus.CONFIRMED,
          internalNotes: 'Client phoned and confirmed arrival time',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe(AppointmentStatus.CONFIRMED);
      expect(res.body.data.internalNotes).toBe('Client phoned and confirmed arrival time');
    });

    it('allows same-status update without error', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment2Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: AppointmentStatus.CONFIRMED,
          internalNotes: 'Updated arrival preparation notes',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(AppointmentStatus.CONFIRMED);
      expect(res.body.data.internalNotes).toBe('Updated arrival preparation notes');
    });

    it('rejects invalid status transition (COMPLETED -> CANCELLED) with 400', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment3Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: AppointmentStatus.CANCELLED,
        });

      expect(res.status).toBe(400);
      expect(res.body.error || res.body.message).toMatch(/Invalid appointment status transition/i);
    });

    it('returns 404 when updating status of non-existent appointment', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/v1/admin/appointments/99999999-9999-4999-8999-999999999999/status')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: AppointmentStatus.CONFIRMED,
        });

      expect(res.status).toBe(404);
    });

    it('rejects non-enum status values with 400', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment1Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'PENDING_PAYMENT',
        });

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // 5. Notes Management
  // =========================================================================
  describe('PATCH /api/v1/admin/appointments/:id/notes', () => {
    it('successfully updates internal staff notes', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment1Id}/notes`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          internalNotes: 'Private notes: Client is comparing with Ferrari Roma.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.internalNotes).toBe(
        'Private notes: Client is comparing with Ferrari Roma.',
      );
    });

    it('allows clearing notes with empty/whitespace string', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment1Id}/notes`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          internalNotes: '   ',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.internalNotes).toBeNull();
    });

    it('rejects notes exceeding 2000 characters with 400', async () => {
      const longNote = 'a'.repeat(2001);
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/admin/appointments/${testAppointment1Id}/notes`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          internalNotes: longNote,
        });

      expect(res.status).toBe(400);
    });

    it('returns 404 for non-existent appointment ID', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/v1/admin/appointments/99999999-9999-4999-8999-999999999999/notes')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          internalNotes: 'Valid notes',
        });

      expect(res.status).toBe(404);
    });
  });

  // =========================================================================
  // 6. Privacy & Backward Compatibility
  // =========================================================================
  describe('Privacy and Backward Compatibility', () => {
    it('preserves public appointment creation at POST /api/v1/appointments', async () => {
      const futureDate = new Date(Date.now() + 86400000 * 5).toISOString();

      const res = await request(app.getHttpServer()).post('/api/v1/appointments').send({
        customerName: 'Public Customer',
        email: 'public.customer@example.com',
        phone: '+1 555-9999',
        type: AppointmentType.TEST_DRIVE,
        appointmentDate: futureDate,
        timeSlot: '11:00 AM - 12:00 PM',
        notes: 'Customer special request',
        vehicleId: testVehicleId,
      });

      expect(res.status).toBe(201);
      expect(res.body.data.customerName).toBe('Public Customer');
      expect(res.body.data.status).toBe(AppointmentStatus.REQUESTED);
    });

    it('prevents mass assignment of administrative internalNotes in public appointment endpoint', async () => {
      const futureDate = new Date(Date.now() + 86400000 * 6).toISOString();

      const res = await request(app.getHttpServer()).post('/api/v1/appointments').send({
        customerName: 'Attacker Attempt',
        email: 'attacker@example.com',
        phone: '+1 555-8888',
        type: AppointmentType.TEST_DRIVE,
        appointmentDate: futureDate,
        timeSlot: '11:00 AM - 12:00 PM',
        internalNotes: 'HACKED_INTERNAL_NOTES', // not allowed in CreateAppointmentDto
      });

      // forbidNonWhitelisted triggers 400
      expect(res.status).toBe(400);
    });

    it('ensures public vehicle catalog details do not expose customer appointments', async () => {
      const res = await request(app.getHttpServer()).get(`/api/v1/vehicles/${testVehicleId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.appointments).toBeUndefined();
      expect(res.body.data.customerName).toBeUndefined();
    });
  });
});
