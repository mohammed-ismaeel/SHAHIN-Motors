import { Test, TestingModule } from '@nestjs/testing';
import { VehiclesService } from './vehicles.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { BodyType, FuelType, Transmission, VehicleStatus } from '@prisma/client';
import { PublicVehicleStatus } from './dto/vehicle-query.dto';

describe('VehiclesService — Publication Security & Inventory Governance', () => {
  let service: VehiclesService;
  let prisma: PrismaService;

  const mockPublishedAvailable = {
    id: 'veh-pub-avail',
    brandId: 'brand-1',
    model: '911 GT3 RS',
    trim: 'Weissach Package',
    year: 2024,
    price: 285000,
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 1200,
    mileageUnit: 'km',
    bodyType: BodyType.SUPERCAR,
    fuelType: FuelType.PETROL,
    transmission: Transmission.DUAL_CLUTCH,
    drivetrain: 'RWD',
    engineSize: '4.0L Boxer',
    powerHp: 518,
    exteriorColor: 'Ice Grey Metallic',
    interiorColor: 'Black / Guard Red',
    vin: 'WP0DEVTESTSECRET1',
    status: VehicleStatus.AVAILABLE,
    isFeatured: true,
    isPublished: true,
    specifications: {},
    descriptionEn: 'Track weapon',
    descriptionAr: 'سيارة حلبات فائقة',
    createdAt: new Date(),
    updatedAt: new Date(),
    brand: { id: 'brand-1', name: 'Porsche', slug: 'porsche', country: 'Germany', logoUrl: null },
    images: [
      {
        id: 'img-1',
        vehicleId: 'veh-pub-avail',
        url: 'https://example.com/gt3rs.jpg',
        altText: '911 GT3 RS',
        isPrimary: true,
        sortOrder: 0,
        createdAt: new Date(),
      },
    ],
  };

  const mockPublishedPriceOnRequest = {
    id: 'veh-pub-por',
    brandId: 'brand-1',
    model: 'GT Black Series',
    trim: 'Track Edition',
    year: 2023,
    price: null,
    isPriceOnRequest: true,
    currency: 'USD',
    mileage: 2100,
    mileageUnit: 'km',
    bodyType: BodyType.SUPERCAR,
    fuelType: FuelType.PETROL,
    transmission: Transmission.DUAL_CLUTCH,
    drivetrain: 'RWD',
    engineSize: '4.0L V8',
    powerHp: 720,
    exteriorColor: 'Magmabeam',
    interiorColor: 'Black',
    vin: 'WDDDEVTESTSECRET2',
    status: VehicleStatus.RESERVED,
    isFeatured: true,
    isPublished: true,
    specifications: {},
    descriptionEn: 'Price on request vehicle',
    descriptionAr: 'سيارة السعر عند الطلب',
    createdAt: new Date(),
    updatedAt: new Date(),
    brand: {
      id: 'brand-1',
      name: 'Mercedes-AMG',
      slug: 'mercedes-amg',
      country: 'Germany',
      logoUrl: null,
    },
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
              findMany: jest.fn().mockImplementation(({ where }) => {
                // Ensure isPublished = true is strictly enforced in Prisma query
                if (where.isPublished !== true) {
                  return Promise.resolve([]);
                }
                return Promise.resolve([mockPublishedAvailable, mockPublishedPriceOnRequest]);
              }),
              count: jest.fn().mockImplementation(({ where }) => {
                if (where.isPublished !== true) return Promise.resolve(0);
                return Promise.resolve(2);
              }),
              findFirst: jest.fn().mockImplementation(({ where }) => {
                if (where.id === 'veh-pub-avail' && where.isPublished === true) {
                  return Promise.resolve(mockPublishedAvailable);
                }
                if (where.id === 'veh-pub-por' && where.isPublished === true) {
                  return Promise.resolve(mockPublishedPriceOnRequest);
                }
                // Unpublished or SOLD return null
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

  describe('findAll (Public Catalog)', () => {
    it('strictly enforces isPublished: true on all queries', async () => {
      await service.findAll({});
      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPublished: true,
          }),
        }),
      );
    });

    it('restricts default status to AVAILABLE and RESERVED (excludes SOLD)', async () => {
      await service.findAll({});
      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: [VehicleStatus.AVAILABLE, VehicleStatus.RESERVED] },
          }),
        }),
      );
    });

    it('allows explicit filtering by public status AVAILABLE or RESERVED', async () => {
      await service.findAll({ status: PublicVehicleStatus.RESERVED });
      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: VehicleStatus.RESERVED,
            isPublished: true,
          }),
        }),
      );
    });

    it('omits raw VIN from public catalog items', async () => {
      const result = await service.findAll({});
      for (const item of result.items) {
        expect(item).not.toHaveProperty('vin');
      }
    });

    it('correctly formats price-on-request vehicles', async () => {
      const result = await service.findAll({});
      const porVehicle = result.items.find((item) => item.id === 'veh-pub-por');
      expect(porVehicle).toBeDefined();
      expect(porVehicle?.isPriceOnRequest).toBe(true);
      expect(porVehicle?.price).toBeNull();
    });

    it('preserves valid prices as string on priced vehicles', async () => {
      const result = await service.findAll({});
      const pricedVehicle = result.items.find((item) => item.id === 'veh-pub-avail');
      expect(pricedVehicle).toBeDefined();
      expect(pricedVehicle?.isPriceOnRequest).toBe(false);
      expect(pricedVehicle?.price).toBe('285000');
    });

    it('handles vehicles with zero images gracefully (primaryImage: null)', async () => {
      const result = await service.findAll({});
      const noImageVehicle = result.items.find((item) => item.id === 'veh-pub-por');
      expect(noImageVehicle?.primaryImage).toBeNull();
    });

    it('resolves primaryImage when images are present', async () => {
      const result = await service.findAll({});
      const imageVehicle = result.items.find((item) => item.id === 'veh-pub-avail');
      expect(imageVehicle?.primaryImage?.url).toBe('https://example.com/gt3rs.jpg');
    });
  });

  describe('findOne (Public Vehicle Detail)', () => {
    it('returns published vehicle details and omits VIN', async () => {
      const vehicle = await service.findOne('veh-pub-avail');
      expect(vehicle.id).toBe('veh-pub-avail');
      expect(vehicle.model).toBe('911 GT3 RS');
      expect(vehicle).not.toHaveProperty('vin');
      expect(vehicle.isPriceOnRequest).toBe(false);
      expect(vehicle.price).toBe('285000');
    });

    it('returns 404 NotFoundException for an unpublished vehicle', async () => {
      await expect(service.findOne('veh-unpub-draft')).rejects.toThrow(NotFoundException);
    });

    it('returns 404 NotFoundException for a SOLD vehicle', async () => {
      await expect(service.findOne('veh-sold')).rejects.toThrow(NotFoundException);
    });

    it('returns 404 NotFoundException for a non-existent vehicle ID', async () => {
      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });
});
