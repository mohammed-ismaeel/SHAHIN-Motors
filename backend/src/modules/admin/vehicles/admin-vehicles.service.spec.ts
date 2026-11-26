import { Test, TestingModule } from '@nestjs/testing';
import { AdminVehiclesService } from './admin-vehicles.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { BodyType, FuelType, Transmission, VehicleStatus } from '@prisma/client';
import { AdminVehicleSortBy } from './dto/admin-vehicle-query.dto';

describe('AdminVehiclesService', () => {
  let service: AdminVehiclesService;
  let prisma: {
    vehicle: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    brand: {
      findUnique: jest.Mock;
    };
  };

  const mockBrand = {
    id: 'b1111111-1111-1111-1111-111111111111',
    name: 'Ferrari',
    slug: 'ferrari',
    country: 'Italy',
    logoUrl: 'https://example.com/ferrari.png',
    isPublished: true,
  };

  const mockVehicle = {
    id: 'v1111111-1111-1111-1111-111111111111',
    brandId: mockBrand.id,
    model: 'SF90 Stradale',
    trim: 'Assetto Fiorano',
    year: 2024,
    price: 625000,
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 500,
    mileageUnit: 'km',
    bodyType: BodyType.SUPERCAR,
    fuelType: FuelType.HYBRID,
    transmission: Transmission.DUAL_CLUTCH,
    drivetrain: 'AWD',
    engineSize: '4.0L Twin-Turbo V8 + 3 Electric Motors',
    powerHp: 986,
    exteriorColor: 'Rosso Corsa',
    interiorColor: 'Nero / Rosso',
    vin: 'ZFF88NHT0P0123456',
    status: VehicleStatus.AVAILABLE,
    isFeatured: true,
    isPublished: false,
    specifications: { topSpeed: '340 km/h', acceleration0to100: '2.5s' },
    descriptionEn: 'Flagship plug-in hybrid hypercar',
    descriptionAr: 'سيارة خارقة هجينة رائدة',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-02'),
    brand: mockBrand,
    images: [
      {
        id: 'img-1',
        vehicleId: 'v1111111-1111-1111-1111-111111111111',
        url: 'https://example.com/sf90-front.jpg',
        altText: 'SF90 Front',
        isPrimary: true,
        sortOrder: 0,
      },
      {
        id: 'img-2',
        vehicleId: 'v1111111-1111-1111-1111-111111111111',
        url: 'https://example.com/sf90-rear.jpg',
        altText: 'SF90 Rear',
        isPrimary: false,
        sortOrder: 1,
      },
    ],
    _count: {
      inquiries: 0,
      appointments: 0,
      images: 2,
    },
  };

  beforeEach(async () => {
    prisma = {
      vehicle: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      brand: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminVehiclesService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AdminVehiclesService>(AdminVehiclesService);
  });

  describe('findAll', () => {
    it('should return paginated admin vehicles with meta and include VIN and primaryImage', async () => {
      prisma.vehicle.findMany.mockResolvedValue([mockVehicle]);
      prisma.vehicle.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].vin).toBe('ZFF88NHT0P0123456'); // VIN must be preserved for admin
      expect(result.items[0].primaryImage?.url).toBe('https://example.com/sf90-front.jpg');
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('should apply search filter across model, trim, brand name, and VIN', async () => {
      prisma.vehicle.findMany.mockResolvedValue([]);
      prisma.vehicle.count.mockResolvedValue(0);

      await service.findAll({ search: 'ZFF88' });

      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { model: { contains: 'ZFF88', mode: 'insensitive' } },
              { trim: { contains: 'ZFF88', mode: 'insensitive' } },
              { brand: { name: { contains: 'ZFF88', mode: 'insensitive' } } },
              { vin: { contains: 'ZFF88', mode: 'insensitive' } },
            ],
          },
        }),
      );
    });

    it('should apply status, publication, brandId, and sorting filters', async () => {
      prisma.vehicle.findMany.mockResolvedValue([]);
      prisma.vehicle.count.mockResolvedValue(0);

      await service.findAll({
        status: VehicleStatus.SOLD,
        isPublished: false,
        brandId: mockBrand.id,
        sortBy: AdminVehicleSortBy.PRICE_DESC,
      });

      expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: VehicleStatus.SOLD,
            isPublished: false,
            brandId: mockBrand.id,
          },
          orderBy: { price: 'desc' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return complete vehicle details including VIN and specs', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);

      const result = await service.findOne(mockVehicle.id);

      expect(result.id).toBe(mockVehicle.id);
      expect(result.vin).toBe('ZFF88NHT0P0123456');
      expect(result.specifications).toEqual(mockVehicle.specifications);
      expect(result._count.images).toBe(2);
    });

    it('should throw NotFoundException when vehicle does not exist', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const createDto = {
      brandId: mockBrand.id,
      model: 'SF90 Stradale',
      trim: 'Assetto Fiorano',
      year: 2024,
      price: 625000,
      bodyType: BodyType.SUPERCAR,
      fuelType: FuelType.HYBRID,
      transmission: Transmission.DUAL_CLUTCH,
      exteriorColor: 'Rosso Corsa',
      interiorColor: 'Nero / Rosso',
      vin: 'ZFF88NHT0P0123456',
    };

    it('should create vehicle when brand exists and VIN is unique', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      prisma.vehicle.findUnique.mockResolvedValue(null);
      prisma.vehicle.create.mockResolvedValue(mockVehicle);

      const result = await service.create(createDto);

      expect(result.id).toBe(mockVehicle.id);
      expect(prisma.brand.findUnique).toHaveBeenCalledWith({ where: { id: createDto.brandId } });
      expect(prisma.vehicle.findUnique).toHaveBeenCalledWith({ where: { vin: createDto.vin } });
      expect(prisma.vehicle.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if referenced brand does not exist', async () => {
      prisma.brand.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
      expect(prisma.vehicle.create).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if VIN is already in use', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      prisma.vehicle.findUnique.mockResolvedValue({ id: 'existing-vehicle-id' });

      await expect(service.create(createDto)).rejects.toThrow(ConflictException);
      expect(prisma.vehicle.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update vehicle fields successfully', async () => {
      prisma.vehicle.findUnique.mockResolvedValueOnce(mockVehicle);
      prisma.vehicle.update.mockResolvedValue({
        ...mockVehicle,
        model: 'SF90 XX Stradale',
      });

      const result = await service.update(mockVehicle.id, { model: 'SF90 XX Stradale' });

      expect(result.model).toBe('SF90 XX Stradale');
      expect(prisma.vehicle.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if vehicle does not exist', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.update('missing-id', { model: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if updating to non-existent brandId', async () => {
      prisma.vehicle.findUnique.mockResolvedValueOnce(mockVehicle);
      prisma.brand.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockVehicle.id, { brandId: 'b2222222-2222-2222-2222-222222222222' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if updating to a VIN already taken by another vehicle', async () => {
      prisma.vehicle.findUnique
        .mockResolvedValueOnce(mockVehicle) // target vehicle
        .mockResolvedValueOnce({ id: 'other-vehicle-id', vin: 'TAKEN_VIN' }); // collision vehicle

      await expect(service.update(mockVehicle.id, { vin: 'TAKEN_VIN' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should delete vehicle safely when inquiry and appointment counts are 0', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        ...mockVehicle,
        _count: { inquiries: 0, appointments: 0 },
      });
      prisma.vehicle.delete.mockResolvedValue(mockVehicle);

      const result = await service.remove(mockVehicle.id);

      expect(result.success).toBe(true);
      expect(result.id).toBe(mockVehicle.id);
      expect(prisma.vehicle.delete).toHaveBeenCalledWith({ where: { id: mockVehicle.id } });
    });

    it('should throw ConflictException (409) if referenced by customer inquiries', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        ...mockVehicle,
        _count: { inquiries: 3, appointments: 0 },
      });

      await expect(service.remove(mockVehicle.id)).rejects.toThrow(ConflictException);
      expect(prisma.vehicle.delete).not.toHaveBeenCalled();
    });

    it('should throw ConflictException (409) if referenced by showroom appointments', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        ...mockVehicle,
        _count: { inquiries: 0, appointments: 1 },
      });

      await expect(service.remove(mockVehicle.id)).rejects.toThrow(ConflictException);
      expect(prisma.vehicle.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if vehicle does not exist', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.remove('unknown-id')).rejects.toThrow(NotFoundException);
      expect(prisma.vehicle.delete).not.toHaveBeenCalled();
    });
  });

  describe('setPublicationStatus', () => {
    it('should update publication status to true', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicle.update.mockResolvedValue({
        id: mockVehicle.id,
        model: mockVehicle.model,
        isPublished: true,
        updatedAt: new Date(),
      });

      const result = await service.setPublicationStatus(mockVehicle.id, true);

      expect(result.success).toBe(true);
      expect(result.isPublished).toBe(true);
      expect(prisma.vehicle.update).toHaveBeenCalledWith({
        where: { id: mockVehicle.id },
        data: { isPublished: true },
        select: expect.any(Object),
      });
    });

    it('should throw NotFoundException if vehicle does not exist', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.setPublicationStatus('unknown-id', true)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
