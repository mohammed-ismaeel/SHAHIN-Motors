import { Test, TestingModule } from '@nestjs/testing';
import { AdminAppointmentsService } from './admin-appointments.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { TimezoneService } from '../../../common/timezone/timezone.service';
import { ConfigService } from '@nestjs/config';
import { AppointmentStatus, AppointmentType } from '@prisma/client';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('AdminAppointmentsService', () => {
  let service: AdminAppointmentsService;
  let prisma: {
    appointment: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
  };

  const mockAppointment = {
    id: 'apt-uuid-1',
    customerName: 'Tariq Al-Mansoor',
    email: 'tariq@example.com',
    phone: '+971501112233',
    type: AppointmentType.TEST_DRIVE,
    appointmentDate: new Date('2026-12-05T10:00:00.000Z'),
    timeSlot: '10:00 AM - 11:30 AM',
    notes: 'Interested in track configuration comparison',
    internalNotes: null,
    status: AppointmentStatus.REQUESTED,
    vehicleId: 'veh-uuid-1',
    createdAt: new Date('2026-11-20T10:00:00Z'),
    updatedAt: new Date('2026-11-20T10:00:00Z'),
    vehicle: {
      id: 'veh-uuid-1',
      model: '911 GT3 RS',
      trim: 'Weissach Package',
      year: 2024,
      price: '315000',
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
      appointment: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAppointmentsService,
        TimezoneService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'businessTimezone') return 'Asia/Damascus';
              return undefined;
            }),
          },
        },
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AdminAppointmentsService>(AdminAppointmentsService);
  });

  describe('findAll', () => {
    it('returns paginated appointment list with metadata', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { appointmentDate: 'desc' },
        }),
      );
      expect(result.items).toHaveLength(1);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('filters by search term across customerName, email, and phone', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      await service.findAll({ search: 'Tariq' });

      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { customerName: { contains: 'Tariq', mode: 'insensitive' } },
              { email: { contains: 'Tariq', mode: 'insensitive' } },
              { phone: { contains: 'Tariq', mode: 'insensitive' } },
            ],
          }),
        }),
      );
    });

    it('filters by status and appointment type', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      await service.findAll({
        status: AppointmentStatus.CONFIRMED,
        type: AppointmentType.TEST_DRIVE,
      });

      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: AppointmentStatus.CONFIRMED,
            type: AppointmentType.TEST_DRIVE,
          }),
        }),
      );
    });

    it('filters by vehicleId', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      await service.findAll({ vehicleId: 'veh-uuid-1' });

      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            vehicleId: 'veh-uuid-1',
          }),
        }),
      );
    });

    it('filters by valid appointmentDate date range', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      await service.findAll({
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      });

      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            appointmentDate: expect.objectContaining({
              gte: new Date('2026-11-30T21:00:00.000Z'),
              lte: new Date('2026-12-31T20:59:59.999Z'),
            }),
          }),
        }),
      );
    });

    it('throws BadRequestException if startDate is invalid', async () => {
      await expect(service.findAll({ startDate: 'not-a-date' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException if endDate is invalid', async () => {
      await expect(service.findAll({ endDate: 'not-a-date' })).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if startDate is after endDate', async () => {
      await expect(
        service.findAll({ startDate: '2026-12-31', endDate: '2026-12-01' }),
      ).rejects.toThrow('startDate cannot be after endDate');
    });

    it('applies allowlisted sorting fields', async () => {
      prisma.appointment.findMany.mockResolvedValue([mockAppointment]);
      prisma.appointment.count.mockResolvedValue(1);

      await service.findAll({ sortBy: 'customerName', sortOrder: 'asc' });
      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { customerName: 'asc' },
        }),
      );

      await service.findAll({ sortBy: 'status', sortOrder: 'desc' });
      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { status: 'desc' },
        }),
      );

      await service.findAll({ sortBy: 'type', sortOrder: 'asc' });
      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { type: 'asc' },
        }),
      );

      await service.findAll({ sortBy: 'createdAt', sortOrder: 'desc' });
      expect(prisma.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('returns appointment details when record exists', async () => {
      prisma.appointment.findUnique.mockResolvedValue(mockAppointment);

      const result = await service.findOne('apt-uuid-1');

      expect(prisma.appointment.findUnique).toHaveBeenCalledWith({
        where: { id: 'apt-uuid-1' },
        include: expect.any(Object),
      });
      expect(result.id).toBe('apt-uuid-1');
      expect(result.customerName).toBe('Tariq Al-Mansoor');
    });

    it('throws NotFoundException when record does not exist', async () => {
      prisma.appointment.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('successfully transitions from REQUESTED to CONFIRMED with notes', async () => {
      prisma.appointment.findUnique.mockResolvedValue({
        id: 'apt-uuid-1',
        status: AppointmentStatus.REQUESTED,
      });
      prisma.appointment.update.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
        internalNotes: 'Client confirmed attendance',
      });

      const result = await service.updateStatus('apt-uuid-1', {
        status: AppointmentStatus.CONFIRMED,
        internalNotes: 'Client confirmed attendance',
      });

      expect(prisma.appointment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'apt-uuid-1' },
          data: {
            status: AppointmentStatus.CONFIRMED,
            internalNotes: 'Client confirmed attendance',
          },
        }),
      );
      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('successfully updates notes when status remains the same', async () => {
      prisma.appointment.findUnique.mockResolvedValue({
        id: 'apt-uuid-1',
        status: AppointmentStatus.REQUESTED,
      });
      prisma.appointment.update.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.REQUESTED,
        internalNotes: 'Updated follow-up note',
      });

      const result = await service.updateStatus('apt-uuid-1', {
        status: AppointmentStatus.REQUESTED,
        internalNotes: 'Updated follow-up note',
      });

      expect(result.status).toBe(AppointmentStatus.REQUESTED);
    });

    it('rejects invalid status transitions with BadRequestException', async () => {
      prisma.appointment.findUnique.mockResolvedValue({
        id: 'apt-uuid-1',
        status: AppointmentStatus.COMPLETED,
      });

      // COMPLETED only allows CONFIRMED (correction); CANCELLED is prohibited
      await expect(
        service.updateStatus('apt-uuid-1', {
          status: AppointmentStatus.CANCELLED,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when appointment to update does not exist', async () => {
      prisma.appointment.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus('non-existent-id', {
          status: AppointmentStatus.CONFIRMED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateNotes', () => {
    it('successfully updates internal staff notes', async () => {
      prisma.appointment.findUnique.mockResolvedValue({ id: 'apt-uuid-1' });
      prisma.appointment.update.mockResolvedValue({
        ...mockAppointment,
        internalNotes: 'VIP preparation complete',
      });

      const result = await service.updateNotes('apt-uuid-1', {
        internalNotes: 'VIP preparation complete',
      });

      expect(prisma.appointment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'apt-uuid-1' },
          data: { internalNotes: 'VIP preparation complete' },
        }),
      );
      expect(result.internalNotes).toBe('VIP preparation complete');
    });

    it('allows clearing internal notes with null or whitespace', async () => {
      prisma.appointment.findUnique.mockResolvedValue({ id: 'apt-uuid-1' });
      prisma.appointment.update.mockResolvedValue({
        ...mockAppointment,
        internalNotes: null,
      });

      await service.updateNotes('apt-uuid-1', { internalNotes: '   ' });

      expect(prisma.appointment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'apt-uuid-1' },
          data: { internalNotes: null },
        }),
      );
    });

    it('throws NotFoundException when appointment does not exist', async () => {
      prisma.appointment.findUnique.mockResolvedValue(null);

      await expect(
        service.updateNotes('non-existent-id', { internalNotes: 'Some note' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
