import { Test, TestingModule } from '@nestjs/testing';
import { AdminVehicleImagesController } from './admin-vehicle-images.controller';
import { AdminVehicleImagesService } from './admin-vehicle-images.service';
import { JwtAuthGuard } from '../../../../modules/auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../../../modules/auth/guards/owner.guard';

describe('AdminVehicleImagesController', () => {
  let controller: AdminVehicleImagesController;
  let service: {
    uploadImages: jest.Mock;
    reorderImages: jest.Mock;
    setPrimaryImage: jest.Mock;
    deleteImage: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      uploadImages: jest.fn(),
      reorderImages: jest.fn(),
      setPrimaryImage: jest.fn(),
      deleteImage: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminVehicleImagesController],
      providers: [
        {
          provide: AdminVehicleImagesService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminVehicleImagesController>(AdminVehicleImagesController);
  });

  it('should be defined and guarded by JwtAuthGuard and OwnerGuard', () => {
    expect(controller).toBeDefined();
    const guards = Reflect.getMetadata('__guards__', AdminVehicleImagesController);
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(OwnerGuard);
  });

  it('delegates uploadImages to service', async () => {
    const mockFiles = [
      {
        fieldname: 'files',
        originalname: 'car.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 100,
        buffer: Buffer.from([]),
      },
    ];
    service.uploadImages.mockResolvedValue([{ id: 'img-1' }]);

    const result = await controller.uploadImages('v1111111-1111-1111-1111-111111111111', mockFiles);
    expect(service.uploadImages).toHaveBeenCalledWith(
      'v1111111-1111-1111-1111-111111111111',
      mockFiles,
    );
    expect(result).toEqual([{ id: 'img-1' }]);
  });

  it('delegates reorderImages to service', async () => {
    const dto = {
      imageIds: ['i1111111-1111-1111-1111-111111111111', 'i2222222-2222-2222-2222-222222222222'],
    };
    service.reorderImages.mockResolvedValue([]);

    await controller.reorderImages('v1111111-1111-1111-1111-111111111111', dto);
    expect(service.reorderImages).toHaveBeenCalledWith(
      'v1111111-1111-1111-1111-111111111111',
      dto.imageIds,
    );
  });

  it('delegates setPrimary to service', async () => {
    service.setPrimaryImage.mockResolvedValue([]);

    await controller.setPrimary(
      'v1111111-1111-1111-1111-111111111111',
      'i1111111-1111-1111-1111-111111111111',
    );
    expect(service.setPrimaryImage).toHaveBeenCalledWith(
      'v1111111-1111-1111-1111-111111111111',
      'i1111111-1111-1111-1111-111111111111',
    );
  });

  it('delegates deleteImage to service', async () => {
    service.deleteImage.mockResolvedValue({
      success: true,
      id: 'i1111111-1111-1111-1111-111111111111',
    });

    await controller.deleteImage(
      'v1111111-1111-1111-1111-111111111111',
      'i1111111-1111-1111-1111-111111111111',
    );
    expect(service.deleteImage).toHaveBeenCalledWith(
      'v1111111-1111-1111-1111-111111111111',
      'i1111111-1111-1111-1111-111111111111',
    );
  });
});
