import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LocalStorageService } from '../../media/storage/local-storage.service';
import { StorageFile } from '../../media/storage/storage.interface';
import { AdminBrandQueryDto } from './dto/admin-brand-query.dto';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { Prisma } from '@prisma/client';
import { invalidateMediaPublicationCache } from '../../media/media-cache';

@Injectable()
export class AdminBrandsService {
  private readonly logger = new Logger(AdminBrandsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: LocalStorageService,
  ) {}

  /**
   * Helper to generate a URL-safe slug from a manufacturer name.
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Retrieves brands with filtering, search, sorting, and pagination.
   * If query.all is true, returns an unpaginated array for vehicle selection dropdowns.
   */
  async findAll(query: AdminBrandQueryDto) {
    if (query.all) {
      return this.prisma.brand.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { vehicles: true },
          },
        },
      });
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.BrandWhereInput = {};

    if (query.isPublished !== undefined) {
      where.isPublished = query.isPublished;
    }

    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { country: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.BrandOrderByWithRelationInput = { name: 'asc' };
    const sortOrder = query.sortOrder || 'asc';

    if (query.sortBy === 'country') {
      orderBy = { country: sortOrder };
    } else if (query.sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder };
    } else if (query.sortBy === 'vehiclesCount') {
      orderBy = { vehicles: { _count: sortOrder } };
    } else {
      orderBy = { name: sortOrder };
    }

    const [items, total] = await Promise.all([
      this.prisma.brand.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          _count: {
            select: { vehicles: true },
          },
        },
      }),
      this.prisma.brand.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves a single brand profile with associated vehicle counts.
   */
  async findOne(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: {
        _count: {
          select: { vehicles: true },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException(`Brand with ID '${id}' was not found`);
    }

    return brand;
  }

  /**
   * Creates a new brand with uniqueness validation for name and slug.
   */
  async create(dto: CreateBrandDto) {
    const cleanName = dto.name.trim();

    // 1. Check unique name
    const existingName = await this.prisma.brand.findFirst({
      where: { name: { equals: cleanName, mode: 'insensitive' } },
    });
    if (existingName) {
      throw new ConflictException(`A manufacturer with name '${cleanName}' already exists`);
    }

    // 2. Resolve and validate unique slug
    const cleanSlug = dto.slug ? dto.slug.toLowerCase().trim() : this.generateSlug(cleanName);
    if (!cleanSlug) {
      throw new BadRequestException('Valid brand slug could not be determined');
    }

    const existingSlug = await this.prisma.brand.findUnique({
      where: { slug: cleanSlug },
    });
    if (existingSlug) {
      throw new ConflictException(`A brand with slug '${cleanSlug}' already exists`);
    }

    return this.prisma.brand.create({
      data: {
        name: cleanName,
        slug: cleanSlug,
        country: dto.country.trim(),
        description: dto.description?.trim() || null,
        logoUrl: dto.logoUrl || null,
        isPublished: dto.isPublished ?? true,
      },
      include: {
        _count: {
          select: { vehicles: true },
        },
      },
    });
  }

  /**
   * Updates an existing brand profile with conflict validation.
   */
  async update(id: string, dto: UpdateBrandDto) {
    const brand = await this.findOne(id);

    // 1. Validate name uniqueness if modified
    if (dto.name && dto.name.trim().toLowerCase() !== brand.name.toLowerCase()) {
      const cleanName = dto.name.trim();
      const existingName = await this.prisma.brand.findFirst({
        where: {
          name: { equals: cleanName, mode: 'insensitive' },
          id: { not: id },
        },
      });
      if (existingName) {
        throw new ConflictException(`A manufacturer with name '${cleanName}' already exists`);
      }
    }

    // 2. Validate slug uniqueness if modified
    if (dto.slug && dto.slug.toLowerCase().trim() !== brand.slug) {
      const cleanSlug = dto.slug.toLowerCase().trim();
      const existingSlug = await this.prisma.brand.findUnique({
        where: { slug: cleanSlug },
      });
      if (existingSlug && existingSlug.id !== id) {
        throw new ConflictException(`A brand with slug '${cleanSlug}' already exists`);
      }
    }

    // 3. Remove old logo file if new logo is supplied
    if (dto.logoUrl && brand.logoUrl && dto.logoUrl !== brand.logoUrl) {
      await this.storageService.deleteFile(brand.logoUrl);
    }

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.slug ? { slug: dto.slug.toLowerCase().trim() } : {}),
        ...(dto.country ? { country: dto.country.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl || null } : {}),
        ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
      },
      include: {
        _count: {
          select: { vehicles: true },
        },
      },
    });

    if (dto.isPublished !== undefined) {
      invalidateMediaPublicationCache({ brandId: id });
    }

    return updated;
  }

  /**
   * Safely deletes a brand if no vehicles are associated.
   * If vehicles exist, throws HTTP 409 Conflict.
   */
  async delete(id: string) {
    const brand = await this.findOne(id);

    const vehicleCount = await this.prisma.vehicle.count({
      where: { brandId: id },
    });

    if (vehicleCount > 0) {
      throw new ConflictException(
        `Cannot delete brand '${brand.name}' because it has ${vehicleCount} associated vehicle(s). Please reassign or delete the associated vehicles first.`,
      );
    }

    await this.prisma.brand.delete({
      where: { id },
    });

    // Clean up physical logo file if present AFTER database deletion succeeds
    if (brand.logoUrl) {
      try {
        const deleted = await this.storageService.deleteFile(brand.logoUrl);
        if (!deleted) {
          this.logger.warn(
            `Physical logo file was not removed during brand deletion [brandId=${brand.id}, brandName='${brand.name}', logoUrl='${brand.logoUrl}'] - file may have been missing or already deleted`,
          );
        }
      } catch (cleanupErr) {
        const errDetails = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        this.logger.error(
          `Failed to clean up logo file for deleted brand [brandId=${brand.id}, brandName='${brand.name}', logoUrl='${brand.logoUrl}']: ${errDetails}`,
          cleanupErr,
        );
      }
    }

    return {
      success: true,
      id,
      message: `Brand '${brand.name}' deleted successfully`,
    };
  }

  /**
   * Sets publication status for a brand.
   */
  async setPublished(id: string, isPublished: boolean) {
    await this.findOne(id);

    const updated = await this.prisma.brand.update({
      where: { id },
      data: { isPublished },
      include: {
        _count: {
          select: { vehicles: true },
        },
      },
    });

    invalidateMediaPublicationCache({ brandId: id });

    return updated;
  }

  /**
   * Uploads or replaces the official logo for a brand.
   * Employs Sharp image decoding, dimension checks, and cleans up replaced files.
   */
  async uploadLogo(id: string, file: StorageFile) {
    const brand = await this.findOne(id);

    if (!file) {
      throw new BadRequestException('Logo image file is required');
    }

    // 1. Pre-validation of file
    const validation = this.storageService.validateFile(file);
    if (!validation.isValid) {
      throw new BadRequestException(`Invalid logo file: ${validation.error}`);
    }

    // 2. Decode, normalize, and save logo
    let stored;
    try {
      stored = await this.storageService.saveFile(file, 'brands');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new BadRequestException(`Logo processing failed: ${msg}`);
    }

    // 3. Update database reference to newly uploaded logo
    let updatedBrand;
    try {
      updatedBrand = await this.prisma.brand.update({
        where: { id },
        data: { logoUrl: stored.url },
        include: {
          _count: {
            select: { vehicles: true },
          },
        },
      });
    } catch (dbErr: unknown) {
      // Rollback: if database update fails, delete the newly saved physical file so no orphan is left on storage
      this.logger.error(
        `Failed to persist brand logo URL in database [brandId=${id}], rolling back stored file '${stored.path}'`,
        dbErr,
      );
      try {
        const rolledBack = await this.storageService.deleteFile(stored.path);
        if (!rolledBack) {
          this.logger.warn(
            `Rollback cleanup did not remove physical file [brandId=${id}, path='${stored.path}'] - manual reconciliation required`,
          );
        }
      } catch (cleanupErr) {
        const errDetails = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        this.logger.error(
          `Failed to rollback physical file [brandId=${id}, path='${stored.path}'] after database failure: ${errDetails}`,
          cleanupErr,
        );
      }
      throw dbErr;
    }

    // 4. Clean up previous physical logo file if stored locally and distinct from the new file
    if (brand.logoUrl && brand.logoUrl !== stored.url) {
      try {
        const deleted = await this.storageService.deleteFile(brand.logoUrl);
        if (!deleted) {
          this.logger.warn(
            `Previous brand logo was not removed during replacement [brandId=${id}, oldLogoUrl='${brand.logoUrl}'] - file may have already been missing`,
          );
        }
      } catch (cleanupErr) {
        const errDetails = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        this.logger.warn(
          `Failed to clean up previous brand logo file [brandId=${id}, oldLogoUrl='${brand.logoUrl}']: ${errDetails}`,
        );
      }
    }

    return updatedBrand;
  }
}
