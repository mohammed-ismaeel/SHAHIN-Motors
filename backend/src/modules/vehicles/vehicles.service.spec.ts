import { Test, TestingModule } from '@nestjs/testing';
import { VehiclesService } from './vehicles.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { BodyType, FuelType, Transmission, VehicleStatus } from '@prisma/client';

describe('VehiclesService', () => {
  let service: VehiclesService;
  let prisma: PrismaService;

  const mockVehicle = {
    id: 'veh-1',
    brandId: 'brand-1',
    model: '911 GT3 RS',
    trim: 'Weissach Package',
    year: 2024,
    price: 320000,
    currency: 'USD',
    mileage: 1500,
    mileageUnit: 'km',
    bodyType: BodyType.COUPE,
    fuelType: FuelType.PETROL,
    transmission: Transmission.DUAL_CLUTCH,
    drivetrain: 'RWD',
    engineSize: '4.0L Flat-6',
    powerHp: 518,
    exteriorColor: 'Arctic Grey',
    interiorColor: 'Black / Guard Red',
    vin: 'WP0AF2A97RS123456',
    status: VehicleStatus.AVAILABLE,
    isFeatured: true,
    specifications: {},
    descriptionEn: 'High performance track weapon',
    descriptionAr: 'سيارة رياضية فائقة الأداء',
    createdAt: new Date(),
    updatedAt: new Date(),
    brand: { id: 'brand-1', name: 'Porsche', slug: 'porsche' },
    images: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehiclesService,
        {
          provide: PrismaService,
          useValue: {
            vehicle: {
              findMany: jest.fn().mockResolvedValue([mockVehicle]),
              count: jest.fn().mockResolvedValue(1),
              findUnique: jest.fn().mockImplementation(({ where }: { where: { id: string } }) => {
                if (where.id === 'veh-1') {
                  return Promise.resolve(mockVehicle);
                }
                return Promise.resolve(null);
              }),
            },
          },
        },
      ],
    }).compile();

    service = module.get<VehiclesService>(VehiclesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return paginated vehicle list', async () => {
    const result = await service.findAll({ isFeatured: true, page: 1, limit: 10 });
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.meta.page).toBe(1);
    expect(result.items[0].model).toBe('911 GT3 RS');
    expect(prisma.vehicle.findMany).toHaveBeenCalled();
  });

  it('should find vehicle by ID', async () => {
    const vehicle = await service.findOne('veh-1');
    expect(vehicle.id).toBe('veh-1');
    expect(vehicle.model).toBe('911 GT3 RS');
  });

  it('should throw NotFoundException when vehicle is not found', async () => {
    await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
  });
});
