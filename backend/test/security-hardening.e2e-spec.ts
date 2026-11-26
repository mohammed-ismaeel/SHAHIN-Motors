import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Response } from 'supertest';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

describe('Security Hardening & Defense-in-Depth (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const mockAdminUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'owner@ztrmotors.com',
    passwordHash: bcrypt.hashSync('Password123!', 10),
    name: 'Showroom Owner',
    role: 'OWNER',
    tokenVersion: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrisma = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    isHealthy: jest.fn().mockResolvedValue(true),
    adminUser: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (!where) return Promise.resolve(null);
        if (where.email && where.email.toLowerCase() === mockAdminUser.email.toLowerCase()) {
          return Promise.resolve(mockAdminUser);
        }
        if (where.id && where.id === mockAdminUser.id) {
          return Promise.resolve(mockAdminUser);
        }
        return Promise.resolve(null);
      }),
      update: jest.fn().mockImplementation(({ data }) => {
        if (data?.tokenVersion?.increment) {
          mockAdminUser.tokenVersion += data.tokenVersion.increment;
        }
        return Promise.resolve({ ...mockAdminUser });
      }),
    },
    inquiry: {
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'mock-inquiry-id',
          ...data,
          status: 'PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
    },
    appointment: {
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'mock-appointment-id',
          ...data,
          status: 'PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
    },
    brand: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    vehicle: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    jwtService = moduleFixture.get<JwtService>(JwtService);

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
  });

  describe('1. Rate Limiting on Public Lead Generation Endpoints', () => {
    it('POST /api/v1/inquiries enforces 5 req/min throttle limit', async () => {
      const validPayload = {
        customerName: 'VIP Customer',
        email: 'vip.customer@example.com',
        phone: '+963911223344',
        message: 'Interested in Chiron Super Sport test drive inquiry',
      };

      // 5 submissions should succeed
      for (let i = 0; i < 5; i++) {
        const res: Response = await request(app.getHttpServer())
          .post('/api/v1/inquiries')
          .send(validPayload);
        expect([200, 201]).toContain(res.status);
      }

      // 6th submission must be throttled with 429
      const throttledRes: Response = await request(app.getHttpServer())
        .post('/api/v1/inquiries')
        .send(validPayload);

      expect(throttledRes.status).toBe(429);
    });

    it('POST /api/v1/appointments enforces 5 req/min throttle limit', async () => {
      const validPayload = {
        customerName: 'VIP Customer',
        email: 'vip.customer@example.com',
        phone: '+963911223344',
        appointmentDate: new Date(Date.now() + 86400000).toISOString(),
        timeSlot: '14:00 - 15:00',
      };

      // 5 submissions should succeed
      for (let i = 0; i < 5; i++) {
        const res: Response = await request(app.getHttpServer())
          .post('/api/v1/appointments')
          .send(validPayload);
        expect([200, 201]).toContain(res.status);
      }

      // 6th submission must be throttled with 429
      const throttledRes: Response = await request(app.getHttpServer())
        .post('/api/v1/appointments')
        .send(validPayload);

      expect(throttledRes.status).toBe(429);
    });
  });

  describe('2. CSRF Defense-in-Depth on Admin Mutating Routes', () => {
    const accessSecret = 'ztr_jwt_dev_access_secret_do_not_use_in_prod';

    it('rejects POST /api/v1/admin/brands from untrusted cross-origin with 403 Forbidden even when authenticated', async () => {
      const ownerToken = await jwtService.signAsync(
        { sub: mockAdminUser.id, email: mockAdminUser.email, role: 'OWNER', tokenVersion: 1 },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .post('/api/v1/admin/brands')
        .set('Cookie', [`access_token=${ownerToken}`])
        .set('Origin', 'https://untrusted-cross-origin-attacker.com')
        .send({ name: 'Malicious Brand', country: 'Nowhere' });

      expect(res.status).toBe(403);
      expect(res.body.message || res.body.error).toMatch(/CSRF validation failed/i);
    });

    it('rejects mutating admin requests with untrusted Referer header even when authenticated', async () => {
      const ownerToken = await jwtService.signAsync(
        { sub: mockAdminUser.id, email: mockAdminUser.email, role: 'OWNER', tokenVersion: 1 },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .post('/api/v1/admin/brands')
        .set('Cookie', [`access_token=${ownerToken}`])
        .set('Referer', 'https://evil-phishing.org/admin-exploit')
        .send({ name: 'Malicious Brand', country: 'Nowhere' });

      expect(res.status).toBe(403);
      expect(res.body.message || res.body.error).toMatch(/CSRF validation failed/i);
    });

    it('rejects POST /api/v1/admin/brands from untrusted Origin even when X-Requested-With header is present', async () => {
      const ownerToken = await jwtService.signAsync(
        { sub: mockAdminUser.id, email: mockAdminUser.email, role: 'OWNER', tokenVersion: 1 },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .post('/api/v1/admin/brands')
        .set('Cookie', [`access_token=${ownerToken}`])
        .set('Origin', 'https://malicious-attacker.com')
        .set('X-Requested-With', 'XMLHttpRequest')
        .send({ name: 'Malicious Brand', country: 'Nowhere' });

      expect(res.status).toBe(403);
      expect(res.body.message || res.body.error).toMatch(
        /CSRF validation failed: Untrusted request origin/i,
      );
    });
  });

  describe('3. JWT Claims (Issuer & Audience) Strict Validation', () => {
    const accessSecret = 'ztr_jwt_dev_access_secret_do_not_use_in_prod';

    it('accepts valid JWT with matching issuer and audience', async () => {
      const validToken = await jwtService.signAsync(
        {
          sub: mockAdminUser.id,
          email: mockAdminUser.email,
          role: 'OWNER',
          tokenVersion: 1,
          tokenType: 'ACCESS',
        },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${validToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(mockAdminUser.id);
    });

    it('rejects access to protected route when token has tokenType: REFRESH', async () => {
      const refreshToken = await jwtService.signAsync(
        {
          sub: mockAdminUser.id,
          email: mockAdminUser.email,
          role: 'OWNER',
          tokenVersion: 1,
          tokenType: 'REFRESH',
        },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
          expiresIn: '7d',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${refreshToken}`]);

      expect(res.status).toBe(401);
    });

    it('rejects JWT with forged or mismatched issuer with 401 Unauthorized', async () => {
      const invalidIssuerToken = await jwtService.signAsync(
        { sub: mockAdminUser.id, email: mockAdminUser.email, role: 'OWNER', tokenVersion: 1 },
        {
          secret: accessSecret,
          issuer: 'rogue-identity-provider',
          audience: 'shahin-motors-admin',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${invalidIssuerToken}`]);

      expect(res.status).toBe(401);
    });

    it('rejects JWT with forged or mismatched audience with 401 Unauthorized', async () => {
      const invalidAudienceToken = await jwtService.signAsync(
        { sub: mockAdminUser.id, email: mockAdminUser.email, role: 'OWNER', tokenVersion: 1 },
        {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'third-party-mobile-app',
          expiresIn: '15m',
        },
      );

      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${invalidAudienceToken}`]);

      expect(res.status).toBe(401);
    });
  });

  describe('4. JWT Revocation & Session Invalidation Runtime Behavior (E2E)', () => {
    let capturedAccessToken: string;
    let capturedRefreshToken: string;

    it('(1) Login -> returns HTTP-only access and refresh cookies with initial tokenVersion', async () => {
      const loginRes: Response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'owner@ztrmotors.com',
          password: 'Password123!',
        });

      expect(loginRes.status).toBe(200);
      const rawCookies = loginRes.headers['set-cookie'];
      expect(rawCookies).toBeDefined();
      const cookies = (Array.isArray(rawCookies) ? rawCookies : [rawCookies]) as string[];

      const accessCookie = cookies.find((c: string) => c.startsWith('access_token='));
      const refreshCookie = cookies.find((c: string) => c.startsWith('refresh_token='));

      expect(accessCookie).toBeDefined();
      expect(refreshCookie).toBeDefined();

      capturedAccessToken = accessCookie!.split(';')[0].split('=')[1];
      capturedRefreshToken = refreshCookie!.split(';')[0].split('=')[1];
    });

    it('(2) Access protected endpoint -> successfully returns 200 OK with valid access token', async () => {
      const res: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${capturedAccessToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(mockAdminUser.email);
    });

    it('(3) Logout -> invalidates server session, increments tokenVersion and clears cookies', async () => {
      const logoutRes: Response = await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Cookie', [`access_token=${capturedAccessToken}`]);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.data?.message || logoutRes.body.message).toMatch(
        /logged out successfully/i,
      );

      // Verify tokenVersion was incremented in user record
      expect(mockAdminUser.tokenVersion).toBeGreaterThan(1);
    });

    it('(4) Reuse previous access token -> immediately rejected with 401 Unauthorized', async () => {
      const reusedAccessRes: Response = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Cookie', [`access_token=${capturedAccessToken}`]);

      expect(reusedAccessRes.status).toBe(401);
      expect(reusedAccessRes.body.message || reusedAccessRes.body.error).toMatch(
        /revoked|invalid|expired/i,
      );
    });

    it('(5) Reuse previous refresh token -> rejected with 401 Unauthorized', async () => {
      const reusedRefreshRes: Response = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Cookie', [`refresh_token=${capturedRefreshToken}`]);

      expect(reusedRefreshRes.status).toBe(401);
      expect(reusedRefreshRes.body.message || reusedRefreshRes.body.error).toMatch(
        /revoked|expired/i,
      );
    });
  });

  describe('5. Reverse Proxy Trust & Anti-Spoofing Verification (E2E)', () => {
    it('prevents rate limit bypass via spoofed X-Forwarded-For headers when trust proxy is disabled', async () => {
      const validPayload = {
        customerName: 'Anti-Spoofing Tester',
        email: 'antispoof@example.com',
        phone: '+963911223399',
        message: 'Testing reverse proxy anti-spoofing header handling',
      };

      // Attacker attempts to cycle X-Forwarded-For IP on every request to defeat the 5 req/min rate limit
      let got429 = false;
      for (let i = 0; i < 8; i++) {
        const spoofedIp = `203.0.113.${10 + i}`;
        const res: Response = await request(app.getHttpServer())
          .post('/api/v1/inquiries')
          .set('X-Forwarded-For', spoofedIp)
          .send(validPayload);

        if (res.status === 429) {
          got429 = true;
          break;
        }
      }

      // If trust proxy were blindly true, rotating X-Forwarded-For would never hit 429.
      // Because trust proxy is false, Express throttles on true socket remoteAddress.
      expect(got429).toBe(true);
    });
  });
});
