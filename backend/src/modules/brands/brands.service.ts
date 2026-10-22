import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BrandQueryDto } from './dto/brand-query.dto';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: BrandQueryDto) {
    const where: Record<string, unknown> = {};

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
          select: { vehicles: true },
        },
      },
    });
  }

  async findBySlug(slug: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { slug },
      include: {
        vehicles: {
          where: { status: 'AVAILABLE' },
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

    return brand;
  }
}
