import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentsService } from './appointments.service';
import { PrismaService } from '../../prisma/prisma.service';
import { TimezoneService } from '../../common/timezone/timezone.service';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { AppointmentType } from '@prisma/client';

describe('AppointmentsService', () => {
  let service: AppointmentsService;
  let prisma: PrismaService;

  const mockAppointment = {
    id: 'apt-1',
    vehicleId: 'veh-1',
    customerName: 'Catherine Vance',
    email: 'catherine@example.com',
    phone: '+1 555-9876',
    type: AppointmentType.TEST_DRIVE,
    appointmentDate: new Date('2027-11-05T10:00:00Z'),
    timeSlot: '10:00 AM - 11:30 AM',
    notes: 'Please prepare the vehicle in Arctic Grey',
    status: 'REQUESTED',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentsService,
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
          useValue: {
            vehicle: {
              findUnique: jest.fn().mockImplementation(({ where }: { where: { id: string } }) => {
                if (where.id === 'veh-1') {
                  return Promise.resolve({ id: 'veh-1' });
                }
                return Promise.resolve(null);
              }),
            },
            appointment: {
              create: jest.fn().mockResolvedValue(mockAppointment),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AppointmentsService>(AppointmentsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should book an appointment successfully', async () => {
    const result = await service.create({
      vehicleId: 'veh-1',
      customerName: 'Catherine Vance',
      email: 'catherine@example.com',
      phone: '+1 555-9876',
      type: AppointmentType.TEST_DRIVE,
      appointmentDate: '2027-11-05T10:00:00Z',
      timeSlot: '10:00 AM - 11:30 AM',
      notes: 'Please prepare the vehicle in Arctic Grey',
    });

    expect(result.id).toBe('apt-1');
    expect(prisma.appointment.create).toHaveBeenCalled();
  });

  it('should throw BadRequestException if vehicle does not exist', async () => {
    await expect(
      service.create({
        vehicleId: 'non-existent',
        customerName: 'Catherine Vance',
        email: 'catherine@example.com',
        phone: '+1 555-9876',
        type: AppointmentType.TEST_DRIVE,
        appointmentDate: '2027-11-05T10:00:00Z',
        timeSlot: '10:00 AM - 11:30 AM',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
