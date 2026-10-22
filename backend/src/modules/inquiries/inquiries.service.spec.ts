import { Test, TestingModule } from '@nestjs/testing';
import { InquiriesService } from './inquiries.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('InquiriesService', () => {
  let service: InquiriesService;
  let prisma: PrismaService;

  const mockCreatedInquiry = {
    id: 'inq-1',
    vehicleId: 'veh-1',
    customerName: 'Alexander Wright',
    email: 'alexander@example.com',
    phone: '+1 555-0199',
    message: 'Interested in this vehicle',
    preferredContactMethod: 'EMAIL',
    status: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InquiriesService,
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
            inquiry: {
              create: jest.fn().mockResolvedValue(mockCreatedInquiry),
            },
          },
        },
      ],
    }).compile();

    service = module.get<InquiriesService>(InquiriesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an inquiry with valid vehicleId', async () => {
    const result = await service.create({
      vehicleId: 'veh-1',
      customerName: 'Alexander Wright',
      email: 'alexander@example.com',
      phone: '+1 555-0199',
      message: 'Interested in this vehicle',
    });

    expect(result.id).toBe('inq-1');
    expect(prisma.inquiry.create).toHaveBeenCalled();
  });

  it('should throw BadRequestException if vehicle does not exist', async () => {
    await expect(
      service.create({
        vehicleId: 'non-existent',
        customerName: 'Alexander Wright',
        email: 'alexander@example.com',
        phone: '+1 555-0199',
        message: 'Interested in this vehicle',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
