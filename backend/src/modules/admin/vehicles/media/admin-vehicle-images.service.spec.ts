import { Test, TestingModule } from '@nestjs/testing';
import { AdminVehicleImagesService } from './admin-vehicle-images.service';
import { PrismaService } from '../../../../prisma/prisma.service';
import { LocalStorageService } from '../../../media/storage/local-storage.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { StorageFile } from '../../../media/storage/storage.interface';

describe('AdminVehicleImagesService', () => {
  let service: AdminVehicleImagesService;
  let prisma: {
    vehicle: { findUnique: jest.Mock };
    vehicleImage: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      aggregate: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let storage: {
    validateFile: jest.Mock;
    saveFile: jest.Mock;
    deleteFile: jest.Mock;
  };

  const mockVehicle = {
    id: 'veh-uuid-1',
    model: '911 GT3 RS',
  };

  const mockImage1 = {
    id: 'img-uuid-1',
    vehicleId: 'veh-uuid-1',
    url: 'http://localhost:4000/uploads/vehicles/img-1.jpg',
    altText: '911 GT3 RS - Photo 1',
    isPrimary: true,
    sortOrder: 0,
    createdAt: new Date(),
  };

  const mockImage2 = {
    id: 'img-uuid-2',
    vehicleId: 'veh-uuid-1',
    url: 'http://localhost:4000/uploads/vehicles/img-2.jpg',
    altText: '911 GT3 RS - Photo 2',
    isPrimary: false,
    sortOrder: 1,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      vehicle: { findUnique: jest.fn() },
      vehicleImage: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        aggregate: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn().mockImplementation(async (arg) => {
        if (typeof arg === 'function') {
          const tx = {
            ...prisma.vehicleImage,
            vehicleImage: prisma.vehicleImage,
            $queryRaw: jest.fn().mockResolvedValue([]),
          };
          return arg(tx);
        }
        return Promise.all(arg);
      }),
    };

    storage = {
      validateFile: jest.fn(),
      saveFile: jest.fn(),
      deleteFile: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminVehicleImagesService,
        { provide: PrismaService, useValue: prisma },
        { provide: LocalStorageService, useValue: storage },
      ],
    }).compile();

    service = module.get<AdminVehicleImagesService>(AdminVehicleImagesService);
  });

  describe('uploadImages', () => {
    const validFile: StorageFile = {
      fieldname: 'files',
      originalname: 'car.jpg',
      encoding: '7bit',
      mimetype: 'image/jpeg',
      size: 1024,
      buffer: Buffer.from([0xff, 0xd8, 0xff]),
    };

    it('successfully uploads images, sets first image as primary if none exists', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(null); // No primary exists yet
      prisma.vehicleImage.aggregate.mockResolvedValue({ _max: { sortOrder: null } });

      storage.validateFile.mockReturnValue({ isValid: true, extension: '.jpg' });
      storage.saveFile.mockResolvedValue({
        id: 'saved-file-1',
        filename: 'saved-file-1.jpg',
        path: '/tmp/saved-file-1.jpg',
        url: 'http://localhost:4000/uploads/vehicles/saved-file-1.jpg',
        size: 1024,
        mimeType: 'image/jpeg',
      });

      prisma.vehicleImage.create.mockResolvedValue(mockImage1);

      const result = await service.uploadImages(mockVehicle.id, [validFile]);

      expect(prisma.vehicle.findUnique).toHaveBeenCalledWith({ where: { id: mockVehicle.id } });
      expect(storage.saveFile).toHaveBeenCalled();
      expect(prisma.vehicleImage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          vehicleId: mockVehicle.id,
          isPrimary: true, // First image becomes primary
          sortOrder: 0,
        }),
      });
      expect(result).toHaveLength(1);
    });

    it('throws NotFoundException if vehicle does not exist', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.uploadImages('nonexistent', [validFile])).rejects.toThrow(
        NotFoundException,
      );
      expect(storage.saveFile).not.toHaveBeenCalled();
    });

    it('throws BadRequestException if any file validation fails', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      storage.validateFile.mockReturnValue({
        isValid: false,
        error: 'SVG images are strictly prohibited',
      });

      await expect(service.uploadImages(mockVehicle.id, [validFile])).rejects.toThrow(
        BadRequestException,
      );
      expect(storage.saveFile).not.toHaveBeenCalled();
    });

    it('rolls back stored files if database transaction throws', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(null);
      prisma.vehicleImage.aggregate.mockResolvedValue({ _max: { sortOrder: null } });

      storage.validateFile.mockReturnValue({ isValid: true, extension: '.jpg' });
      storage.saveFile.mockResolvedValue({
        id: 'file-1',
        filename: 'f1.jpg',
        path: '/tmp/f1.jpg',
        url: 'http://localhost:4000/uploads/vehicles/f1.jpg',
        size: 1024,
        mimeType: 'image/jpeg',
      });

      prisma.$transaction.mockRejectedValue(new Error('Database Connection Lost'));

      await expect(service.uploadImages(mockVehicle.id, [validFile])).rejects.toThrow(
        'Database Connection Lost',
      );
      expect(storage.deleteFile).toHaveBeenCalledWith('/tmp/f1.jpg');
    });
  });

  describe('reorderImages', () => {
    it('successfully reorders vehicle images transactionally with row lock', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findMany
        .mockResolvedValueOnce([{ id: 'img-uuid-1' }, { id: 'img-uuid-2' }])
        .mockResolvedValueOnce([mockImage2, mockImage1]);

      const result = await service.reorderImages(mockVehicle.id, ['img-uuid-2', 'img-uuid-1']);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.vehicleImage.update).toHaveBeenCalledWith({
        where: { id: 'img-uuid-2' },
        data: { sortOrder: 0 },
      });
      expect(prisma.vehicleImage.update).toHaveBeenCalledWith({
        where: { id: 'img-uuid-1' },
        data: { sortOrder: 1 },
      });
      expect(result).toHaveLength(2);
    });

    it('throws BadRequestException if duplicate image IDs are provided', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);

      await expect(
        service.reorderImages(mockVehicle.id, ['img-uuid-1', 'img-uuid-1']),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if foreign or missing image ID is passed', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findMany.mockResolvedValue([{ id: 'img-uuid-1' }, { id: 'img-uuid-2' }]);

      await expect(
        service.reorderImages(mockVehicle.id, ['img-uuid-1', 'foreign-id']),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('setPrimaryImage', () => {
    it('transactionally resets others and sets the chosen image as primary with row lock', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(mockImage2);
      prisma.vehicleImage.findMany.mockResolvedValue([mockImage2, mockImage1]);

      const result = await service.setPrimaryImage(mockVehicle.id, mockImage2.id);

      expect(prisma.vehicleImage.updateMany).toHaveBeenCalledWith({
        where: { vehicleId: mockVehicle.id, isPrimary: true },
        data: { isPrimary: false },
      });
      expect(prisma.vehicleImage.update).toHaveBeenCalledWith({
        where: { id: mockImage2.id },
        data: { isPrimary: true },
      });
      expect(result).toHaveLength(2);
    });

    it('throws NotFoundException if target image does not belong to vehicle', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(null);

      await expect(service.setPrimaryImage(mockVehicle.id, 'unknown-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteImage', () => {
    it('deletes non-primary image and deletes physical file from storage', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(mockImage2); // non-primary
      prisma.$transaction.mockImplementation(async (callback) => {
        return callback({
          $queryRaw: jest.fn().mockResolvedValue([]),
          vehicleImage: {
            findFirst: jest.fn().mockResolvedValue(mockImage2),
            delete: jest.fn().mockResolvedValue(mockImage2),
            update: jest.fn(),
          },
        });
      });

      const result = await service.deleteImage(mockVehicle.id, mockImage2.id);

      expect(result.success).toBe(true);
      expect(storage.deleteFile).toHaveBeenCalledWith(mockImage2.url);
    });

    it('automatically promotes fallback image to primary if primary image is deleted', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(mockVehicle);
      prisma.vehicleImage.findFirst.mockResolvedValue(mockImage1); // isPrimary = true

      const mockTx = {
        $queryRaw: jest.fn().mockResolvedValue([]),
        vehicleImage: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce(mockImage1) // initial lookup
            .mockResolvedValueOnce(mockImage2), // fallback lookup
          delete: jest.fn().mockResolvedValue(mockImage1),
          update: jest.fn(),
        },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      const result = await service.deleteImage(mockVehicle.id, mockImage1.id);

      expect(result.success).toBe(true);
      expect(mockTx.vehicleImage.delete).toHaveBeenCalledWith({ where: { id: mockImage1.id } });
      expect(mockTx.vehicleImage.update).toHaveBeenCalledWith({
        where: { id: mockImage2.id },
        data: { isPrimary: true }, // fallback promoted
      });
      expect(storage.deleteFile).toHaveBeenCalledWith(mockImage1.url);
    });
  });
});
