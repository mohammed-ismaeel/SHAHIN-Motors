import { Test, TestingModule } from '@nestjs/testing';
import { AdminBrandsService } from './admin-brands.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { LocalStorageService } from '../../media/storage/local-storage.service';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { StorageFile } from '../../media/storage/storage.interface';

describe('AdminBrandsService', () => {
  let service: AdminBrandsService;
  let prisma: {
    brand: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    vehicle: {
      count: jest.Mock;
    };
  };
  let storageService: {
    validateFile: jest.Mock;
    saveFile: jest.Mock;
    deleteFile: jest.Mock;
  };

  const mockBrand = {
    id: 'b-uuid-1',
    name: 'Ferrari',
    slug: 'ferrari',
    country: 'Italy',
    description: 'Italian luxury sports car manufacturer',
    logoUrl: 'http://localhost:4000/uploads/brands/ferrari.png',
    isPublished: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    _count: {
      vehicles: 3,
    },
  };

  beforeEach(async () => {
    prisma = {
      brand: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      vehicle: {
        count: jest.fn(),
      },
    };

    storageService = {
      validateFile: jest.fn(),
      saveFile: jest.fn(),
      deleteFile: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBrandsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: LocalStorageService,
          useValue: storageService,
        },
      ],
    }).compile();

    service = module.get<AdminBrandsService>(AdminBrandsService);
  });

  describe('findAll', () => {
    it('returns paginated brands matching search query and filters', async () => {
      prisma.brand.findMany.mockResolvedValue([mockBrand]);
      prisma.brand.count.mockResolvedValue(1);

      const result = (await service.findAll({
        page: 1,
        limit: 10,
        search: 'Ferrari',
        isPublished: true,
      })) as {
        items: (typeof mockBrand)[];
        meta: Record<string, unknown>;
      };

      expect(result.items).toHaveLength(1);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
      expect(prisma.brand.findMany).toHaveBeenCalled();
    });

    it('returns an unpaginated array when query.all is true', async () => {
      prisma.brand.findMany.mockResolvedValue([mockBrand]);

      const result = await service.findAll({ all: true });

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(prisma.brand.count).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns a brand by ID with vehicle counts', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);

      const result = await service.findOne(mockBrand.id);

      expect(result).toEqual(mockBrand);
      expect(prisma.brand.findUnique).toHaveBeenCalledWith({
        where: { id: mockBrand.id },
        include: { _count: { select: { vehicles: true } } },
      });
    });

    it('throws NotFoundException if brand does not exist', async () => {
      prisma.brand.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a brand and auto-generates slug from name if omitted', async () => {
      prisma.brand.findFirst.mockResolvedValue(null); // No name collision
      prisma.brand.findUnique.mockResolvedValue(null); // No slug collision
      prisma.brand.create.mockResolvedValue({
        ...mockBrand,
        name: 'Aston Martin',
        slug: 'aston-martin',
      });

      const result = await service.create({
        name: 'Aston Martin',
        country: 'United Kingdom',
      });

      expect(result.slug).toBe('aston-martin');
      expect(prisma.brand.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Aston Martin',
          slug: 'aston-martin',
          country: 'United Kingdom',
        }),
        include: { _count: { select: { vehicles: true } } },
      });
    });

    it('throws ConflictException if brand name already exists', async () => {
      prisma.brand.findFirst.mockResolvedValue(mockBrand);

      await expect(
        service.create({
          name: 'Ferrari',
          country: 'Italy',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException if provided slug already exists', async () => {
      prisma.brand.findFirst.mockResolvedValue(null); // Unique name
      prisma.brand.findUnique.mockResolvedValue(mockBrand); // Slug collision

      await expect(
        service.create({
          name: 'Ferrari Speciale',
          slug: 'ferrari',
          country: 'Italy',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('updates brand information and checks uniqueness', async () => {
      prisma.brand.findUnique
        .mockResolvedValueOnce(mockBrand) // findOne lookup
        .mockResolvedValueOnce(null); // slug check
      prisma.brand.findFirst.mockResolvedValue(null); // name check
      prisma.brand.update.mockResolvedValue({
        ...mockBrand,
        country: 'Monaco',
      });

      const result = await service.update(mockBrand.id, {
        country: 'Monaco',
      });

      expect(result.country).toBe('Monaco');
      expect(prisma.brand.update).toHaveBeenCalled();
    });

    it('throws ConflictException if updating to a name taken by another brand', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      prisma.brand.findFirst.mockResolvedValue({ id: 'other-brand', name: 'Porsche' });

      await expect(
        service.update(mockBrand.id, {
          name: 'Porsche',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('throws ConflictException (HTTP 409) if brand has associated vehicles', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      prisma.vehicle.count.mockResolvedValue(3); // 3 vehicles linked

      await expect(service.delete(mockBrand.id)).rejects.toThrow(ConflictException);
      expect(prisma.brand.delete).not.toHaveBeenCalled();
    });

    it('deletes brand and unlinks physical logo file when no vehicles are associated', async () => {
      prisma.brand.findUnique.mockResolvedValue({
        ...mockBrand,
        _count: { vehicles: 0 },
      });
      prisma.vehicle.count.mockResolvedValue(0);
      prisma.brand.delete.mockResolvedValue(mockBrand);

      const result = await service.delete(mockBrand.id);

      expect(result.success).toBe(true);
      expect(prisma.brand.delete).toHaveBeenCalledWith({ where: { id: mockBrand.id } });
      expect(storageService.deleteFile).toHaveBeenCalledWith(mockBrand.logoUrl);
    });
  });

  describe('setPublished', () => {
    it('updates publication status', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      prisma.brand.update.mockResolvedValue({ ...mockBrand, isPublished: false });

      const result = await service.setPublished(mockBrand.id, false);

      expect(result.isPublished).toBe(false);
      expect(prisma.brand.update).toHaveBeenCalledWith({
        where: { id: mockBrand.id },
        data: { isPublished: false },
        include: { _count: { select: { vehicles: true } } },
      });
    });
  });

  describe('uploadLogo', () => {
    const validFile: StorageFile = {
      fieldname: 'file',
      originalname: 'logo.png',
      encoding: '7bit',
      mimetype: 'image/png',
      size: 1024,
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    };

    it('validates, stores logo, unlinks old logo, and updates brand record', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      storageService.validateFile.mockReturnValue({ isValid: true });
      storageService.saveFile.mockResolvedValue({
        id: 'new-logo',
        url: 'http://localhost:4000/uploads/brands/new-logo.png',
      });
      prisma.brand.update.mockResolvedValue({
        ...mockBrand,
        logoUrl: 'http://localhost:4000/uploads/brands/new-logo.png',
      });

      const result = await service.uploadLogo(mockBrand.id, validFile);

      expect(storageService.validateFile).toHaveBeenCalledWith(validFile);
      expect(storageService.saveFile).toHaveBeenCalledWith(validFile, 'brands');
      expect(storageService.deleteFile).toHaveBeenCalledWith(mockBrand.logoUrl);
      expect(result.logoUrl).toBe('http://localhost:4000/uploads/brands/new-logo.png');
    });

    it('throws BadRequestException if validation fails', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      storageService.validateFile.mockReturnValue({
        isValid: false,
        error: 'SVG prohibited',
      });

      await expect(service.uploadLogo(mockBrand.id, validFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rolls back and deletes newly saved physical logo file if database update fails', async () => {
      prisma.brand.findUnique.mockResolvedValue(mockBrand);
      storageService.validateFile.mockReturnValue({ isValid: true });
      storageService.saveFile.mockResolvedValue({
        id: 'new-logo',
        path: 'C:\\uploads\\brands\\new-logo.webp',
        url: 'http://localhost:4000/uploads/brands/new-logo.webp',
      });
      prisma.brand.update.mockRejectedValue(new Error('Database connection lost'));

      await expect(service.uploadLogo(mockBrand.id, validFile)).rejects.toThrow(
        'Database connection lost',
      );

      // Verify physical rollback of newly stored file
      expect(storageService.deleteFile).toHaveBeenCalledWith('C:\\uploads\\brands\\new-logo.webp');
    });
  });
});
