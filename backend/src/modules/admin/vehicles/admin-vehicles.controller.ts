import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../../auth/guards/csrf-header.guard';
import { AdminVehiclesService } from './admin-vehicles.service';
import { AdminVehicleQueryDto } from './dto/admin-vehicle-query.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { PublishVehicleDto } from './dto/publish-vehicle.dto';

@ApiTags('Admin Vehicles')
@Controller('admin/vehicles')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminVehiclesController {
  constructor(private readonly adminVehiclesService: AdminVehiclesService) {}

  @Get()
  @ApiOperation({
    summary: 'List vehicles for admin dashboard with filtering, search, and pagination',
  })
  @ApiResponse({ status: 200, description: 'Paginated vehicles list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async findAll(@Query() query: AdminVehicleQueryDto) {
    return this.adminVehiclesService.findAll(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new vehicle in the inventory' })
  @ApiResponse({ status: 201, description: 'Vehicle created successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request / Validation Error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 409, description: 'Conflict: VIN already exists' })
  async create(@Body() dto: CreateVehicleDto) {
    return this.adminVehiclesService.create(dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get complete vehicle details for admin edit form (including VIN & specs)',
  })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle details' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminVehiclesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update vehicle specifications, status, or details' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request / Validation Error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  @ApiResponse({ status: 409, description: 'Conflict: VIN already in use by another vehicle' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVehicleDto) {
    return this.adminVehiclesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Safely delete a vehicle (rejected if inquiries or appointments reference it)',
  })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict: Vehicle is referenced by inquiries or appointments',
  })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminVehiclesService.remove(id);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish or unpublish a vehicle' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Publication status updated' })
  @ApiResponse({ status: 400, description: 'Bad Request / Invalid status' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishVehicleDto) {
    return this.adminVehiclesService.setPublicationStatus(id, dto.isPublished);
  }
}
