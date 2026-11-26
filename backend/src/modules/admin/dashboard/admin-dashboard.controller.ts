import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../../auth/guards/csrf-header.guard';
import { AdminDashboardService } from './admin-dashboard.service';
import { DashboardOverviewResponseDto } from './dto/dashboard-overview.dto';

@ApiTags('Admin Dashboard')
@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminDashboardController {
  constructor(private readonly adminDashboardService: AdminDashboardService) {}

  @Get('overview')
  @ApiOperation({
    summary: 'Get consolidated executive overview for showroom owner dashboard',
  })
  @ApiResponse({
    status: 200,
    description: 'Consolidated dashboard overview metrics, appointments, and inquiries',
    type: DashboardOverviewResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async getOverview(): Promise<DashboardOverviewResponseDto> {
    return this.adminDashboardService.getOverview();
  }
}
