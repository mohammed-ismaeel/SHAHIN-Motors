import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { VehicleQueryDto } from './dto/vehicle-query.dto';

@ApiTags('Vehicles')
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Get()
  @ApiOperation({ summary: 'Discover and filter vehicle inventory' })
  @ApiResponse({ status: 200, description: 'Paginated list of vehicles returned successfully' })
  async findAll(@Query() query: VehicleQueryDto) {
    return this.vehiclesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed vehicle profile by ID' })
  @ApiParam({
    name: 'id',
    description: 'Vehicle UUID',
    example: 'd3b07384-d113-4a44-9343-41a4a45f9d12',
  })
  @ApiResponse({ status: 200, description: 'Vehicle full profile details' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async findOne(@Param('id') id: string) {
    return this.vehiclesService.findOne(id);
  }
}
