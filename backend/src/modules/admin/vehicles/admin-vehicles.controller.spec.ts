import { Test, TestingModule } from '@nestjs/testing';
import { AdminVehiclesController } from './admin-vehicles.controller';
import { AdminVehiclesService } from './admin-vehicles.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { BodyType, FuelType, Transmission, VehicleStatus } from '@prisma/client';
import { AdminVehicleSortBy } from './dto/admin-vehicle-query.dto';

describe('AdminVehiclesController', () => {
  let controller: AdminVehiclesController;
  let service: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
    setPublicationStatus: jest.Mock;
  };

  const mockVehicle = {
    id: 'v1111111-1111-1111-1111-111111111111',
    brandId: 'b1111111-1111-1111-1111-111111111111',
    model: 'SF90 Stradale',
    trim: 'Assetto Fiorano',
    year: 2024,
    price: '625000',
    isPriceOnRequest: false,
    currency: 'USD',
    vin: 'ZFF88NHT0P0123456',
    status: VehicleStatus.AVAILABLE,
    isPublished: false,
    isFeatured: true,
  };

  beforeEach(async () => {
    service = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      setPublicationStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminVehiclesController],
      providers: [
        {
          provide: AdminVehiclesService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminVehiclesController>(AdminVehiclesController);
  });

  it('should be defined and protected by JwtAuthGuard and OwnerGuard', () => {
    expect(controller).toBeDefined();

    // Verify guards metadata on controller class
    const guards = Reflect.getMetadata('__guards__', AdminVehiclesController);
    expect(guards).toBeDefined();
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(OwnerGuard);
  });

  describe('findAll', () => {
    it('should delegate to adminVehiclesService.findAll with query parameters', async () => {
      const mockResult = {
        items: [mockVehicle],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      service.findAll.mockResolvedValue(mockResult);

      const query = {
        page: 1,
        limit: 10,
        search: 'SF90',
        sortBy: AdminVehicleSortBy.CREATED_AT_DESC,
      };
      const result = await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(mockResult);
    });
  });

  describe('create', () => {
    it('should delegate to adminVehiclesService.create with validated payload', async () => {
      service.create.mockResolvedValue(mockVehicle);

      const dto = {
        brandId: 'b1111111-1111-1111-1111-111111111111',
        model: 'SF90 Stradale',
        year: 2024,
        price: 625000,
        bodyType: BodyType.SUPERCAR,
        fuelType: FuelType.HYBRID,
        transmission: Transmission.DUAL_CLUTCH,
        exteriorColor: 'Rosso Corsa',
        interiorColor: 'Nero',
        vin: 'ZFF88NHT0P0123456',
      };

      const result = await controller.create(dto);

      expect(service.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(mockVehicle);
    });
  });

  describe('findOne', () => {
    it('should delegate to adminVehiclesService.findOne with vehicle id', async () => {
      service.findOne.mockResolvedValue(mockVehicle);

      const result = await controller.findOne(mockVehicle.id);

      expect(service.findOne).toHaveBeenCalledWith(mockVehicle.id);
      expect(result).toEqual(mockVehicle);
    });
  });

  describe('update', () => {
    it('should delegate to adminVehiclesService.update with id and dto', async () => {
      const updatedVehicle = { ...mockVehicle, model: 'SF90 Spider' };
      service.update.mockResolvedValue(updatedVehicle);

      const dto = { model: 'SF90 Spider' };
      const result = await controller.update(mockVehicle.id, dto);

      expect(service.update).toHaveBeenCalledWith(mockVehicle.id, dto);
      expect(result).toEqual(updatedVehicle);
    });
  });

  describe('remove', () => {
    it('should delegate to adminVehiclesService.remove with vehicle id', async () => {
      const deleteResult = {
        success: true,
        id: mockVehicle.id,
        message: 'Vehicle deleted successfully',
      };
      service.remove.mockResolvedValue(deleteResult);

      const result = await controller.remove(mockVehicle.id);

      expect(service.remove).toHaveBeenCalledWith(mockVehicle.id);
      expect(result).toEqual(deleteResult);
    });
  });

  describe('publish', () => {
    it('should delegate to adminVehiclesService.setPublicationStatus with id and boolean flag', async () => {
      const publishResult = {
        success: true,
        id: mockVehicle.id,
        model: mockVehicle.model,
        isPublished: true,
        message: 'Vehicle published successfully',
      };
      service.setPublicationStatus.mockResolvedValue(publishResult);

      const result = await controller.publish(mockVehicle.id, { isPublished: true });

      expect(service.setPublicationStatus).toHaveBeenCalledWith(mockVehicle.id, true);
      expect(result).toEqual(publishResult);
    });
  });
});
