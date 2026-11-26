import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Response } from 'supertest';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import * as path from 'path';
import * as fs from 'fs';
import cookieParser from 'cookie-parser';
import sharp from 'sharp';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { JwtAuthGuard } from './../src/modules/auth/guards/jwt-auth.guard';
import { OwnerGuard } from './../src/modules/auth/guards/owner.guard';
import { HttpExceptionFilter } from './../src/common/filters/http-exception.filter';
import { TransformInterceptor } from './../src/common/interceptors/transform.interceptor';
import { LocalStorageService } from './../src/modules/media/storage/local-storage.service';

describe('Media Upload, Sharp Processing, & Access Control (e2e)', () => {
  let app: INestApplication;
  const testVehicleId = '11111111-1111-4111-8111-111111111111'; // Valid UUID v4
  let uploadedImageUrl = '';
  let uploadedImageId = '';
  let storageService: LocalStorageService;
  let jwtService: JwtService;
  let validOwnerToken = '';

  const testUploadsDir = path.resolve(process.cwd(), 'uploads_test');

  const mockBrand = {
    id: 'brand-uuid-1',
    name: 'Porsche',
    isPublished: true,
  };

  const mockVehicle = {
    id: testVehicleId,
    model: 'Porsche 911 GT3 RS',
    isPublished: false, // Starts as DRAFT vehicle to verify private media security
    brand: mockBrand,
  };

  const mockOwnerUser = {
    id: 'owner-uuid-1',
    email: 'owner@ztrmotors.com',
    role: 'OWNER',
    tokenVersion: 1,
  };

  const storedImages: Array<Record<string, unknown>> = [];

  const mockPrisma = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    adminUser: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id === mockOwnerUser.id || where.email === mockOwnerUser.email) {
          return Promise.resolve(mockOwnerUser);
        }
        return Promise.resolve(null);
      }),
    },
    vehicle: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id === testVehicleId) return Promise.resolve(mockVehicle);
        return Promise.resolve(null);
      }),
    },
    vehicleImage: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = storedImages.find((img) => {
          if (where?.id && img.id !== where.id) return false;
          if (where?.vehicleId && img.vehicleId !== where.vehicleId) return false;
          if (where?.url?.contains && !String(img.url).includes(where.url.contains)) return false;
          return true;
        });
        if (found) {
          return Promise.resolve({
            ...found,
            vehicle: mockVehicle,
          });
        }
        return Promise.resolve(null);
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Promise.resolve(
          storedImages.filter((img) => !where?.vehicleId || img.vehicleId === where.vehicleId),
        );
      }),
      aggregate: jest.fn().mockResolvedValue({ _max: { sortOrder: null } }),
      create: jest.fn().mockImplementation(({ data }) => {
        const record = {
          id: '22222222-2222-4222-8222-222222222222',
          ...data,
          createdAt: new Date(),
        };
        storedImages.push(record);
        return Promise.resolve(record);
      }),
      delete: jest.fn().mockImplementation(({ where }) => {
        const idx = storedImages.findIndex((img) => img.id === where.id);
        if (idx !== -1) storedImages.splice(idx, 1);
        return Promise.resolve({ id: where.id });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const img = storedImages.find((i) => i.id === where.id);
        if (img) Object.assign(img, data);
        return Promise.resolve(img);
      }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn().mockImplementation(async (arg) => {
      if (typeof arg === 'function') {
        return arg({
          ...mockPrisma,
          $queryRaw: jest.fn().mockResolvedValue([]),
        });
      }
      return Promise.all(arg);
    }),
  };

  beforeAll(async () => {
    // Ensure test directory exists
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

    storageService = moduleFixture.get<LocalStorageService>(LocalStorageService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    // Generate valid owner JWT
    validOwnerToken = jwtService.sign(
      {
        sub: mockOwnerUser.id,
        email: mockOwnerUser.email,
        role: 'OWNER',
        tokenVersion: 1,
      },
      { secret: 'ztr_jwt_dev_access_secret_do_not_use_in_prod' },
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
    // Cleanup test upload directory
    if (fs.existsSync(testUploadsDir)) {
      fs.rmSync(testUploadsDir, { recursive: true, force: true });
    }
  });

  it('1. Uploads valid JPEG, normalizes via Sharp, and sets primary image', async () => {
    const genuineJpeg = await sharp({
      create: {
        width: 100,
        height: 80,
        channels: 3,
        background: { r: 255, g: 0, b: 0 },
      },
    })
      .jpeg()
      .toBuffer();

    const res: Response = await request(app.getHttpServer())
      .post(`/api/v1/admin/vehicles/${testVehicleId}/images`)
      .attach('files', genuineJpeg, 'sample-gt3.jpg')
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    const uploaded = res.body.data[0];
    expect(uploaded.isPrimary).toBe(true);
    expect(uploaded.url).toContain('/uploads/vehicles/');
    expect(uploaded.url).toMatch(/\.jpg$/);

    uploadedImageUrl = uploaded.url;
    uploadedImageId = uploaded.id;
  });

  it('2. Blocks unauthenticated access to draft vehicle image with 403 Forbidden', async () => {
    const urlObj = new URL(uploadedImageUrl);
    const staticPath = urlObj.pathname; // /uploads/vehicles/uuid.jpg

    const res: Response = await request(app.getHttpServer()).get(staticPath).expect(403);

    expect(res.body.error).toMatch(/unpublished and owner authentication is required/i);
  });

  it('2b. Strictly rejects query-string token authentication on draft images with 403 Forbidden', async () => {
    const urlObj = new URL(uploadedImageUrl);
    const staticPath = urlObj.pathname;

    const res: Response = await request(app.getHttpServer())
      .get(`${staticPath}?token=${validOwnerToken}`)
      .expect(403);

    expect(res.body.error).toMatch(/URL query-string token authentication is prohibited/i);
  });

  it('3. Permits authenticated Owner to view draft vehicle image with 200 OK and trusted CORS credentials', async () => {
    const urlObj = new URL(uploadedImageUrl);
    const staticPath = urlObj.pathname;

    const res: Response = await request(app.getHttpServer())
      .get(staticPath)
      .set('Origin', 'http://localhost:3001')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);

    expect(res.headers['content-type']).toBe('image/jpeg');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers['cache-control']).toBe('private, no-cache, no-store, must-revalidate');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3001');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['vary']).toBe('Origin');

    const bodyBuf = Buffer.from(res.body);
    expect(bodyBuf[0]).toBe(0xff);
    expect(bodyBuf[1]).toBe(0xd8);
    expect(bodyBuf[2]).toBe(0xff);
  });

  it('3b. Does not allow credentials or reflect untrusted origins on draft vehicle images', async () => {
    const urlObj = new URL(uploadedImageUrl);
    const staticPath = urlObj.pathname;

    const res: Response = await request(app.getHttpServer())
      .get(staticPath)
      .set('Origin', 'http://untrusted-attacker.com')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('4. Allows unauthenticated access once vehicle is published with public caching', async () => {
    // Mark vehicle as published
    mockVehicle.isPublished = true;

    const urlObj = new URL(uploadedImageUrl);
    const staticPath = urlObj.pathname;

    const res: Response = await request(app.getHttpServer()).get(staticPath).expect(200);

    expect(res.headers['cache-control']).toBe('public, no-cache, must-revalidate');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });

  it('5. Rejects SVG uploads with 400 Bad Request', async () => {
    const svgContent = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>',
    );

    const res: Response = await request(app.getHttpServer())
      .post(`/api/v1/admin/vehicles/${testVehicleId}/images`)
      .attach('files', svgContent, 'danger.svg')
      .expect(400);

    expect(res.body.error).toMatch(/SVG images are strictly prohibited/i);
  });

  it('6. Rejects disguised executable files with 400 Bad Request', async () => {
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);

    const res: Response = await request(app.getHttpServer())
      .post(`/api/v1/admin/vehicles/${testVehicleId}/images`)
      .attach('files', exeBuffer, 'trojan.jpg')
      .expect(400);

    expect(res.body.error).toMatch(/Executable binary files are strictly prohibited/i);
  });

  it('7. Rejects corrupted or truncated image streams with 400 Bad Request', async () => {
    // Valid JPEG header bytes followed by corrupted truncation
    const corruptedBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

    const res: Response = await request(app.getHttpServer())
      .post(`/api/v1/admin/vehicles/${testVehicleId}/images`)
      .attach('files', corruptedBuffer, 'corrupted.jpg')
      .expect(400);

    expect(res.body.error).toMatch(/Corrupted or malformed image payload/i);
  });

  it('8. Deletes image via DELETE endpoint and safely unlinks physical file from storage', async () => {
    // Verify file exists on disk prior to deletion
    const urlObj = new URL(uploadedImageUrl);
    const relativePart = urlObj.pathname.replace(/^\/uploads\//, '');
    const diskPath = path.resolve(storageService.getStorageRoot(), relativePart);
    expect(fs.existsSync(diskPath)).toBe(true);

    // Call DELETE endpoint
    const res: Response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/vehicles/${testVehicleId}/images/${uploadedImageId}`)
      .expect(200);

    expect(res.body.success).toBe(true);

    // Assert physical file has been unlinked from disk
    expect(fs.existsSync(diskPath)).toBe(false);
  });
});
