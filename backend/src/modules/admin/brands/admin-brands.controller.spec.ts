import { Test, TestingModule } from '@nestjs/testing';
import { AdminBrandsController } from './admin-brands.controller';
import { AdminBrandsService } from './admin-brands.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';

describe('AdminBrandsController', () => {
  let controller: AdminBrandsController;
  let service: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    setPublished: jest.Mock;
    uploadLogo: jest.Mock;
  };

  const mockBrand = {
    id: 'b-uuid-1',
    name: 'Porsche',
    slug: 'porsche',
    country: 'Germany',
    isPublished: true,
  };

  beforeEach(async () => {
    service = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      setPublished: jest.fn(),
      uploadLogo: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminBrandsController],
      providers: [
        {
          provide: AdminBrandsService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminBrandsController>(AdminBrandsController);
  });

  it('verifies guards and delegates findAll to service', async () => {
    const guards = Reflect.getMetadata('__guards__', AdminBrandsController);
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(OwnerGuard);

    service.findAll.mockResolvedValue({ items: [mockBrand], meta: {} });
    const result = (await controller.findAll({})) as {
      items: (typeof mockBrand)[];
      meta: Record<string, unknown>;
    };

    expect(result.items).toEqual([mockBrand]);
    expect(service.findAll).toHaveBeenCalledWith({});
  });

  it('delegates findOne to service', async () => {
    service.findOne.mockResolvedValue(mockBrand);
    const result = await controller.findOne(mockBrand.id);

    expect(result).toEqual(mockBrand);
    expect(service.findOne).toHaveBeenCalledWith(mockBrand.id);
  });

  it('delegates create to service', async () => {
    const createDto = { name: 'Porsche', country: 'Germany' };
    service.create.mockResolvedValue(mockBrand);
    const result = await controller.create(createDto);

    expect(result).toEqual(mockBrand);
    expect(service.create).toHaveBeenCalledWith(createDto);
  });

  it('delegates update to service', async () => {
    const updateDto = { country: 'Austria' };
    service.update.mockResolvedValue({ ...mockBrand, country: 'Austria' });
    const result = await controller.update(mockBrand.id, updateDto);

    expect(result.country).toBe('Austria');
    expect(service.update).toHaveBeenCalledWith(mockBrand.id, updateDto);
  });

  it('delegates delete to service', async () => {
    service.delete.mockResolvedValue({ success: true, id: mockBrand.id });
    const result = await controller.delete(mockBrand.id);

    expect(result.success).toBe(true);
    expect(service.delete).toHaveBeenCalledWith(mockBrand.id);
  });

  it('delegates setPublished to service', async () => {
    service.setPublished.mockResolvedValue({ ...mockBrand, isPublished: false });
    const result = await controller.setPublished(mockBrand.id, { isPublished: false });

    expect(result.isPublished).toBe(false);
    expect(service.setPublished).toHaveBeenCalledWith(mockBrand.id, false);
  });
});
