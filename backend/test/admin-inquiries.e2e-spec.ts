import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Response } from 'supertest';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import cookieParser from 'cookie-parser';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { InquiryStatus } from '@prisma/client';

describe('Admin Inquiries Management API (e2e)', () => {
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
    images: [],
  };

  const testInquiry1Id = '11111111-1111-4111-8111-111111111111';
  const testInquiry2Id = '22222222-2222-4222-8222-222222222222';

  const mockInquiries = [
    {
      id: testInquiry1Id,
      customerName: 'Alexander Wright',
      email: 'alexander@example.com',
      phone: '+1 555-0101',
      message: 'I am interested in placing an order for the 911 GT3 RS.',
      preferredContactMethod: 'EMAIL',
      status: InquiryStatus.PENDING,
      notes: null as string | null,
      vehicleId: testVehicleId,
      vehicle: mockVehicle,
      createdAt: new Date('2026-05-10T12:00:00Z'),
      updatedAt: new Date('2026-05-10T12:00:00Z'),
    },
    {
      id: testInquiry2Id,
      customerName: 'Sarah Jenkins',
      email: 'sarah@example.com',
      phone: '+1 555-0102',
      message: 'Looking for showroom consultation on luxury SUVs.',
      preferredContactMethod: 'PHONE',
      status: InquiryStatus.CONTACTED,
      notes: 'Initial phone call completed; waiting on customer schedule',
      vehicleId: null as string | null,
      vehicle: null,
      createdAt: new Date('2026-05-15T14:30:00Z'),
      updatedAt: new Date('2026-05-15T15:00:00Z'),
    },
  ];

  const mockOwnerUser = {
    id: 'owner-uuid-inq-1',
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
    inquiry: {
      findMany: jest.fn().mockImplementation(({ where, skip = 0, take = 10, orderBy }) => {
        let list = [...mockInquiries];

        if (where?.status) {
          list = list.filter((inq) => inq.status === where.status);
        }

        if (where?.vehicleId) {
          list = list.filter((inq) => inq.vehicleId === where.vehicleId);
        }

        if (where?.OR) {
          list = list.filter((inq) =>
            where.OR.some(
              (clause: {
                customerName?: { contains: string };
                email?: { contains: string };
                phone?: { contains: string };
              }) => {
                if (
                  clause.customerName &&
                  inq.customerName
                    .toLowerCase()
                    .includes(clause.customerName.contains.toLowerCase())
                ) {
                  return true;
                }
                if (
                  clause.email &&
                  inq.email.toLowerCase().includes(clause.email.contains.toLowerCase())
                ) {
                  return true;
                }
                if (clause.phone && inq.phone.includes(clause.phone.contains)) {
                  return true;
                }
                return false;
              },
            ),
          );
        }

        if (where?.createdAt) {
          if (where.createdAt.gte) {
            list = list.filter((inq) => inq.createdAt >= where.createdAt.gte);
          }
          if (where.createdAt.lte) {
            list = list.filter((inq) => inq.createdAt <= where.createdAt.lte);
          }
        }

        // Apply sorting
        if (orderBy?.customerName) {
          list.sort((a, b) =>
            orderBy.customerName === 'asc'
              ? a.customerName.localeCompare(b.customerName)
              : b.customerName.localeCompare(a.customerName),
          );
        } else if (orderBy?.createdAt) {
          list.sort((a, b) =>
            orderBy.createdAt === 'asc'
              ? a.createdAt.getTime() - b.createdAt.getTime()
              : b.createdAt.getTime() - a.createdAt.getTime(),
          );
        }

        return Promise.resolve(list.slice(skip, skip + take));
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        let list = [...mockInquiries];
        if (where?.status) list = list.filter((inq) => inq.status === where.status);
        if (where?.vehicleId) list = list.filter((inq) => inq.vehicleId === where.vehicleId);
        return Promise.resolve(list.length);
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const found = mockInquiries.find((inq) => inq.id === where.id);
        return Promise.resolve(found ? { ...found } : null);
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const created = {
          id: 'new-inq-uuid-' + Date.now(),
          ...data,
          status: data.status || InquiryStatus.PENDING,
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          vehicle: data.vehicleId === testVehicleId ? mockVehicle : null,
        };
        mockInquiries.push(created);
        return Promise.resolve(created);
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const inq = mockInquiries.find((item) => item.id === where.id);
        if (!inq) return Promise.resolve(null);
        Object.assign(inq, data, { updatedAt: new Date() });
        return Promise.resolve({ ...inq, vehicle: inq.vehicleId ? mockVehicle : null });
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
    app.setGlobalPrefix('api/v1', {
      exclude: ['uploads/(.*)'],
    });
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    jwtService = app.get<JwtService>(JwtService);
    configService = app.get<ConfigService>(ConfigService);

    const secret =
      configService.get<string>('jwt.accessSecret') ||
      process.env.JWT_ACCESS_SECRET ||
      'fallback-secret-for-jwt-testing';

    ownerToken = jwtService.sign(
      {
        sub: mockOwnerUser.id,
        email: mockOwnerUser.email,
        role: mockOwnerUser.role,
        tokenVersion: mockOwnerUser.tokenVersion,
      },
      { secret },
    );

    nonOwnerToken = jwtService.sign(
      {
        sub: mockRegularUser.id,
        email: mockRegularUser.email,
        role: mockRegularUser.role,
        tokenVersion: mockRegularUser.tokenVersion,
      },
      { secret },
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // 1. Authentication and Authorization Guard Verification
  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated GET /api/v1/admin/inquiries with 401 Unauthorized', async () => {
      await request(app.getHttpServer()).get('/api/v1/admin/inquiries').expect(401);
    });

    it('rejects non-owner GET /api/v1/admin/inquiries with 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries')
        .set('Authorization', `Bearer ${nonOwnerToken}`)
        .expect(403);
    });

    it('allows authenticated owner access via Authorization Bearer header', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
    });

    it('allows authenticated owner access via HTTP-only access_token cookie', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries')
        .set('Cookie', [`access_token=${ownerToken}`])
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
    });
  });

  // 2. Listing, Search, Filter, Sort, Pagination
  describe('Listing & Filtering', () => {
    it('returns paginated inquiries with meta envelope', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries?page=1&limit=10')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
      expect(res.body.data.meta).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 10,
        }),
      );
    });

    it('filters inquiries by search term (name, email, or phone)', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries?search=alexander')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].customerName).toBe('Alexander Wright');
    });

    it('filters inquiries by status', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries?status=CONTACTED')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].status).toBe(InquiryStatus.CONTACTED);
    });

    it('filters inquiries by vehicleId', async () => {
      const res: Response = await request(app.getHttpServer())
        .get(`/api/v1/admin/inquiries?vehicleId=${testVehicleId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].vehicleId).toBe(testVehicleId);
    });

    it('filters inquiries by date range', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries?startDate=2026-05-01&endDate=2026-05-12')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].customerName).toBe('Alexander Wright');
    });

    it('rejects invalid date range (startDate > endDate) with 400 Bad Request', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries?startDate=2026-05-20&endDate=2026-05-10')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(400);
    });
  });

  // 3. Single Inquiry Details
  describe('GET /api/v1/admin/inquiries/:id', () => {
    it('returns full inquiry details with associated vehicle and brand', async () => {
      const res: Response = await request(app.getHttpServer())
        .get(`/api/v1/admin/inquiries/${testInquiry1Id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.data.id).toBe(testInquiry1Id);
      expect(res.body.data.customerName).toBe('Alexander Wright');
      expect(res.body.data.email).toBe('alexander@example.com');
      expect(res.body.data.vehicle).toBeDefined();
      expect(res.body.data.vehicle.model).toBe('911 GT3 RS');
    });

    it('returns 404 Not Found for non-existent inquiry UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries/99999999-9999-4999-8999-999999999999')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    });

    it('returns 400 Bad Request for malformed non-UUID id', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/inquiries/not-a-uuid')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(400);
    });
  });

  // 4. Status Update and Lifecycle Transitions
  describe('PATCH /api/v1/admin/inquiries/:id/status', () => {
    it('updates status from PENDING to CONTACTED with optional follow-up notes', async () => {
      const res: Response = await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry1Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: InquiryStatus.CONTACTED,
          notes: 'Reached out to Alexander via email with spec sheet',
        })
        .expect(200);

      expect(res.body.data.status).toBe(InquiryStatus.CONTACTED);
      expect(res.body.data.notes).toBe('Reached out to Alexander via email with spec sheet');
    });

    it('progresses status from CONTACTED to IN_PROGRESS', async () => {
      const res: Response = await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry1Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: InquiryStatus.IN_PROGRESS,
        })
        .expect(200);

      expect(res.body.data.status).toBe(InquiryStatus.IN_PROGRESS);
    });

    it('rejects invalid status value with 400 Bad Request', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry1Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'INVALID_STATUS_CODE',
        })
        .expect(400);
    });

    it('rejects forbidden status transition with 400 Bad Request', async () => {
      // Set status to CLOSED
      await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry2Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: InquiryStatus.CLOSED })
        .expect(200);

      // Transitioning directly from CLOSED to RESOLVED is forbidden
      const badRes: Response = await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry2Id}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: InquiryStatus.RESOLVED })
        .expect(400);

      const errText = badRes.body.error || badRes.body.message || JSON.stringify(badRes.body);
      expect(errText).toContain('Invalid status transition');
    });
  });

  // 5. Notes Update
  describe('PATCH /api/v1/admin/inquiries/:id/notes', () => {
    it('updates internal follow-up notes for showroom staff', async () => {
      const res: Response = await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry1Id}/notes`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          notes: 'Customer confirmed deposit will be wired on Monday.',
        })
        .expect(200);

      expect(res.body.data.notes).toBe('Customer confirmed deposit will be wired on Monday.');
    });

    it('rejects empty notes payload with 400 Bad Request', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/admin/inquiries/${testInquiry1Id}/notes`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({})
        .expect(400);
    });
  });

  // 6. Public Inquiries API Compatibility & Data Isolation
  describe('Public API Contract & Data Isolation', () => {
    it('public POST /api/v1/inquiries creates an inquiry with default PENDING status', async () => {
      const res: Response = await request(app.getHttpServer())
        .post('/api/v1/inquiries')
        .send({
          customerName: 'Marcus Vance',
          email: 'marcus@example.com',
          phone: '+1 555-0303',
          message: 'Interested in test driving the GT3 RS',
          vehicleId: testVehicleId,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.status).toBe(InquiryStatus.PENDING);
    });

    it('public POST /api/v1/inquiries does not accept internal admin fields (notes mass assignment prevented)', async () => {
      const res: Response = await request(app.getHttpServer())
        .post('/api/v1/inquiries')
        .send({
          customerName: 'Marcus Vance',
          email: 'marcus@example.com',
          phone: '+1 555-0303',
          message: 'Interested in test driving the GT3 RS',
          vehicleId: testVehicleId,
          notes: 'HACKED_INTERNAL_NOTE',
          status: InquiryStatus.RESOLVED,
        })
        .expect(201);

      // Whitelist validation pipe and explicit service fields prevent notes & status tampering
      expect(res.body.data.status).toBe(InquiryStatus.PENDING);
      expect(res.body.data.notes).not.toBe('HACKED_INTERNAL_NOTE');
    });

    it('public catalog endpoints never expose customer contact inquiries', async () => {
      const res: Response = await request(app.getHttpServer())
        .get(`/api/v1/vehicles/${testVehicleId}`)
        .expect(200);

      expect(res.body.data.inquiries).toBeUndefined();
      expect(res.body.data.customerName).toBeUndefined();
      expect(res.body.data.phone).toBeUndefined();
    });
  });
});
