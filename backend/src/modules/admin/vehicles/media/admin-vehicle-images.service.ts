import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import { LocalStorageService } from '../../../media/storage/local-storage.service';
import { StorageFile, StoredFileResult } from '../../../media/storage/storage.interface';

@Injectable()
export class AdminVehicleImagesService {
  private readonly logger = new Logger(AdminVehicleImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: LocalStorageService,
  ) {}

  /**
   * Uploads multiple images for a vehicle.
   * Validates vehicle existence, verifies file binary signatures,
   * decodes/sanitizes with Sharp (stripping EXIF metadata),
   * locks the vehicle row for concurrency safety, enforces single primary image rules,
   * and rolls back disk storage on DB failure.
   */
  async uploadImages(vehicleId: string, files: StorageFile[]) {
    // 1. Verify vehicle exists
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${vehicleId}' was not found`);
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('At least one image file is required');
    }

    // 2. Validate all files before writing anything (fast rejection of invalid MIME, SVG, or executables)
    for (const file of files) {
      const validation = this.storageService.validateFile(file);
      if (!validation.isValid) {
        throw new BadRequestException(`Invalid file '${file.originalname}': ${validation.error}`);
      }
    }

    // 3. Process, decode, sanitize, and save files to persistent storage
    const savedFiles: StoredFileResult[] = [];
    try {
      for (const file of files) {
        try {
          const stored = await this.storageService.saveFile(file, 'vehicles');
          savedFiles.push(stored);
        } catch (fileErr: unknown) {
          const msg = fileErr instanceof Error ? fileErr.message : String(fileErr);
          throw new BadRequestException(
            `Image processing failed for '${file.originalname}': ${msg}`,
          );
        }
      }

      // 4. Concurrency-safe database transaction with row lock
      const createdImages = await this.prisma.$transaction(async (tx) => {
        // Exclusively lock the vehicle row to serialize concurrent uploads/updates on the same vehicle
        await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${vehicleId} FOR UPDATE`;

        const [currentPrimary, maxOrder] = await Promise.all([
          tx.vehicleImage.findFirst({
            where: { vehicleId, isPrimary: true },
          }),
          tx.vehicleImage.aggregate({
            where: { vehicleId },
            _max: { sortOrder: true },
          }),
        ]);

        let hasPrimary = Boolean(currentPrimary);
        let nextOrder = (maxOrder._max.sortOrder ?? -1) + 1;

        const results = [];
        for (const stored of savedFiles) {
          const isPrimary = !hasPrimary;
          if (isPrimary) {
            hasPrimary = true;
          }

          const record = await tx.vehicleImage.create({
            data: {
              vehicleId,
              url: stored.url,
              filename: stored.filename,
              altText: `${vehicle.model} - Photo ${nextOrder + 1}`,
              isPrimary,
              sortOrder: nextOrder++,
              width: stored.width ?? null,
              height: stored.height ?? null,
              fileSize: stored.size ?? null,
              mimeType: stored.mimeType ?? null,
              variants: stored.variants
                ? (stored.variants as unknown as Prisma.InputJsonValue)
                : undefined,
            },
          });
          results.push(record);
        }

        return results;
      });

      return createdImages;
    } catch (err: unknown) {
      // Rollback: delete physical files on storage if database write or transaction failed
      const errDetails = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to persist vehicle images [vehicleId=${vehicleId}], rolling back stored files: ${errDetails}`,
        err,
      );
      for (const saved of savedFiles) {
        try {
          const deleted = await this.storageService.deleteFile(saved.path);
          if (!deleted) {
            this.logger.warn(
              `Stored vehicle image file was not removed during rollback [vehicleId=${vehicleId}, path='${saved.path}'] - file may have been missing or already removed`,
            );
          }
        } catch (cleanupErr) {
          const cleanupMsg = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
          this.logger.error(
            `Failed to delete physical file during rollback [vehicleId=${vehicleId}, path='${saved.path}']: ${cleanupMsg}`,
            cleanupErr,
          );
        }
      }
      throw err;
    }
  }

  /**
   * Reorders all images for a vehicle transactionally.
   * Locks the vehicle row, prevents concurrent conflicts,
   * and rejects missing, duplicate, or foreign image IDs.
   */
  async reorderImages(vehicleId: string, imageIds: string[]) {
    // 1. Verify vehicle exists
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${vehicleId}' was not found`);
    }

