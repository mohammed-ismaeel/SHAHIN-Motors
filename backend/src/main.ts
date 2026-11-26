import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import * as path from 'path';
import * as fs from 'fs';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 4000);
  const apiPrefix = configService.get<string>('apiPrefix', '/api/v1');
  const corsOrigin = configService.get<string>(
    'corsOrigin',
    'http://localhost:3000,http://localhost:3001',
  );
  const adminCorsOrigin = configService.get<string>('adminCorsOrigin', 'http://localhost:3001');

  // strip leading slash if present for setGlobalPrefix and exclude public /uploads routes
  const normalizedPrefix = apiPrefix.startsWith('/') ? apiPrefix.slice(1) : apiPrefix;
  app.setGlobalPrefix(normalizedPrefix, {
    exclude: ['uploads/(.*)'],
  });

  // Configure reverse proxy trust
  const trustProxy = configService.get<string | number | boolean>('trustProxy', false);
  if (trustProxy !== false && trustProxy !== undefined && trustProxy !== null) {
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.set('trust proxy', trustProxy);
    logger.log(`Reverse proxy trust configured: ${trustProxy}`);
  }

  // Security HTTP Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Cookie Parser middleware for reading secure HTTP-only auth tokens
  app.use(cookieParser());

  // Ensure persistent media storage directory exists on startup
  const mediaStoragePath = path.resolve(
    process.cwd(),
    configService.get<string>('media.storagePath', 'uploads'),
  );
  if (!fs.existsSync(mediaStoragePath)) {
    fs.mkdirSync(mediaStoragePath, { recursive: true, mode: 0o755 });
  }
  logger.log(`Persistent media storage initialized at ${mediaStoragePath}`);

  // Enable CORS with credentials for frontend and admin origins
  const rawOrigins = [...corsOrigin.split(','), ...adminCorsOrigin.split(',')];
  const allowedOrigins = Array.from(
    new Set(rawOrigins.map((o) => o.trim()).filter((o) => o.length > 0 && o !== '*')),
  );
  logger.log(`Configured CORS allowed origins: ${allowedOrigins.join(', ')}`);

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. server-to-server or mobile tools)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        logger.warn(`CORS rejected origin: ${origin}`);
        callback(null, false);
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Global validation and serialization
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global filters and interceptors
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  // Swagger OpenAPI documentation (disabled in production unless explicitly enabled via ENABLE_SWAGGER)
  const isProduction = configService.get<string>('nodeEnv') === 'production';
  const enableSwagger = configService.get<boolean>('enableSwagger', !isProduction);

  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle('SHAHIN Motors REST API')
      .setDescription(
        'Modular Monolith REST API supporting the SHAHIN Motors luxury automotive customer platform and Owner Admin Dashboard.',
      )
      .setVersion('1.1.0')
      .addTag('Health', 'System uptime and readiness probes')
      .addTag('Brands', 'Automotive manufacturer catalog')
      .addTag('Vehicles', 'Vehicle discovery, filtering, and specifications')
      .addTag('Inquiries', 'Customer lead capture and vehicle inquiries')
      .addTag('Appointments', 'VIP test drive and showroom appointment booking')
      .addTag('Auth', 'Showroom owner authentication and session token management')
      .addTag('Admin', 'Protected showroom owner administration namespace')
      .addTag('Media', 'Public and protected media delivery')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description:
            'Optional Authorization Bearer token (HTTP-only cookie access_token is preferred in browsers)',
        },
        'bearer',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
    logger.log(`OpenAPI Swagger documentation available at: http://localhost:${port}/api/docs`);
  } else {
    logger.log('OpenAPI Swagger documentation is disabled in production environment');
  }

  // Graceful shutdown hooks for Prisma connection and socket drainage
  app.enableShutdownHooks();

  const server = await app.listen(port);
  // HTTP Keep-Alive tuning for zero-downtime rolling deploys and reverse-proxy alignment
  if (server && 'keepAliveTimeout' in server) {
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
  }
  logger.log(`SHAHIN Motors API is active at: http://localhost:${port}/${normalizedPrefix}`);
}

bootstrap();
