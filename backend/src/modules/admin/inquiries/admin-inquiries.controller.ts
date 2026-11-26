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
import { AdminInquiriesService } from './admin-inquiries.service';
import { AdminInquiryQueryDto } from './dto/admin-inquiry-query.dto';
import { UpdateInquiryStatusDto } from './dto/update-inquiry-status.dto';
import { UpdateInquiryNotesDto } from './dto/update-inquiry-notes.dto';

@ApiTags('Admin Inquiries')
@Controller('admin/inquiries')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminInquiriesController {
  constructor(private readonly adminInquiriesService: AdminInquiriesService) {}

  @Get()
  @ApiOperation({
    summary: 'List customer inquiries with pagination, searching, filtering, and sorting',
  })
  @ApiResponse({ status: 200, description: 'Paginated customer inquiries' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async findAll(@Query() query: AdminInquiryQueryDto) {
    return this.adminInquiriesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get single customer inquiry with full vehicle and brand context',
  })
  @ApiParam({ name: 'id', description: 'Inquiry UUID' })
  @ApiResponse({ status: 200, description: 'Detailed inquiry record' })
  @ApiResponse({ status: 404, description: 'Inquiry not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminInquiriesService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update customer inquiry status and optional internal follow-up notes',
  })
  @ApiParam({ name: 'id', description: 'Inquiry UUID' })
  @ApiResponse({ status: 200, description: 'Inquiry status updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid status transition or validation failed' })
  @ApiResponse({ status: 404, description: 'Inquiry not found' })
  async updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateInquiryStatusDto) {
    return this.adminInquiriesService.updateStatus(id, dto);
  }

  @Patch(':id/notes')
  @ApiOperation({
    summary: 'Update internal follow-up notes for an inquiry',
  })
  @ApiParam({ name: 'id', description: 'Inquiry UUID' })
  @ApiResponse({ status: 200, description: 'Inquiry notes updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'Inquiry not found' })
  async updateNotes(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateInquiryNotesDto) {
    return this.adminInquiriesService.updateNotes(id, dto);
  }
}
