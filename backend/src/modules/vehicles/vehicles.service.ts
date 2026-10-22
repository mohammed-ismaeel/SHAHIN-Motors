import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: VehicleQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;
    const skip = (page - 1) * limit;

    const where: Prisma.VehicleWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured;
    }

    if (query.brandSlug) {
      where.brand = { slug: query.brandSlug };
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
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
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

    return vehicle;
  }
}
