import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Production Mode & Lifecycle Verification', () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ENABLE_SWAGGER;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
        isHealthy: jest.fn().mockResolvedValue(true),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.enableShutdownHooks();
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    process.env.NODE_ENV = 'test';
    await app.close();
  });

  it('verifies that OpenAPI Swagger documentation is disabled by default in production', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs');
    expect(res.status).toBe(404);
  });

  it('verifies that graceful shutdown triggers Prisma disconnection', async () => {
    const disconnectSpy = jest.spyOn(prismaService, 'onModuleDestroy');
    await app.close();
    expect(disconnectSpy).toHaveBeenCalled();
  });
});
