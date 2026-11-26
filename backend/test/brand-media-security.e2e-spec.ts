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
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../src/modules/auth/guards/owner.guard';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { LocalStorageService } from '../src/modules/media/storage/local-storage.service';

describe('Brand Publication & Media Security Consistency (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let storageService: LocalStorageService;
  let validOwnerToken = '';

  const testUploadsDir = path.resolve(process.cwd(), 'uploads_test_consistency');
  const vehiclesDir = path.resolve(testUploadsDir, 'vehicles');
  const brandsDir = path.resolve(testUploadsDir, 'brands');

  // Test Entities
  const brandBugattiId = '11111111-aaaa-4111-8111-111111111111';
  const brandPaganiId = '22222222-bbbb-4222-8222-222222222222';

  const veh1Id = '33333333-cccc-4333-8333-333333333333';
  const veh2Id = '44444444-dddd-4444-8444-444444444444';
  const veh3Id = '55555555-eeee-4555-8555-555555555555';
  const veh4Id = '66666666-ffff-4666-8666-666666666666';

  const mockOwnerUser = {
    id: 'owner-uuid-consistency-1',
    email: 'owner@ztrmotors.com',
    role: 'OWNER',
    tokenVersion: 1,
  };

  const mockBrands = [
    {
      id: brandBugattiId,
      name: 'Bugatti',
      slug: 'bugatti',
      country: 'France',
      description: 'French manufacturer of hypercars',
      logoUrl: '/uploads/brands/bugatti-logo.webp',
      isPublished: true, // PUBLISHED BRAND
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: brandPaganiId,
      name: 'Pagani',
      slug: 'pagani',
      country: 'Italy',
      description: 'Italian atelier of hypercars',
      logoUrl: '/uploads/brands/pagani-logo.webp',
      isPublished: false, // DRAFT BRAND
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockVehicles = [
    {
      id: veh1Id,
      brandId: brandBugattiId,
      model: 'Chiron Super Sport',
      isPublished: true, // Published vehicle + Published brand
    },
    {
      id: veh2Id,
      brandId: brandBugattiId,
      model: 'Bolide Track Edition',
      isPublished: false, // Draft vehicle + Published brand
    },
    {
      id: veh3Id,
      brandId: brandPaganiId,
      model: 'Huayra Roadster BC',
      isPublished: true, // Published vehicle + Draft brand
    },
    {
      id: veh4Id,
      brandId: brandPaganiId,
      model: 'Utopia Prototype',
      isPublished: false, // Draft vehicle + Draft brand
    },
  ];

  const mockImages = [
    {
      id: 'img-1',
      vehicleId: veh1Id,
      url: '/uploads/vehicles/veh1-pub.webp',
      filename: 'veh1-pub.webp',
    },
    {
      id: 'img-2',
      vehicleId: veh2Id,
      url: '/uploads/vehicles/veh2-draft.webp',
      filename: 'veh2-draft.webp',
    },
    {
      id: 'img-3',
      vehicleId: veh3Id,
      url: '/uploads/vehicles/veh3-draft-brand.webp',
      filename: 'veh3-draft-brand.webp',
    },
    {
      id: 'img-4',
      vehicleId: veh4Id,
      url: '/uploads/vehicles/veh4-both-draft.webp',
      filename: 'veh4-both-draft.webp',
    },
  ];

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
    brand: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = mockBrands.find((b) => {
          if (where?.id && b.id !== where.id) return false;
          if (where?.slug && b.slug !== where.slug) return false;
          if (where?.logoUrl?.contains && !b.logoUrl?.includes(where.logoUrl.contains))
            return false;
          if (where?.isPublished !== undefined && b.isPublished !== where.isPublished) return false;
          return true;
        });
        return Promise.resolve(found || null);
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const found = mockBrands.find((b) => b.id === where.id || b.slug === where.slug);
        return Promise.resolve(found ? { ...found, _count: { vehicles: 0 } } : null);
      }),
      findMany: jest.fn().mockImplementation(() => Promise.resolve(mockBrands)),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const found = mockBrands.find((b) => b.id === where.id);
        if (found) {
          Object.assign(found, data, { updatedAt: new Date() });
          return Promise.resolve({ ...found, _count: { vehicles: 0 } });
        }
        return Promise.resolve(null);
      }),
    },
    vehicle: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const found = mockVehicles.find((v) => v.id === where.id);
        return Promise.resolve(found || null);
      }),
    },
    vehicleImage: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = mockImages.find((img) => {
          if (where?.filename && img.filename !== where.filename) return false;
          if (where?.url?.contains && !img.url.includes(where.url.contains)) return false;
          return true;
        });
        if (found) {
          const vehicle = mockVehicles.find((v) => v.id === found.vehicleId);
          const brand = vehicle ? mockBrands.find((b) => b.id === vehicle.brandId) : null;
          return Promise.resolve({
            ...found,
            vehicle: vehicle
              ? {
                  id: vehicle.id,
                  isPublished: vehicle.isPublished,
                  brand: brand ? { id: brand.id, isPublished: brand.isPublished } : null,
                }
              : null,
          });
        }
        return Promise.resolve(null);
      }),
    },
  };

  beforeAll(async () => {
    // Setup test file directories and write dummy images
    fs.mkdirSync(vehiclesDir, { recursive: true });
    fs.mkdirSync(brandsDir, { recursive: true });

    const dummyWebp = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 4,
        background: { r: 218, g: 41, b: 28, alpha: 1 },
      },
    })
      .webp()
      .toBuffer();

    fs.writeFileSync(path.resolve(vehiclesDir, 'veh1-pub.webp'), dummyWebp);
    fs.writeFileSync(path.resolve(vehiclesDir, 'veh2-draft.webp'), dummyWebp);
    fs.writeFileSync(path.resolve(vehiclesDir, 'veh3-draft-brand.webp'), dummyWebp);
    fs.writeFileSync(path.resolve(vehiclesDir, 'veh4-both-draft.webp'), dummyWebp);
    fs.writeFileSync(path.resolve(brandsDir, 'bugatti-logo.webp'), dummyWebp);
    fs.writeFileSync(path.resolve(brandsDir, 'pagani-logo.webp'), dummyWebp);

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

    jwtService = moduleFixture.get<JwtService>(JwtService);
    storageService = moduleFixture.get<LocalStorageService>(LocalStorageService);
    const configService = moduleFixture.get<ConfigService>(ConfigService);

    // Override storage root to test upload folder
    jest.spyOn(storageService, 'getStorageRoot').mockReturnValue(testUploadsDir);

    const secret = configService.get<string>('jwt.accessSecret');

    validOwnerToken = jwtService.sign(
      {
        sub: mockOwnerUser.id,
        email: mockOwnerUser.email,
        role: mockOwnerUser.role,
        tokenVersion: mockOwnerUser.tokenVersion,
      },
      { secret },
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (fs.existsSync(testUploadsDir)) {
      fs.rmSync(testUploadsDir, { recursive: true, force: true });
    }
  });

  // 1. Published vehicle + published brand: image is publicly accessible
  it('1. Published vehicle + published brand: image is publicly accessible without authentication', async () => {
    const res: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh1-pub.webp')
      .expect(200);

    expect(res.headers['cache-control']).toBe('public, no-cache, must-revalidate');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  // 2. Unpublished vehicle + published brand: image requires Owner authentication
  it('2. Unpublished vehicle + published brand: image requires Owner authentication', async () => {
    // Unauthenticated -> 403
    await request(app.getHttpServer()).get('/uploads/vehicles/veh2-draft.webp').expect(403);

    // Authenticated via cookie -> 200
    await request(app.getHttpServer())
      .get('/uploads/vehicles/veh2-draft.webp')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);

    // Authenticated via Authorization Bearer header -> 200
    await request(app.getHttpServer())
      .get('/uploads/vehicles/veh2-draft.webp')
      .set('Authorization', `Bearer ${validOwnerToken}`)
      .expect(200);
  });

  // 3. Published vehicle + unpublished brand: image requires Owner authentication
  it('3. Published vehicle + unpublished brand: image requires Owner authentication', async () => {
    // Unauthenticated -> 403 Forbidden even though vehicle.isPublished is true
    await request(app.getHttpServer()).get('/uploads/vehicles/veh3-draft-brand.webp').expect(403);

    // Authenticated Owner -> 200 OK
    await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);
  });

  // 4. Unpublished vehicle + unpublished brand: image requires Owner authentication
  it('4. Unpublished vehicle + unpublished brand: image requires Owner authentication', async () => {
    // Unauthenticated -> 403 Forbidden
    await request(app.getHttpServer()).get('/uploads/vehicles/veh4-both-draft.webp').expect(403);

    // Authenticated Owner -> 200 OK
    await request(app.getHttpServer())
      .get('/uploads/vehicles/veh4-both-draft.webp')
      .set('Authorization', `Bearer ${validOwnerToken}`)
      .expect(200);
  });

  // 5. Unpublished brand logo: public access denied
  it('5. Unpublished brand logo: public access denied with 403 Forbidden', async () => {
    // Public unauthenticated -> 403
    await request(app.getHttpServer()).get('/uploads/brands/pagani-logo.webp').expect(403);

    // Query-string token is prohibited -> 403 Forbidden
    await request(app.getHttpServer())
      .get(`/uploads/brands/pagani-logo.webp?token=${validOwnerToken}`)
      .expect(403);

    // Authenticated Owner via cookie -> 200 OK
    await request(app.getHttpServer())
      .get('/uploads/brands/pagani-logo.webp')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);

    // Authenticated Owner via Bearer header -> 200 OK
    await request(app.getHttpServer())
      .get('/uploads/brands/pagani-logo.webp')
      .set('Authorization', `Bearer ${validOwnerToken}`)
      .expect(200);
  });

  // 6. Published brand logo: public access allowed
  it('6. Published brand logo: public access allowed with 200 OK and public cache', async () => {
    const res: Response = await request(app.getHttpServer())
      .get('/uploads/brands/bugatti-logo.webp')
      .expect(200);

    expect(res.headers['access-control-allow-origin']).toBe('*');
    expect(res.headers['cache-control']).toBe('public, no-cache, must-revalidate');
  });

  // 7. Publishing a brand restores public access to eligible published vehicle images
  it('7. Publishing a brand restores public access to eligible published vehicle images', async () => {
    // Before publishing Pagani: veh3 is 403 unauthenticated
    await request(app.getHttpServer()).get('/uploads/vehicles/veh3-draft-brand.webp').expect(403);

    // Publish Pagani brand
    const patchRes: Response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${brandPaganiId}/publish`)
      .send({ isPublished: true })
      .expect(200);

    expect(patchRes.body.data.isPublished).toBe(true);

    // Veh3 has vehicle.isPublished: true -> Now becomes publicly accessible!
    await request(app.getHttpServer()).get('/uploads/vehicles/veh3-draft-brand.webp').expect(200);

    // Pagani logo also becomes publicly accessible!
    await request(app.getHttpServer()).get('/uploads/brands/pagani-logo.webp').expect(200);

    // Veh4 is still a draft vehicle -> remains 403 protected!
    await request(app.getHttpServer()).get('/uploads/vehicles/veh4-both-draft.webp').expect(403);
  });

  // 8. Unpublishing a brand immediately protects its vehicle images and logo
  it('8. Unpublishing a brand immediately protects its vehicle images and logo', async () => {
    // Before unpublishing Bugatti: veh1 image is publicly accessible (200)
    await request(app.getHttpServer()).get('/uploads/vehicles/veh1-pub.webp').expect(200);

    // Unpublish Bugatti brand
    const patchRes: Response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${brandBugattiId}/publish`)
      .send({ isPublished: false })
      .expect(200);

    expect(patchRes.body.data.isPublished).toBe(false);

    // veh1 image is now immediately blocked for public unauthenticated access
    await request(app.getHttpServer()).get('/uploads/vehicles/veh1-pub.webp').expect(403);

    // Bugatti logo is also immediately blocked for public unauthenticated access
    await request(app.getHttpServer()).get('/uploads/brands/bugatti-logo.webp').expect(403);

    // Owner can still access via authenticated session, receiving private, no-store cache headers
    const authVehRes: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh1-pub.webp')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);
    expect(authVehRes.headers['cache-control']).toBe(
      'private, no-cache, no-store, must-revalidate',
    );

    const authLogoRes: Response = await request(app.getHttpServer())
      .get('/uploads/brands/bugatti-logo.webp')
      .set('Authorization', `Bearer ${validOwnerToken}`)
      .expect(200);
    expect(authLogoRes.headers['cache-control']).toBe(
      'private, no-cache, no-store, must-revalidate',
    );
  });

  // 9. Conditional revalidation: Published assets respond with 304 Not Modified when ETag or Last-Modified matches
  it('9. Conditional revalidation: Published assets respond with 304 Not Modified when ETag or Last-Modified matches', async () => {
    // Pagani is currently published (from test 7), so veh3 is public
    const initialVehRes: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .expect(200);

    const vehEtag = initialVehRes.headers['etag'];
    const vehLastModified = initialVehRes.headers['last-modified'];

    expect(initialVehRes.headers['cache-control']).toBe('public, no-cache, must-revalidate');

    // If ETag is provided by Express, verify conditional request returns 304
    if (vehEtag) {
      await request(app.getHttpServer())
        .get('/uploads/vehicles/veh3-draft-brand.webp')
        .set('If-None-Match', vehEtag)
        .expect(304);
    }

    if (vehLastModified) {
      await request(app.getHttpServer())
        .get('/uploads/vehicles/veh3-draft-brand.webp')
        .set('If-Modified-Since', vehLastModified)
        .expect(304);
    }

    // Published brand logo conditional request
    const initialLogoRes: Response = await request(app.getHttpServer())
      .get('/uploads/brands/pagani-logo.webp')
      .expect(200);

    const logoEtag = initialLogoRes.headers['etag'];
    expect(initialLogoRes.headers['cache-control']).toBe('public, no-cache, must-revalidate');

    if (logoEtag) {
      await request(app.getHttpServer())
        .get('/uploads/brands/pagani-logo.webp')
        .set('If-None-Match', logoEtag)
        .expect(304);
    }
  });

  // 10. Publication revocation overrides conditional headers: Subsequent conditional requests receive 403 Forbidden, NEVER 304
  it('10. Publication revocation overrides conditional headers: Subsequent conditional requests receive 403 Forbidden, NEVER 304', async () => {
    // 1. Get initial 200 and ETag for published Pagani vehicle image and logo
    const initialVehRes: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .expect(200);
    const vehEtag = initialVehRes.headers['etag'];

    const initialLogoRes: Response = await request(app.getHttpServer())
      .get('/uploads/brands/pagani-logo.webp')
      .expect(200);
    const logoEtag = initialLogoRes.headers['etag'];

    // 2. Unpublish Pagani brand
    const patchRes: Response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/brands/${brandPaganiId}/publish`)
      .send({ isPublished: false })
      .expect(200);
    expect(patchRes.body.data.isPublished).toBe(false);

    const getResponseText = (res: Response) => {
      if (Buffer.isBuffer(res.body)) return res.body.toString('utf-8');
      if (res.text) return res.text;
      return JSON.stringify(res.body);
    };

    // 3. Client sends conditional request with valid cached ETag -> MUST receive 403 Forbidden, NOT 304
    const conditionalVehRes: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .set('If-None-Match', vehEtag || '"dummy-etag"')
      .expect(403);
    expect(getResponseText(conditionalVehRes)).toContain('Access denied: unpublished');

    const conditionalLogoRes: Response = await request(app.getHttpServer())
      .get('/uploads/brands/pagani-logo.webp')
      .set('If-None-Match', logoEtag || '"dummy-etag"')
      .expect(403);
    expect(getResponseText(conditionalLogoRes)).toContain('Access denied: unpublished');

    // 4. Client sends conditional request with If-Modified-Since -> MUST receive 403 Forbidden, NOT 304
    await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .set('If-Modified-Since', new Date().toUTCString())
      .expect(403);

    // 5. Query string token bypass attempt -> Still 403 Forbidden
    await request(app.getHttpServer())
      .get(`/uploads/vehicles/veh3-draft-brand.webp?token=${validOwnerToken}`)
      .set('If-None-Match', vehEtag || '"dummy-etag"')
      .expect(403);

    // 6. Authenticated owner can access the unpublished asset with private cache header
    const authOwnerRes: Response = await request(app.getHttpServer())
      .get('/uploads/vehicles/veh3-draft-brand.webp')
      .set('Cookie', [`access_token=${validOwnerToken}`])
      .expect(200);
    expect(authOwnerRes.headers['cache-control']).toBe(
      'private, no-cache, no-store, must-revalidate',
    );
  });
});
