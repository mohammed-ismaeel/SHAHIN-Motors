import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AdminVehicleQueryDto, AdminVehicleSortBy } from './dto/admin-vehicle-query.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { Prisma, VehicleStatus } from '@prisma/client';
import { invalidateMediaPublicationCache } from '../../media/media-cache';

@Injectable()
export class AdminVehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Formats vehicle records for the Admin Dashboard.
   * Preserves sensitive fields like VIN, standardizes price formatting,
   * and provides a convenient primaryImage reference.
   */
  private formatAdminVehicle<
    T extends {
      price?: Prisma.Decimal | number | string | null;
      isPriceOnRequest?: boolean;
      images?: Array<{
        id: string;
        url: string;
        altText: string | null;
        isPrimary: boolean;
        sortOrder: number;
      }>;
    },
  >(vehicle: T) {
    const isPriceOnRequest = Boolean(
      vehicle.isPriceOnRequest || vehicle.price === null || vehicle.price === undefined,
    );

    const primaryImage =
      vehicle.images && vehicle.images.length > 0
        ? vehicle.images.find((img) => img.isPrimary) || vehicle.images[0]
        : null;

    return {
      ...vehicle,
      isPriceOnRequest,
      price: isPriceOnRequest || !vehicle.price ? null : vehicle.price.toString(),
      primaryImage,
    };
  }

  /**
   * Retrieves paginated vehicles with filtering and safe sorting for the admin dashboard.
   */
  async findAll(query: AdminVehicleQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.VehicleWhereInput = {};

    // Filter by brand UUID
    if (query.brandId) {
      where.brandId = query.brandId;
    }

    // Filter by brand slug
    if (query.brandSlug) {
      where.brand = {
        slug: query.brandSlug,
      };
    }

    // Filter by vehicle status (AVAILABLE, RESERVED, SOLD)
    if (query.status) {
      where.status = query.status;
    }

    // Filter by publication status
    if (query.isPublished !== undefined) {
      where.isPublished = query.isPublished;
    }

    // Filter by featured status
    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured;
    }

    // Multi-field search matching model, trim, brand name, or VIN
    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { model: { contains: searchTerm, mode: 'insensitive' } },
        { trim: { contains: searchTerm, mode: 'insensitive' } },
        { brand: { name: { contains: searchTerm, mode: 'insensitive' } } },
        { vin: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    // Safe sorting mappings
    let orderBy: Prisma.VehicleOrderByWithRelationInput = { createdAt: 'desc' };
    switch (query.sortBy) {
      case AdminVehicleSortBy.CREATED_AT_ASC:
        orderBy = { createdAt: 'asc' };
        break;
      case AdminVehicleSortBy.PRICE_DESC:
        orderBy = { price: 'desc' };
        break;
      case AdminVehicleSortBy.PRICE_ASC:
        orderBy = { price: 'asc' };
        break;
      case AdminVehicleSortBy.YEAR_DESC:
        orderBy = { year: 'desc' };
        break;
      case AdminVehicleSortBy.YEAR_ASC:
        orderBy = { year: 'asc' };
        break;
      case AdminVehicleSortBy.MODEL_ASC:
        orderBy = { model: 'asc' };
        break;
      case AdminVehicleSortBy.MODEL_DESC:
        orderBy = { model: 'desc' };
        break;
      case AdminVehicleSortBy.CREATED_AT_DESC:
      default:
        orderBy = { createdAt: 'desc' };
        break;
    }

    const [items, total] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              country: true,
              isPublished: true,
            },
          },
          images: {
            orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          },
          _count: {
            select: {
              inquiries: true,
              appointments: true,
              images: true,
            },
          },
        },
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return {
      items: items.map((item) => this.formatAdminVehicle(item)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves complete vehicle details including VIN, specs, and relation counts.
   */
  async findOne(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        brand: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
        _count: {
          select: {
            inquiries: true,
            appointments: true,
            images: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${id}' was not found`);
    }

    return this.formatAdminVehicle(vehicle);
  }

  /**
   * Creates a new vehicle record in the catalog.
   * Validates brand existence and enforces VIN uniqueness.
   */
  async create(dto: CreateVehicleDto) {
    // 1. Validate that the referenced brand exists
    const brand = await this.prisma.brand.findUnique({
      where: { id: dto.brandId },
    });
    if (!brand) {
      throw new BadRequestException(`Brand with ID '${dto.brandId}' does not exist`);
    }

    // 2. Validate VIN uniqueness if provided
    const cleanVin = dto.vin?.trim() || null;
    if (cleanVin) {
      const existingVin = await this.prisma.vehicle.findUnique({
        where: { vin: cleanVin },
      });
      if (existingVin) {
        throw new ConflictException(`A vehicle with VIN '${cleanVin}' already exists`);
      }
    }

    // 3. Resolve defaults
    const isPriceOnRequest =
      dto.isPriceOnRequest !== undefined
        ? dto.isPriceOnRequest
        : dto.price === undefined || dto.price === null;

    const price =
      dto.price !== undefined && dto.price !== null ? new Prisma.Decimal(dto.price) : null;

    // 4. Create vehicle record
    const vehicle = await this.prisma.vehicle.create({
      data: {
        brandId: dto.brandId,
        model: dto.model.trim(),
        trim: dto.trim?.trim() || null,
        year: dto.year,
        price,
        isPriceOnRequest,
        currency: dto.currency || 'USD',
        mileage: dto.mileage ?? 0,
        mileageUnit: dto.mileageUnit || 'km',
        bodyType: dto.bodyType,
        fuelType: dto.fuelType,
        transmission: dto.transmission,
        drivetrain: dto.drivetrain?.trim() || null,
        engineSize: dto.engineSize?.trim() || null,
        powerHp: dto.powerHp ?? null,
        exteriorColor: dto.exteriorColor.trim(),
        interiorColor: dto.interiorColor.trim(),
        vin: cleanVin,
        status: dto.status || VehicleStatus.AVAILABLE,
        isFeatured: dto.isFeatured ?? false,
        isPublished: dto.isPublished ?? false,
        specifications: (dto.specifications as Prisma.InputJsonValue) ?? Prisma.DbNull,
        descriptionEn: dto.descriptionEn?.trim() || null,
        descriptionAr: dto.descriptionAr?.trim() || null,
      },
      include: {
        brand: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
        _count: {
          select: {
            inquiries: true,
            appointments: true,
            images: true,
          },
        },
      },
    });

    return this.formatAdminVehicle(vehicle);
  }

  /**
   * Updates an existing vehicle record.
   * Validates updated brand and verifies VIN uniqueness against other vehicles.
   */
  async update(id: string, dto: UpdateVehicleDto) {
    // 1. Verify existence of the target vehicle
    const existingVehicle = await this.prisma.vehicle.findUnique({
      where: { id },
    });
    if (!existingVehicle) {
      throw new NotFoundException(`Vehicle with ID '${id}' was not found`);
    }

    // 2. Validate brand if brandId is being updated
    if (dto.brandId && dto.brandId !== existingVehicle.brandId) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brandId },
      });
      if (!brand) {
        throw new BadRequestException(`Brand with ID '${dto.brandId}' does not exist`);
      }
    }

    // 3. Validate VIN uniqueness if VIN is being updated
    let cleanVin: string | null | undefined = undefined;
    if (dto.vin !== undefined) {
      cleanVin = dto.vin ? dto.vin.trim() : null;
      if (cleanVin && cleanVin !== existingVehicle.vin) {
        const vinCollision = await this.prisma.vehicle.findUnique({
          where: { vin: cleanVin },
        });
        if (vinCollision && vinCollision.id !== id) {
          throw new ConflictException(`A vehicle with VIN '${cleanVin}' already exists`);
        }
      }
    }

    // 4. Build update payload
    const data: Prisma.VehicleUpdateInput = {};

    if (dto.brandId) data.brand = { connect: { id: dto.brandId } };
    if (dto.model !== undefined) data.model = dto.model.trim();
    if (dto.trim !== undefined) data.trim = dto.trim ? dto.trim.trim() : null;
    if (dto.year !== undefined) data.year = dto.year;

    if (dto.price !== undefined) {
      data.price = dto.price !== null ? new Prisma.Decimal(dto.price) : null;
      if (dto.isPriceOnRequest === undefined && dto.price === null) {
        data.isPriceOnRequest = true;
      }
    }

    if (dto.isPriceOnRequest !== undefined) {
      data.isPriceOnRequest = dto.isPriceOnRequest;
    }

    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.mileage !== undefined) data.mileage = dto.mileage;
    if (dto.mileageUnit !== undefined) data.mileageUnit = dto.mileageUnit;
    if (dto.bodyType !== undefined) data.bodyType = dto.bodyType;
    if (dto.fuelType !== undefined) data.fuelType = dto.fuelType;
    if (dto.transmission !== undefined) data.transmission = dto.transmission;
    if (dto.drivetrain !== undefined)
      data.drivetrain = dto.drivetrain ? dto.drivetrain.trim() : null;
    if (dto.engineSize !== undefined)
      data.engineSize = dto.engineSize ? dto.engineSize.trim() : null;
    if (dto.powerHp !== undefined) data.powerHp = dto.powerHp;
    if (dto.exteriorColor !== undefined) data.exteriorColor = dto.exteriorColor.trim();
    if (dto.interiorColor !== undefined) data.interiorColor = dto.interiorColor.trim();
    if (cleanVin !== undefined) data.vin = cleanVin;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.isFeatured !== undefined) data.isFeatured = dto.isFeatured;
    if (dto.isPublished !== undefined) data.isPublished = dto.isPublished;
    if (dto.specifications !== undefined) {
      data.specifications = (dto.specifications as Prisma.InputJsonValue) ?? Prisma.DbNull;
    }
    if (dto.descriptionEn !== undefined) {
      data.descriptionEn = dto.descriptionEn ? dto.descriptionEn.trim() : null;
    }
    if (dto.descriptionAr !== undefined) {
      data.descriptionAr = dto.descriptionAr ? dto.descriptionAr.trim() : null;
    }

    const updated = await this.prisma.vehicle.update({
      where: { id },
      data,
      include: {
        brand: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
        _count: {
          select: {
            inquiries: true,
            appointments: true,
            images: true,
          },
        },
      },
    });

    if (dto.isPublished !== undefined) {
      invalidateMediaPublicationCache({ vehicleId: id });
    }

    return this.formatAdminVehicle(updated);
  }

  /**
   * Safely deletes a vehicle.
   * Rejects deletion with 409 Conflict if active customer inquiries or appointments reference it.
   */
  async remove(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            inquiries: true,
            appointments: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${id}' was not found`);
    }

    if (vehicle._count.inquiries > 0 || vehicle._count.appointments > 0) {
      throw new ConflictException(
        `Cannot delete vehicle: referenced by ${vehicle._count.inquiries} inquiry(ies) and ${vehicle._count.appointments} appointment(s). Please unpublish or mark as SOLD instead.`,
      );
    }

    await this.prisma.vehicle.delete({
      where: { id },
    });

    return {
      success: true,
      id,
      message: 'Vehicle deleted successfully',
    };
  }

  /**
   * Toggles or updates the publication status of a vehicle.
   */
  async setPublicationStatus(id: string, isPublished: boolean) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      select: { id: true, model: true, isPublished: true },
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${id}' was not found`);
    }

    const updated = await this.prisma.vehicle.update({
      where: { id },
      data: { isPublished },
      select: {
        id: true,
        model: true,
        isPublished: true,
        updatedAt: true,
      },
    });

    invalidateMediaPublicationCache({ vehicleId: id });

    return {
      success: true,
      id: updated.id,
      model: updated.model,
      isPublished: updated.isPublished,
      message: `Vehicle ${updated.isPublished ? 'published' : 'unpublished'} successfully`,
      updatedAt: updated.updatedAt,
    };
  }
}
