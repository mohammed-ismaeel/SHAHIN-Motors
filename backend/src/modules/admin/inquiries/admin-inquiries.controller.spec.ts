import { Test, TestingModule } from '@nestjs/testing';
import { AdminInquiriesController } from './admin-inquiries.controller';
import { AdminInquiriesService } from './admin-inquiries.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { InquiryStatus } from '@prisma/client';

describe('AdminInquiriesController', () => {
  let controller: AdminInquiriesController;
  let service: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    updateStatus: jest.Mock;
    updateNotes: jest.Mock;
  };

  const mockInquiry = {
    id: 'inq-uuid-1',
    customerName: 'Alexander Wright',
    email: 'alexander@example.com',
    phone: '+1 555-0199',
    message: 'Interested in the 911 GT3 RS',
    preferredContactMethod: 'EMAIL',
    status: InquiryStatus.PENDING,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    service = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      updateStatus: jest.fn(),
      updateNotes: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminInquiriesController],
      providers: [
        {
          provide: AdminInquiriesService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminInquiriesController>(AdminInquiriesController);
  });

  it('verifies guards and delegates findAll to service', async () => {
    const guards = Reflect.getMetadata('__guards__', AdminInquiriesController);
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(OwnerGuard);

    service.findAll.mockResolvedValue({
      items: [mockInquiry],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    const result = await controller.findAll({ page: 1, limit: 10 });
    expect(service.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('inq-uuid-1');
  });

  it('delegates findOne to service', async () => {
    service.findOne.mockResolvedValue(mockInquiry);

    const result = await controller.findOne('inq-uuid-1');
    expect(service.findOne).toHaveBeenCalledWith('inq-uuid-1');
    expect(result.customerName).toBe('Alexander Wright');
  });

  it('delegates updateStatus to service', async () => {
    const updated = { ...mockInquiry, status: InquiryStatus.CONTACTED, notes: 'Called client' };
    service.updateStatus.mockResolvedValue(updated);

    const result = await controller.updateStatus('inq-uuid-1', {
      status: InquiryStatus.CONTACTED,
      notes: 'Called client',
    });
    expect(service.updateStatus).toHaveBeenCalledWith('inq-uuid-1', {
      status: InquiryStatus.CONTACTED,
      notes: 'Called client',
    });
    expect(result.status).toBe(InquiryStatus.CONTACTED);
  });

  it('delegates updateNotes to service', async () => {
    const updated = { ...mockInquiry, notes: 'Internal memo note' };
    service.updateNotes.mockResolvedValue(updated);

    const result = await controller.updateNotes('inq-uuid-1', {
      notes: 'Internal memo note',
    });
    expect(service.updateNotes).toHaveBeenCalledWith('inq-uuid-1', {
      notes: 'Internal memo note',
    });
    expect(result.notes).toBe('Internal memo note');
  });
});
