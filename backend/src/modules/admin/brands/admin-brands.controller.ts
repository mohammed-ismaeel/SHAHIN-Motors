import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../../auth/guards/csrf-header.guard';
import { AdminBrandsService } from './admin-brands.service';
import { AdminBrandQueryDto } from './dto/admin-brand-query.dto';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { PublishBrandDto } from './dto/publish-brand.dto';
import { StorageFile } from '../../media/storage/storage.interface';

@ApiTags('Admin Brands')
@Controller('admin/brands')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminBrandsController {
  constructor(private readonly adminBrandsService: AdminBrandsService) {}

  @Get()
  @ApiOperation({
    summary: 'List brands with pagination, search, status filtering, and sorting',
  })
  @ApiResponse({ status: 200, description: 'Paginated brand directory' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  async findAll(@Query() query: AdminBrandQueryDto) {
    return this.adminBrandsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get complete brand profile with vehicle counts' })
  @ApiParam({ name: 'id', description: 'Brand UUID' })
  @ApiResponse({ status: 200, description: 'Brand details' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminBrandsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new automotive manufacturer brand' })
  @ApiResponse({ status: 201, description: 'Brand created successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 409, description: 'Conflict: brand name or slug already exists' })
  async create(@Body() createBrandDto: CreateBrandDto) {
    return this.adminBrandsService.create(createBrandDto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update brand profile information' })
  @ApiParam({ name: 'id', description: 'Brand UUID' })
  @ApiResponse({ status: 200, description: 'Brand updated successfully' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  @ApiResponse({ status: 409, description: 'Conflict: updated name or slug already exists' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() updateBrandDto: UpdateBrandDto) {
    return this.adminBrandsService.update(id, updateBrandDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a brand if no vehicles are associated' })
  @ApiParam({ name: 'id', description: 'Brand UUID' })
  @ApiResponse({ status: 200, description: 'Brand deleted successfully' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict: Cannot delete brand with associated vehicles',
  })
  async delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminBrandsService.delete(id);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish or unpublish a brand in the public catalog' })
  @ApiParam({ name: 'id', description: 'Brand UUID' })
  @ApiResponse({ status: 200, description: 'Brand publication state updated' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  async setPublished(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() publishBrandDto: PublishBrandDto,
  ) {
    return this.adminBrandsService.setPublished(id, publishBrandDto.isPublished);
  }

  @Post(':id/logo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Upload or replace manufacturer logo image' })
  @ApiParam({ name: 'id', description: 'Brand UUID' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'Logo updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid image file or format' })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  async uploadLogo(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() file: StorageFile) {
    if (!file) {
      throw new BadRequestException('A file is required for logo upload');
    }

    return this.adminBrandsService.uploadLogo(id, file);
  }
}
