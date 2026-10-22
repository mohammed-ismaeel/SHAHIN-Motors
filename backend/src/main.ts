import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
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
  const corsOrigin = configService.get<string>('corsOrigin', 'http://localhost:3000');

  // Strip leading slash if present for setGlobalPrefix
  const normalizedPrefix = apiPrefix.startsWith('/') ? apiPrefix.slice(1) : apiPrefix;
  app.setGlobalPrefix(normalizedPrefix);

  // Enable CORS
  app.enableCors({
    origin: corsOrigin.split(','),
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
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

  // Swagger OpenAPI documentation
  const config = new DocumentBuilder()
    .setTitle('ZTR Motors REST API')
    .setDescription(
      'Modular Monolith REST API supporting the ZTR Motors luxury automotive customer platform.',
    )
    .setVersion('1.0.0')
    .addTag('Health', 'System uptime and readiness probes')
    .addTag('Brands', 'Automotive manufacturer catalog')
    .addTag('Vehicles', 'Vehicle discovery, filtering, and specifications')
    .addTag('Inquiries', 'Customer lead capture and vehicle inquiries')
    .addTag('Appointments', 'VIP test drive and showroom appointment booking')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  logger.log(`ZTR Motors API is active at: http://localhost:${port}/${normalizedPrefix}`);
  logger.log(`OpenAPI Swagger documentation available at: http://localhost:${port}/api/docs`);
}

bootstrap();
