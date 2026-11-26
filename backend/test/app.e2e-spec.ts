import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Response } from 'supertest';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest');
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { HttpExceptionFilter } from './../src/common/filters/http-exception.filter';
import { TransformInterceptor } from './../src/common/interceptors/transform.interceptor';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
        isHealthy: jest.fn().mockResolvedValue(true),
        vehicle: {
          findMany: jest.fn().mockResolvedValue([]),
          count: jest.fn().mockResolvedValue(0),
        },
        brand: {
          findMany: jest.fn().mockResolvedValue([]),
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/v1/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect((res: Response) => {
        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe('ok');
        expect(res.body.data.version).toBe('1.0.0');
      });
  });

  it('/api/v1/vehicles (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/vehicles')
      .expect(200)
      .expect((res: Response) => {
        expect(res.body.success).toBe(true);
        expect(res.body.data.items).toEqual([]);
        expect(res.body.data.meta.total).toBe(0);
      });
  });

  it('/api/v1/inquiries (POST - validation failure)', () => {
    return request(app.getHttpServer())
      .post('/api/v1/inquiries')
      .send({})
      .expect(400)
      .expect((res: Response) => {
        expect(res.body.success).toBe(false);
        expect(res.body.statusCode).toBe(400);
      });
  });

  it('/api/v1/auth/me (GET - unauthenticated rejected)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401)
      .expect((res: Response) => {
        expect(res.body.success).toBe(false);
        expect(res.body.statusCode).toBe(401);
      });
  });

  it('/api/v1/admin/me (GET - unauthenticated rejected)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .expect(401)
      .expect((res: Response) => {
        expect(res.body.success).toBe(false);
        expect(res.body.statusCode).toBe(401);
      });
  });

  it('/api/v1/auth/logout (POST - clears session)', () => {
    return request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .expect(200)
      .expect((res: Response) => {
        expect(res.body.success).toBe(true);
        expect(res.body.data.message).toBe('Logged out successfully');
      });
  });
});
