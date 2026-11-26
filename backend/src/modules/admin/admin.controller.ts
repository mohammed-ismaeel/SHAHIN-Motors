import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../auth/guards/csrf-header.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { AuthService } from '../auth/auth.service';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @ApiOperation({ summary: 'Verify authenticated owner session within admin namespace' })
  @ApiResponse({ status: 200, description: 'Authenticated owner profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getCurrentUser(user.id);
  }

  @Get('status')
  @ApiOperation({ summary: 'Check protected admin namespace status' })
  @ApiResponse({ status: 200, description: 'Admin status object' })
  async getStatus(@CurrentUser() user: AuthenticatedUser) {
    return {
      adminNamespace: 'active',
      authenticatedAs: user.email,
      role: user.role,
      timestamp: new Date().toISOString(),
    };
  }
}
