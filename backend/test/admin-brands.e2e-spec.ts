import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Response } from 'supertest';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import * as path from 'path';
import * as fs from 'fs';
import cookieParser from 'cookie-parser';
import sharp from 'sharp';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../src/modules/auth/guards/owner.guard';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

describe('Admin Brands Management API & Visibility (e2e)', () => {
  let app: INestApplication;

  const testUploadsDir = path.resolve(process.cwd(), 'uploads_test_brands');

  // Test In-Memory Database store for brands & vehicles
  const testBrandId = '33333333-3333-4333-8333-333333333333';
  const testBrandId2 = '44444444-4444-4444-8444-444444444444';
  const testVehicleId = '55555555-5555-4555-8555-555555555555';

  const mockBrands = [
    {
      id: testBrandId,
      name: 'Bugatti',
      slug: 'bugatti',
      country: 'France',
      description: 'French manufacturer of high-performance hypercars',
      logoUrl: null as string | null,
      isPublished: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: testBrandId2,
      name: 'Pagani',
      slug: 'pagani',
      country: 'Italy',
      description: 'Italian manufacturer of carbon-titanium hypercars',
      logoUrl: null as string | null,
      isPublished: false, // DRAFT BRAND
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockVehicles = [
    {
      id: testVehicleId,
      brandId: testBrandId, // Linked to Bugatti
      model: 'Chiron Super Sport',
      trim: '300+',
      year: 2024,
      price: '3900000',
      isPriceOnRequest: false,
      currency: 'USD',
      mileage: 50,
      mileageUnit: 'km',
      bodyType: 'COUPE',
      fuelType: 'PETROL',
      transmission: 'DUAL_CLUTCH',
      exteriorColor: 'Black / French Racing Blue',
      interiorColor: 'Beluga Black',
      status: 'AVAILABLE',
      isPublished: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      images: [],
    },
  ];

  const mockPrisma = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    brand: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        let list = [...mockBrands];
        if (where?.isPublished !== undefined) {
          list = list.filter((b) => b.isPublished === where.isPublished);
        }
        if (where?.OR) {
          list = list.filter((b) =>
            where.OR.some(
              (clause: { name?: { contains: string }; country?: { contains: string } }) => {
                if (
                  clause.name &&
                  b.name.toLowerCase().includes(clause.name.contains.toLowerCase())
                ) {
                  return true;
                }
                if (
                  clause.country &&
                  b.country.toLowerCase().includes(clause.country.contains.toLowerCase())
                ) {
                  return true;
                }
                return false;
              },
            ),
          );
        }
        return Promise.resolve(
          list.map((b) => ({
            ...b,
            _count: {
              vehicles: mockVehicles.filter((v) => v.brandId === b.id).length,
            },
          })),
        );
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const found = mockBrands.find((b) => b.id === where.id || b.slug === where.slug);
        if (found) {
          return Promise.resolve({
            ...found,
            _count: {
              vehicles: mockVehicles.filter((v) => v.brandId === found.id).length,
            },
          });
        }
        return Promise.resolve(null);
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = mockBrands.find(
          (b) =>
            (!where?.id?.not || b.id !== where.id.not) &&
            (!where?.name || b.name.toLowerCase() === where.name.equals?.toLowerCase()) &&
            (!where?.slug || b.slug === where.slug) &&
            (where?.isPublished === undefined || b.isPublished === where.isPublished),
        );
        if (found) {
          return Promise.resolve({
            ...found,
            vehicles: mockVehicles.filter((v) => v.brandId === found.id && v.isPublished),
            _count: {
              vehicles: mockVehicles.filter((v) => v.brandId === found.id).length,
            },
          });
        }
        return Promise.resolve(null);
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        let list = [...mockBrands];
        if (where?.isPublished !== undefined) {
          list = list.filter((b) => b.isPublished === where.isPublished);
        }
        return Promise.resolve(list.length);
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const newBrand = {
          id: `brand-${Date.now()}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockBrands.push(newBrand);
        return Promise.resolve({
          ...newBrand,
          _count: { vehicles: 0 },
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const brand = mockBrands.find((b) => b.id === where.id);
        if (brand) {
          Object.assign(brand, data, { updatedAt: new Date() });
          return Promise.resolve({
            ...brand,
            _count: {
              vehicles: mockVehicles.filter((v) => v.brandId === brand.id).length,
            },
          });
        }
        return Promise.resolve(null);
      }),
      delete: jest.fn().mockImplementation(({ where }) => {
        const idx = mockBrands.findIndex((b) => b.id === where.id);
        if (idx !== -1) {
          const deleted = mockBrands.splice(idx, 1)[0];
          return Promise.resolve(deleted);
        }
        return Promise.resolve(null);
      }),
    },
    vehicle: {
      count: jest.fn().mockImplementation(({ where }) => {
        if (where?.brandId) {
          return Promise.resolve(mockVehicles.filter((v) => v.brandId === where.brandId).length);
        }
        if (where?.brand?.isPublished !== undefined) {
          return Promise.resolve(
            mockVehicles.filter((v) => {
              const b = mockBrands.find((brand) => brand.id === v.brandId);
              return b && b.isPublished === where.brand.isPublished && v.isPublished;
            }).length,
          );
        }
        return Promise.resolve(mockVehicles.length);
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        const matching = mockVehicles.filter((v) => {
          if (where?.isPublished && !v.isPublished) return false;
          if (where?.brand?.isPublished) {
            const b = mockBrands.find((brand) => brand.id === v.brandId);
            if (!b || !b.isPublished) return false;
          }
          return true;
        });
        return Promise.resolve(
          matching.map((v) => ({
            ...v,
            brand: mockBrands.find((b) => b.id === v.brandId),
          })),
        );
      }),
    },
  };

  beforeAll(async () => {
    if (!fs.existsSync(testUploadsDir)) {
      fs.mkdirSync(testUploadsDir, { recursive: true });
    }

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1', {
      exclude: ['uploads/(.*)'],
    });
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (fs.existsSync(testUploadsDir)) {
      fs.rmSync(testUploadsDir, { recursive: true, force: true });
    }
  });

  it('1. GET /api/v1/admin/brands returns paginated brand listing with vehicle counts', async () => {
    const res: Response = await request(app.getHttpServer())
      .get('/api/v1/admin/brands?page=1&limit=10')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toBeDefined();
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.meta).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 10,
      }),
    );
  });

  it('2. POST /api/v1/admin/brands creates a new brand and enforces auto-slug', async () => {
    const res: Response = await request(app.getHttpServer())
      .post('/api/v1/admin/brands')
      .send({
        name: 'Koenigsegg',
        country: 'Sweden',
        description: 'Swedish hypercar manufacturer',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Koenigsegg');
    expect(res.body.data.slug).toBe('koenigsegg');
    expect(res.body.data.country).toBe('Sweden');
  });

  it('3. POST /api/v1/admin/brands rejects duplicate brand name with 409 Conflict', async () => {
    const res: Response = await request(app.getHttpServer())
      .post('/api/v1/admin/brands')
      .send({
        name: 'Bugatti',
        country: 'France',
      })
      .expect(409);

    expect(res.body.error).toMatch(/already exists/i);
  });

  it('4. PATCH /api/v1/admin/brands/:id updates brand profile information', async () => {
    const res: Response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${testBrandId}`)
      .send({
        country: 'France / Germany',
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.country).toBe('France / Germany');
  });

  it('5. PATCH /api/v1/admin/brands/:id/publish unpublishes brand and hides it from public API', async () => {
    // Unpublish Bugatti
    const res: Response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${testBrandId}/publish`)
      .send({ isPublished: false })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.isPublished).toBe(false);

    // Verify public brands API hides unpublished Bugatti
    const publicRes: Response = await request(app.getHttpServer())
      .get('/api/v1/brands')
      .expect(200);

    const publicBrands = publicRes.body.data;
    const bugattiInPublic = publicBrands.find((b: { id: string }) => b.id === testBrandId);
    expect(bugattiInPublic).toBeUndefined();

    // Re-publish Bugatti
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${testBrandId}/publish`)
      .send({ isPublished: true })
      .expect(200);
  });

  it('6. DELETE /api/v1/admin/brands/:id returns 409 Conflict if brand has vehicles', async () => {
    // Attempt to delete Bugatti (which has Chiron associated)
    const res: Response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/brands/${testBrandId}`)
      .expect(409);

    expect(res.body.error).toMatch(/Cannot delete brand .* associated vehicle/i);
  });

  it('7. DELETE /api/v1/admin/brands/:id succeeds if brand has zero vehicles', async () => {
    // Pagani has 0 vehicles in our mock data
    const res: Response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/brands/${testBrandId2}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(testBrandId2);
  });

  it('8. POST /api/v1/admin/brands/:id/logo uploads and replaces brand logo', async () => {
    const validPng = await sharp({
      create: {
        width: 120,
        height: 60,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const res: Response = await request(app.getHttpServer())
      .post(`/api/v1/admin/brands/${testBrandId}/logo`)
      .attach('file', validPng, 'bugatti-emblem.png')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.logoUrl).toContain('/uploads/brands/');
    expect(res.body.data.logoUrl).toMatch(/\.png$/);
  });
});
