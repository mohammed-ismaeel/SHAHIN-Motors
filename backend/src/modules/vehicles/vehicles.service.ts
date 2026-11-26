import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import { Prisma, VehicleStatus } from '@prisma/client';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Sanitizes a raw Prisma vehicle record for public client consumption:
   * - Omit sensitive internal metadata (e.g. raw VIN is excluded from public responses)
   * - Standardize price-on-request flag
   * - Provide convenient primaryImage reference
   */
  private formatPublicVehicle<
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
      vin?: string | null;
    },
  >(
    vehicle: T,
  ): Omit<T, 'vin'> & {
    isPriceOnRequest: boolean;
    price: string | null;
    primaryImage: {
      id: string;
      url: string;
      altText: string | null;
      isPrimary: boolean;
      sortOrder: number;
    } | null;
  } {
    const publicData = { ...vehicle };
    delete (publicData as { vin?: string | null }).vin;

    const isPriceOnRequest = Boolean(
      vehicle.isPriceOnRequest || vehicle.price === null || vehicle.price === undefined,
    );

    const primaryImage =
      vehicle.images && vehicle.images.length > 0
        ? vehicle.images.find((img) => img.isPrimary) || vehicle.images[0]
        : null;

    return {
      ...publicData,
      isPriceOnRequest,
      price: isPriceOnRequest || !vehicle.price ? null : vehicle.price.toString(),
      primaryImage,
    };
  }

  async findAll(query: VehicleQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;
    const skip = (page - 1) * limit;

    // Strict publication & status enforcement for public inventory:
    // 1. Must be explicitly published
    // 2. Associated brand must be published
    // 3. Status must be AVAILABLE or RESERVED (SOLD is excluded from public access)
    const where: Prisma.VehicleWhereInput = {
      isPublished: true,
      brand: {
        isPublished: true,
        ...(query.brandSlug ? { slug: query.brandSlug } : {}),
      },
    };

    if (query.status) {
      where.status = query.status as VehicleStatus;
    } else {
      where.status = { in: [VehicleStatus.AVAILABLE, VehicleStatus.RESERVED] };
    }

    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured;
    }

    if (query.bodyType) {
      where.bodyType = query.bodyType;
    }

    if (query.fuelType) {
      where.fuelType = query.fuelType;
    }

    if (query.transmission) {
      where.transmission = query.transmission;
    }

    if (query.search) {
      where.OR = [
        { model: { contains: query.search, mode: 'insensitive' } },
        { trim: { contains: query.search, mode: 'insensitive' } },
        { brand: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    if (query.minYear || query.maxYear) {
      where.year = {
        gte: query.minYear,
        lte: query.maxYear,
      };
    }

    if (query.minPrice || query.maxPrice) {
      where.price = {
        gte: query.minPrice,
        lte: query.maxPrice,
      };
    }

    let orderBy: Prisma.VehicleOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sortBy === 'price_asc') {
      orderBy = { price: 'asc' };
    } else if (query.sortBy === 'price_desc') {
      orderBy = { price: 'desc' };
    } else if (query.sortBy === 'year_desc') {
      orderBy = { year: 'desc' };
    }

    const [items, total] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          brand: {
            select: { id: true, name: true, slug: true, logoUrl: true, country: true },
          },
          images: {
            orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          },
        },
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return {
      items: items.map((vehicle) => this.formatPublicVehicle(vehicle)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    // Detail endpoint enforces the identical public publication and status rules
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id,
        isPublished: true,
        brand: { isPublished: true },
        status: { in: [VehicleStatus.AVAILABLE, VehicleStatus.RESERVED] },
      },
      include: {
        brand: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID '${id}' was not found`);
    }

    return this.formatPublicVehicle(vehicle);
  }
}
