import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { BrandsService } from './brands.service';
import { BrandQueryDto } from './dto/brand-query.dto';

@ApiTags('Brands')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOperation({ summary: 'List automotive brands with vehicle counts and filters' })
  @ApiResponse({ status: 200, description: 'List of brands returned successfully' })
  async findAll(@Query() query: BrandQueryDto) {
    return this.brandsService.findAll(query);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get brand details and featured vehicles by brand slug' })
  @ApiParam({
    name: 'slug',
    description: 'Brand slug identifier, e.g. porsche',
    example: 'porsche',
  })
  @ApiResponse({ status: 200, description: 'Brand profile details' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  async findOne(@Param('slug') slug: string) {
    return this.brandsService.findBySlug(slug);
  }
}
