import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BrandQueryDto } from './dto/brand-query.dto';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: BrandQueryDto) {
    const where: Record<string, unknown> = {
      isPublished: true,
    };

    if (query.country) {
      where.country = { contains: query.country, mode: 'insensitive' };
    }

    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }

    return this.prisma.brand.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            vehicles: {
              where: {
                isPublished: true,
                status: { in: ['AVAILABLE', 'RESERVED'] },
              },
            },
          },
        },
      },
    });
  }

  async findBySlug(slug: string) {
    const brand = await this.prisma.brand.findFirst({
      where: { slug, isPublished: true },
      include: {
        vehicles: {
          where: { status: 'AVAILABLE', isPublished: true },
          take: 6,
          include: {
            images: {
              where: { isPrimary: true },
              take: 1,
            },
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException(`Brand with slug '${slug}' was not found`);
    }

    // Sanitize vehicles: omit internal metadata (vin) from public brand response
    const sanitizedVehicles = brand.vehicles.map((v) => {
      const { vin: _vin, ...publicVehicle } = v as typeof v & {
        vin?: string | null;
      };
      void _vin;
      return publicVehicle;
    });

    return {
      ...brand,
      vehicles: sanitizedVehicles,
    };
  }
}
