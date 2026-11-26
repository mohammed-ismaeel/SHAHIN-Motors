import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { Prisma, AppointmentStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { TimezoneService } from '../../../common/timezone/timezone.service';
import { AdminAppointmentQueryDto } from './dto/admin-appointment-query.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { UpdateAppointmentNotesDto } from './dto/update-appointment-notes.dto';

export const ALLOWED_STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  [AppointmentStatus.REQUESTED]: [
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.CANCELLED,
    AppointmentStatus.COMPLETED,
  ],
  [AppointmentStatus.CONFIRMED]: [
    AppointmentStatus.COMPLETED,
    AppointmentStatus.CANCELLED,
    AppointmentStatus.REQUESTED,
  ],
  [AppointmentStatus.COMPLETED]: [AppointmentStatus.CONFIRMED],
  [AppointmentStatus.CANCELLED]: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED],
};

@Injectable()
export class AdminAppointmentsService {
  private readonly logger = new Logger(AdminAppointmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly timezoneService: TimezoneService,
  ) {}

  /**
   * Retrieves paginated showroom appointments with searching, filtering, and sorting.
   */
  async findAll(query: AdminAppointmentQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.AppointmentWhereInput = {};

    // 1. Search across customer name, email, or phone
    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { customerName: { contains: term, mode: 'insensitive' } },
        { email: { contains: term, mode: 'insensitive' } },
        { phone: { contains: term, mode: 'insensitive' } },
      ];
    }

    // 2. Status filter
    if (query.status) {
      where.status = query.status;
    }

    // 3. Appointment Type filter
    if (query.type) {
      where.type = query.type;
    }

    // 4. Vehicle filter
    if (query.vehicleId) {
      where.vehicleId = query.vehicleId;
    }

    // 5. Appointment Date range filter (interpreted in Asia/Damascus)
    if (query.startDate || query.endDate) {
      where.appointmentDate = {};
      let startDateBound: Date | undefined;
      let endDateBound: Date | undefined;

      if (query.startDate) {
        try {
          if (query.startDate.length <= 10) {
            // YYYY-MM-DD calendar date in Damascus: match from start of that Damascus day
            const { start } = this.timezoneService.getDayBounds(query.startDate);
            startDateBound = start;
          } else {
            const start = new Date(query.startDate);
            if (isNaN(start.getTime())) throw new Error();
            startDateBound = start;
          }
          where.appointmentDate.gte = startDateBound;
        } catch {
          throw new BadRequestException('Invalid startDate format');
        }
      }

      if (query.endDate) {
        try {
          if (query.endDate.length <= 10) {
            // YYYY-MM-DD calendar date in Damascus: match up to end of that Damascus day
            const { end } = this.timezoneService.getDayBounds(query.endDate);
            endDateBound = end;
          } else {
            const end = new Date(query.endDate);
            if (isNaN(end.getTime())) throw new Error();
            endDateBound = end;
          }
          where.appointmentDate.lte = endDateBound;
        } catch {
          throw new BadRequestException('Invalid endDate format');
        }
      }

      if (startDateBound && endDateBound && startDateBound.getTime() > endDateBound.getTime()) {
        throw new BadRequestException('startDate cannot be after endDate');
      }
    }

    // 6. Sorting allowlist
    const sortOrder = query.sortOrder || 'desc';
    let orderBy: Prisma.AppointmentOrderByWithRelationInput = { appointmentDate: sortOrder };

    if (query.sortBy === 'customerName') {
      orderBy = { customerName: sortOrder };
    } else if (query.sortBy === 'status') {
      orderBy = { status: sortOrder };
    } else if (query.sortBy === 'type') {
      orderBy = { type: sortOrder };
    } else if (query.sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder };
    } else {
      orderBy = { appointmentDate: sortOrder };
    }

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          customerName: true,
          email: true,
          phone: true,
          type: true,
          appointmentDate: true,
          timeSlot: true,
          notes: true,
          internalNotes: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          vehicleId: true,
          vehicle: {
            select: {
              id: true,
              model: true,
              trim: true,
              year: true,
              price: true,
              currency: true,
              isPublished: true,
              brand: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
              images: {
                where: { isPrimary: true },
                take: 1,
                select: {
                  id: true,
                  url: true,
                  altText: true,
                  isPrimary: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.appointment.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves single appointment with associated vehicle and brand details.
   */
  async findOne(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        vehicle: {
          select: {
            id: true,
            model: true,
            trim: true,
            year: true,
            price: true,
            currency: true,
            status: true,
            isPublished: true,
            vin: true,
            brand: {
              select: {
                id: true,
                name: true,
                slug: true,
                logoUrl: true,
              },
            },
            images: {
              select: {
                id: true,
                url: true,
                altText: true,
                isPrimary: true,
              },
              orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
            },
          },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException(`Appointment with ID '${id}' was not found`);
    }

    return appointment;
  }

  /**
   * Updates appointment status and optional internal follow-up notes with state transition validation.
   */
  async updateStatus(id: string, dto: UpdateAppointmentStatusDto) {
    const existing = await this.prisma.appointment.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException(`Appointment with ID '${id}' was not found`);
    }

    // Validate status transition if changing status
    if (dto.status !== existing.status) {
      const allowed = ALLOWED_STATUS_TRANSITIONS[existing.status] || [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Invalid appointment status transition from '${existing.status}' to '${dto.status}'. Allowed transitions: ${allowed.join(', ')}`,
        );
      }
    }

    const dataToUpdate: Prisma.AppointmentUpdateInput = {
      status: dto.status,
    };

    if (dto.internalNotes !== undefined) {
      dataToUpdate.internalNotes = dto.internalNotes?.trim() || null;
    }

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: dataToUpdate,
      include: {
        vehicle: {
          select: {
            id: true,
            model: true,
            trim: true,
            year: true,
            brand: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    this.logger.log(`Appointment status updated [id=${id}, status=${dto.status}]`);
    return updated;
  }

  /**
   * Updates only internal staff follow-up notes for an appointment.
   */
  async updateNotes(id: string, dto: UpdateAppointmentNotesDto) {
    const existing = await this.prisma.appointment.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException(`Appointment with ID '${id}' was not found`);
    }

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        internalNotes: dto.internalNotes?.trim() || null,
      },
      include: {
        vehicle: {
          select: {
            id: true,
            model: true,
            trim: true,
            year: true,
            brand: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    this.logger.log(`Appointment internal notes updated [id=${id}]`);
    return updated;
  }
}
