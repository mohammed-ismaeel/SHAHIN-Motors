import { Test, TestingModule } from '@nestjs/testing';
import { BrandsService } from './brands.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('BrandsService', () => {
  let service: BrandsService;
  let prisma: PrismaService;

  const mockBrand = {
    id: 'brand-1',
    name: 'Porsche',
    slug: 'porsche',
    country: 'Germany',
    logoUrl: 'https://example.com/porsche.png',
    description: 'German performance manufacturer',
    createdAt: new Date(),
    updatedAt: new Date(),
    _count: { vehicles: 12 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandsService,
        {
          provide: PrismaService,
          useValue: {
            brand: {
              findMany: jest.fn().mockResolvedValue([mockBrand]),
              findUnique: jest.fn().mockImplementation(({ where }: { where: { slug: string } }) => {
                if (where.slug === 'porsche') {
                  return Promise.resolve({ ...mockBrand, vehicles: [] });
                }
                return Promise.resolve(null);
              }),
            },
          },
        },
      ],
    }).compile();

    service = module.get<BrandsService>(BrandsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all brands with filtering', async () => {
    const result = await service.findAll({ search: 'Porsche' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Porsche');
    expect(prisma.brand.findMany).toHaveBeenCalled();
  });

  it('should return brand by slug', async () => {
    const brand = await service.findBySlug('porsche');
    expect(brand.slug).toBe('porsche');
  });

  it('should throw NotFoundException if brand slug is not found', async () => {
    await expect(service.findBySlug('unknown-brand')).rejects.toThrow(NotFoundException);
  });
});
