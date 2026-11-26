import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TimezoneService } from '../../common/timezone/timezone.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly timezoneService: TimezoneService,
  ) {}

  async create(dto: CreateAppointmentDto) {
    let appointmentDate: Date;
    try {
      appointmentDate = this.timezoneService.normalizeAppointmentDate(dto.appointmentDate);
    } catch {
      throw new BadRequestException('Invalid appointment date format');
    }

    if (isNaN(appointmentDate.getTime())) {
      throw new BadRequestException('Invalid appointment date format');
    }

    // Ensure appointment date is in the future in Damascus
    if (this.timezoneService.isCalendarDatePassed(appointmentDate)) {
      throw new BadRequestException('Appointment date must be scheduled in the future');
    }

    if (dto.honeypot && dto.honeypot.trim().length > 0) {
      return {
        id: 'synthetic-honeypot-appointment',
        vehicleId: dto.vehicleId || null,
        customerName: dto.customerName,
        email: dto.email,
        phone: dto.phone,
        type: dto.type,
        appointmentDate,
        timeSlot: dto.timeSlot,
        notes: dto.notes || null,
        status: 'REQUESTED' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    if (dto.vehicleId) {
      const vehicleExists = await this.prisma.vehicle.findUnique({
        where: { id: dto.vehicleId },
        select: { id: true },
      });
      if (!vehicleExists) {
        throw new BadRequestException(`Vehicle with ID '${dto.vehicleId}' does not exist`);
      }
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
