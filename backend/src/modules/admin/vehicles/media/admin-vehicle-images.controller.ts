import {
  Controller,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiConsumes,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../../modules/auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../../../modules/auth/guards/owner.guard';
import { CsrfHeaderGuard } from '../../../../modules/auth/guards/csrf-header.guard';
import { AdminVehicleImagesService } from './admin-vehicle-images.service';
import { ReorderImagesDto } from './dto/reorder-images.dto';
import { StorageFile } from '../../../media/storage/storage.interface';

@ApiTags('Admin Vehicle Media')
@Controller('admin/vehicles/:vehicleId/images')
@UseGuards(JwtAuthGuard, OwnerGuard, CsrfHeaderGuard)
@ApiBearerAuth()
export class AdminVehicleImagesController {
  constructor(private readonly imagesService: AdminVehicleImagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB per file
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload up to 10 images for a vehicle' })
  @ApiParam({ name: 'vehicleId', description: 'Vehicle UUID' })
  @ApiResponse({ status: 201, description: 'Images uploaded and registered successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request / Invalid file format or size' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async uploadImages(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @UploadedFiles() files: StorageFile[],
  ) {
    return this.imagesService.uploadImages(vehicleId, files);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Transactionally reorder vehicle gallery images' })
  @ApiParam({ name: 'vehicleId', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Images reordered successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request / Invalid image list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async reorderImages(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: ReorderImagesDto,
  ) {
    return this.imagesService.reorderImages(vehicleId, dto.imageIds);
  }

  @Patch(':imageId/primary')
  @ApiOperation({ summary: 'Set an image as the primary showcase image for the vehicle' })
  @ApiParam({ name: 'vehicleId', description: 'Vehicle UUID' })
  @ApiParam({ name: 'imageId', description: 'Image UUID' })
  @ApiResponse({ status: 200, description: 'Primary image set successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle or image not found' })
  async setPrimary(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.imagesService.setPrimaryImage(vehicleId, imageId);
  }

  @Delete(':imageId')
  @ApiOperation({ summary: 'Safely delete a vehicle image and promote fallback if primary' })
  @ApiParam({ name: 'vehicleId', description: 'Vehicle UUID' })
  @ApiParam({ name: 'imageId', description: 'Image UUID' })
  @ApiResponse({ status: 200, description: 'Image deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (Non-owner)' })
  @ApiResponse({ status: 404, description: 'Vehicle or image not found' })
  async deleteImage(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.imagesService.deleteImage(vehicleId, imageId);
  }
}
