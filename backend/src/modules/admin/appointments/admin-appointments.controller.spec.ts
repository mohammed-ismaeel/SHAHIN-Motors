import { Test, TestingModule } from '@nestjs/testing';
import { AdminAppointmentsController } from './admin-appointments.controller';
import { AdminAppointmentsService } from './admin-appointments.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';
import { AppointmentStatus, AppointmentType } from '@prisma/client';

describe('AdminAppointmentsController', () => {
  let controller: AdminAppointmentsController;
  let service: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    updateStatus: jest.Mock;
    updateNotes: jest.Mock;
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
      controllers: [AdminAppointmentsController],
      providers: [
        {
          provide: AdminAppointmentsService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminAppointmentsController>(AdminAppointmentsController);
  });

  it('verifies guards and delegates findAll to service', async () => {
    const guards = Reflect.getMetadata('__guards__', AdminAppointmentsController);
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(OwnerGuard);

    service.findAll.mockResolvedValue({
      items: [mockAppointment],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    const result = await controller.findAll({ page: 1, limit: 10 });
    expect(service.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('apt-uuid-1');
  });

  it('delegates findOne to service', async () => {
    service.findOne.mockResolvedValue(mockAppointment);

    const result = await controller.findOne('apt-uuid-1');
    expect(service.findOne).toHaveBeenCalledWith('apt-uuid-1');
    expect(result.customerName).toBe('Tariq Al-Mansoor');
  });

  it('delegates updateStatus to service', async () => {
    const updated = {
      ...mockAppointment,
      status: AppointmentStatus.CONFIRMED,
      internalNotes: 'Confirmed with client',
    };
    service.updateStatus.mockResolvedValue(updated);

    const result = await controller.updateStatus('apt-uuid-1', {
      status: AppointmentStatus.CONFIRMED,
      internalNotes: 'Confirmed with client',
    });

    expect(service.updateStatus).toHaveBeenCalledWith('apt-uuid-1', {
      status: AppointmentStatus.CONFIRMED,
      internalNotes: 'Confirmed with client',
    });
    expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    expect(result.internalNotes).toBe('Confirmed with client');
  });

  it('delegates updateNotes to service', async () => {
    const updated = {
      ...mockAppointment,
      internalNotes: 'Follow-up email sent',
    };
    service.updateNotes.mockResolvedValue(updated);

    const result = await controller.updateNotes('apt-uuid-1', {
      internalNotes: 'Follow-up email sent',
    });

    expect(service.updateNotes).toHaveBeenCalledWith('apt-uuid-1', {
      internalNotes: 'Follow-up email sent',
    });
    expect(result.internalNotes).toBe('Follow-up email sent');
  });
});
