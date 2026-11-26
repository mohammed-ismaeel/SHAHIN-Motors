import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../../auth/guards/csrf-header.guard';
import { AdminAppointmentsService } from './admin-appointments.service';
import { AdminAppointmentQueryDto } from './dto/admin-appointment-query.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { UpdateAppointmentNotesDto } from './dto/update-appointment-notes.dto';

@ApiTags('Admin Appointments')
@Controller('admin/appointments')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminAppointmentsController {
  constructor(private readonly adminAppointmentsService: AdminAppointmentsService) {}

  @Get()
  @ApiOperation({
    summary: 'List showroom appointments with pagination, searching, filtering, and sorting',
  })
  @ApiResponse({ status: 200, description: 'Paginated showroom appointments' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async findAll(@Query() query: AdminAppointmentQueryDto) {
    return this.adminAppointmentsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get single showroom appointment with full vehicle and brand context',
  })
  @ApiParam({ name: 'id', description: 'Appointment UUID' })
  @ApiResponse({ status: 200, description: 'Detailed appointment record' })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminAppointmentsService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update showroom appointment status and optional internal follow-up notes',
  })
  @ApiParam({ name: 'id', description: 'Appointment UUID' })
  @ApiResponse({ status: 200, description: 'Appointment status updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid status transition or validation failed' })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAppointmentStatusDto,
  ) {
    return this.adminAppointmentsService.updateStatus(id, dto);
  }

  @Patch(':id/notes')
  @ApiOperation({
    summary: 'Update internal showroom staff follow-up notes for an appointment',
  })
  @ApiParam({ name: 'id', description: 'Appointment UUID' })
  @ApiResponse({ status: 200, description: 'Appointment internal notes updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async updateNotes(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAppointmentNotesDto,
  ) {
    return this.adminAppointmentsService.updateNotes(id, dto);
  }
}