    // 2. Reject duplicate IDs in input
    const uniqueIds = new Set(imageIds);
    if (uniqueIds.size !== imageIds.length) {
      throw new BadRequestException('Duplicate image IDs are not allowed in reordering');
    }

    // 3. Update order transactionally with row locking
    return this.prisma.$transaction(async (tx) => {
      // Exclusively lock the vehicle row
      await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${vehicleId} FOR UPDATE`;

      const existingImages = await tx.vehicleImage.findMany({
        where: { vehicleId },
        select: { id: true },
      });

      if (existingImages.length !== imageIds.length) {
        throw new BadRequestException(
          `Expected ${existingImages.length} image IDs, but received ${imageIds.length}`,
        );
      }

      const existingIdSet = new Set(existingImages.map((img) => img.id));
      for (const id of imageIds) {
        if (!existingIdSet.has(id)) {
          throw new BadRequestException(
            `Image ID '${id}' does not belong to vehicle '${vehicleId}'`,
          );
        }
      }

      for (let i = 0; i < imageIds.length; i++) {
        await tx.vehicleImage.update({
          where: { id: imageIds[i] },
          data: { sortOrder: i },
        });
      }

      return tx.vehicleImage.findMany({
        where: { vehicleId },
        orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
      });
    });
  }

  /**
   * Sets a specific image as primary for the vehicle transactionally.
   * Concurrency-safe with row locking and partial unique database index constraint.
   */
  async setPrimaryImage(vehicleId: string, imageId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${vehicleId}' was not found`);
    }

    return this.prisma.$transaction(async (tx) => {
      // Exclusively lock the vehicle row to prevent concurrent primary selection races
      await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${vehicleId} FOR UPDATE`;

      const targetImage = await tx.vehicleImage.findFirst({
        where: { id: imageId, vehicleId },
      });
      if (!targetImage) {
        throw new NotFoundException(
          `Image with ID '${imageId}' was not found for vehicle '${vehicleId}'`,
        );
      }

      // Reset existing primary images for this vehicle
      await tx.vehicleImage.updateMany({
        where: { vehicleId, isPrimary: true },
        data: { isPrimary: false },
      });

      // Set target to primary
      await tx.vehicleImage.update({
        where: { id: imageId },
        data: { isPrimary: true },
      });

      return tx.vehicleImage.findMany({
        where: { vehicleId },
        orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
      });
    });
  }

  /**
   * Deletes a vehicle image safely.
   * Locks the vehicle row, promotes a fallback image if primary is deleted,
   * and safely removes the physical file from disk without corrupting DB state.
   */
  async deleteImage(vehicleId: string, imageId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${vehicleId}' was not found`);
    }

    // Transactionally delete from DB and promote fallback if primary was deleted
    const targetImage = await this.prisma.$transaction(async (tx) => {
      // Exclusively lock the vehicle row
      await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${vehicleId} FOR UPDATE`;

      const img = await tx.vehicleImage.findFirst({
        where: { id: imageId, vehicleId },
      });
      if (!img) {
        throw new NotFoundException(
          `Image with ID '${imageId}' was not found for vehicle '${vehicleId}'`,
        );
      }

      await tx.vehicleImage.delete({
        where: { id: imageId },
      });

      if (img.isPrimary) {
        const fallback = await tx.vehicleImage.findFirst({
          where: { vehicleId, id: { not: imageId } },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });

        if (fallback) {
          await tx.vehicleImage.update({
            where: { id: fallback.id },
            data: { isPrimary: true },
          });
        }
      }

      return img;
    });

    // Delete physical file from disk (after DB transaction commits successfully)
    try {
      const fileDeleted = await this.storageService.deleteFile(targetImage.url);
      if (!fileDeleted) {
        this.logger.warn(
          `Physical file was not removed during vehicle image deletion [imageId='${imageId}', vehicleId='${vehicleId}', url='${targetImage.url}'] - file may have been missing or already deleted`,
        );
      }
    } catch (cleanupErr) {
      const cleanupMsg = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
      this.logger.error(
        `Failed to clean up physical file for deleted vehicle image [imageId='${imageId}', vehicleId='${vehicleId}', url='${targetImage.url}']: ${cleanupMsg}`,
        cleanupErr,
      );
    }

    return {
      success: true,
      id: imageId,
      message: 'Image deleted successfully',
    };
  }
}
