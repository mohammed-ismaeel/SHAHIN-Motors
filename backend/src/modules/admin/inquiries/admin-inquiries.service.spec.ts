import { Test, TestingModule } from '@nestjs/testing';
import { AdminInquiriesService } from './admin-inquiries.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { InquiryStatus } from '@prisma/client';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('AdminInquiriesService', () => {
  let service: AdminInquiriesService;
  let prisma: {
    inquiry: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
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
    vehicleId: 'veh-uuid-1',
    createdAt: new Date('2026-05-10T10:00:00Z'),
    updatedAt: new Date('2026-05-10T10:00:00Z'),
    vehicle: {
      id: 'veh-uuid-1',
      model: '911 GT3 RS',
      trim: 'Weissach Package',
      year: 2024,
      price: 315000,
      currency: 'USD',
      isPublished: true,
      brand: {
        id: 'brand-uuid-1',
        name: 'Porsche',
        slug: 'porsche',
      },
    },
  };

  beforeEach(async () => {
    prisma = {
      inquiry: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminInquiriesService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AdminInquiriesService>(AdminInquiriesService);
  });

  describe('findAll', () => {
    it('returns paginated inquiry list with metadata', async () => {
      prisma.inquiry.findMany.mockResolvedValue([mockInquiry]);
      prisma.inquiry.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(prisma.inquiry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(result.items).toEqual([mockInquiry]);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('filters by search term across name, email, and phone', async () => {
      prisma.inquiry.findMany.mockResolvedValue([]);
      prisma.inquiry.count.mockResolvedValue(0);

      await service.findAll({ search: 'alexander' });

      expect(prisma.inquiry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { customerName: { contains: 'alexander', mode: 'insensitive' } },
              { email: { contains: 'alexander', mode: 'insensitive' } },
              { phone: { contains: 'alexander', mode: 'insensitive' } },
            ],
          }),
        }),
      );
    });

    it('filters by status and vehicleId', async () => {
      prisma.inquiry.findMany.mockResolvedValue([]);
      prisma.inquiry.count.mockResolvedValue(0);

      await service.findAll({
        status: InquiryStatus.CONTACTED,
        vehicleId: 'veh-uuid-1',
      });

      expect(prisma.inquiry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: InquiryStatus.CONTACTED,
            vehicleId: 'veh-uuid-1',
          }),
        }),
      );
    });

    it('filters by valid date range', async () => {
      prisma.inquiry.findMany.mockResolvedValue([]);
      prisma.inquiry.count.mockResolvedValue(0);

      await service.findAll({
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      });

      expect(prisma.inquiry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: expect.objectContaining({
              gte: new Date('2026-01-01'),
            }),
          }),
        }),
      );
    });

    it('throws BadRequestException when startDate is after endDate', async () => {
      await expect(
        service.findAll({
          startDate: '2026-12-31',
          endDate: '2026-01-01',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('returns inquiry by ID with vehicle context', async () => {
      prisma.inquiry.findUnique.mockResolvedValue(mockInquiry);

      const result = await service.findOne('inq-uuid-1');
      expect(result).toEqual(mockInquiry);
      expect(prisma.inquiry.findUnique).toHaveBeenCalledWith({
        where: { id: 'inq-uuid-1' },
        include: expect.any(Object),
      });
    });

    it('throws NotFoundException when inquiry does not exist', async () => {
      prisma.inquiry.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('successfully transitions from PENDING to CONTACTED with notes', async () => {
      prisma.inquiry.findUnique.mockResolvedValue(mockInquiry);
      prisma.inquiry.update.mockResolvedValue({
        ...mockInquiry,
        status: InquiryStatus.CONTACTED,
        notes: 'Called customer; confirmed interest',
      });

      const result = await service.updateStatus('inq-uuid-1', {
        status: InquiryStatus.CONTACTED,
        notes: 'Called customer; confirmed interest',
      });

      expect(result.status).toBe(InquiryStatus.CONTACTED);
      expect(result.notes).toBe('Called customer; confirmed interest');
      expect(prisma.inquiry.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'inq-uuid-1' },
          data: {
            status: InquiryStatus.CONTACTED,
            notes: 'Called customer; confirmed interest',
          },
        }),
      );
    });

    it('allows same-status update with notes', async () => {
      prisma.inquiry.findUnique.mockResolvedValue(mockInquiry);
      prisma.inquiry.update.mockResolvedValue({
        ...mockInquiry,
        notes: 'Updated notes while still PENDING',
      });

      const result = await service.updateStatus('inq-uuid-1', {
        status: InquiryStatus.PENDING,
        notes: 'Updated notes while still PENDING',
      });

      expect(result.status).toBe(InquiryStatus.PENDING);
    });

    it('throws BadRequestException for disallowed status transition', async () => {
      const closedInquiry = { ...mockInquiry, status: InquiryStatus.CLOSED };
      prisma.inquiry.findUnique.mockResolvedValue(closedInquiry);

      // Transitioning directly from CLOSED to RESOLVED is not allowed
      await expect(
        service.updateStatus('inq-uuid-1', {
          status: InquiryStatus.RESOLVED,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateNotes', () => {
    it('successfully updates internal notes', async () => {
      prisma.inquiry.findUnique.mockResolvedValue(mockInquiry);
      prisma.inquiry.update.mockResolvedValue({
        ...mockInquiry,
        notes: 'Customer scheduled a private viewing',
      });

      const result = await service.updateNotes('inq-uuid-1', {
        notes: 'Customer scheduled a private viewing',
      });

      expect(result.notes).toBe('Customer scheduled a private viewing');
      expect(prisma.inquiry.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'inq-uuid-1' },
          data: { notes: 'Customer scheduled a private viewing' },
        }),
      );
    });
  });
});
