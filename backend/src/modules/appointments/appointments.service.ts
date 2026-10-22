import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAppointmentDto) {
    if (dto.vehicleId) {
      const vehicleExists = await this.prisma.vehicle.findUnique({
        where: { id: dto.vehicleId },
        select: { id: true },
      });
      if (!vehicleExists) {
        throw new BadRequestException(`Vehicle with ID '${dto.vehicleId}' does not exist`);
      }
    }

    const appointmentDate = new Date(dto.appointmentDate);
    if (isNaN(appointmentDate.getTime())) {
      throw new BadRequestException('Invalid appointment date format');
    }

    return this.prisma.appointment.create({
      data: {
        vehicleId: dto.vehicleId,
        customerName: dto.customerName,
        email: dto.email,
        phone: dto.phone,
        type: dto.type,
        appointmentDate,
        timeSlot: dto.timeSlot,
        notes: dto.notes,
        status: 'REQUESTED',
      },
    });
  }
}
