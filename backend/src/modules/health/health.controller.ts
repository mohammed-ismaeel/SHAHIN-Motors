import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService, HealthCheckResult } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'API service liveness and database connection status' })
  @ApiResponse({
    status: 200,
    description: 'Health status object',
    schema: {
      example: {
        success: true,
        data: {
          status: 'ok',
          timestamp: '2026-10-21T00:00:00.000Z',
          uptime: 120.45,
          database: 'connected',
          version: '1.0.0',
        },
        timestamp: '2026-10-21T00:00:00.000Z',
      },
    },
  })
  async getHealth(): Promise<HealthCheckResult> {
    return this.healthService.check();
  }
}
