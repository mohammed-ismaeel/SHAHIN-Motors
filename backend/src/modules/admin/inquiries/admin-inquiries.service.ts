import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { Prisma, InquiryStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { AdminInquiryQueryDto } from './dto/admin-inquiry-query.dto';
import { UpdateInquiryStatusDto } from './dto/update-inquiry-status.dto';
import { UpdateInquiryNotesDto } from './dto/update-inquiry-notes.dto';

const ALLOWED_STATUS_TRANSITIONS: Record<InquiryStatus, InquiryStatus[]> = {
  [InquiryStatus.PENDING]: [
    InquiryStatus.CONTACTED,
    InquiryStatus.IN_PROGRESS,
    InquiryStatus.RESOLVED,
    InquiryStatus.CLOSED,
  ],
  [InquiryStatus.CONTACTED]: [
    InquiryStatus.IN_PROGRESS,
    InquiryStatus.RESOLVED,
    InquiryStatus.CLOSED,
    InquiryStatus.PENDING,
  ],
  [InquiryStatus.IN_PROGRESS]: [
    InquiryStatus.RESOLVED,
    InquiryStatus.CLOSED,
    InquiryStatus.CONTACTED,
    InquiryStatus.PENDING,
  ],
  [InquiryStatus.RESOLVED]: [
    InquiryStatus.CLOSED,
    InquiryStatus.IN_PROGRESS,
    InquiryStatus.PENDING,
  ],
  [InquiryStatus.CLOSED]: [InquiryStatus.IN_PROGRESS, InquiryStatus.PENDING],
};

@Injectable()
export class AdminInquiriesService {
  private readonly logger = new Logger(AdminInquiriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves paginated inquiries with searching, filtering, and sorting.
   */
  async findAll(query: AdminInquiryQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.InquiryWhereInput = {};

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

    // 3. Vehicle filter
    if (query.vehicleId) {
      where.vehicleId = query.vehicleId;
    }

    // 4. Date range filter
    if (query.startDate || query.endDate) {
      where.createdAt = {};

      if (query.startDate) {
        const start = new Date(query.startDate);
        if (isNaN(start.getTime())) {
          throw new BadRequestException('Invalid startDate format');
        }
        where.createdAt.gte = start;
      }

      if (query.endDate) {
        const end = new Date(query.endDate);
        if (isNaN(end.getTime())) {
          throw new BadRequestException('Invalid endDate format');
        }
        // If the date string has no time component (length <= 10, e.g. YYYY-MM-DD), set to end of that day
        if (query.endDate.length <= 10) {
          end.setUTCHours(23, 59, 59, 999);
        }
        where.createdAt.lte = end;
      }

      if (query.startDate && query.endDate && new Date(query.startDate) > new Date(query.endDate)) {
        throw new BadRequestException('startDate cannot be after endDate');
      }
    }

    // 5. Sorting
    const sortOrder = query.sortOrder || 'desc';
    let orderBy: Prisma.InquiryOrderByWithRelationInput = { createdAt: sortOrder };

    if (query.sortBy === 'customerName') {
      orderBy = { customerName: sortOrder };
    } else if (query.sortBy === 'status') {
      orderBy = { status: sortOrder };
    } else if (query.sortBy === 'updatedAt') {
      orderBy = { updatedAt: sortOrder };
    } else {
      orderBy = { createdAt: sortOrder };
    }

    const [items, total] = await Promise.all([
      this.prisma.inquiry.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          customerName: true,
          email: true,
          phone: true,
          message: true,
          preferredContactMethod: true,
          status: true,
          notes: true,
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
            },
          },
        },
      }),
      this.prisma.inquiry.count({ where }),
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
   * Retrieves single inquiry with associated vehicle and brand details.
   */
  async findOne(id: string) {
    const inquiry = await this.prisma.inquiry.findUnique({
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
            isPublished: true,
            exteriorColor: true,
            interiorColor: true,
            brand: {
              select: {
                id: true,
                name: true,
                slug: true,
                logoUrl: true,
              },
            },
            images: {
              where: { isPrimary: true },
              select: {
                id: true,
                url: true,
                altText: true,
                isPrimary: true,
              },
              take: 1,
            },
          },
        },
      },
    });

    if (!inquiry) {
      throw new NotFoundException(`Inquiry with ID '${id}' was not found`);
    }

    return inquiry;
  }

  /**
   * Updates inquiry status and optional internal follow-up notes.
   * Enforces valid status transitions.
   */
  async updateStatus(id: string, dto: UpdateInquiryStatusDto) {
    const inquiry = await this.findOne(id);

    // If target status differs from current status, validate lifecycle transition
    if (inquiry.status !== dto.status) {
      const allowed = ALLOWED_STATUS_TRANSITIONS[inquiry.status] || [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Invalid status transition from '${inquiry.status}' to '${dto.status}'. Allowed transitions: ${allowed.join(', ') || 'none'}`,
        );
      }
    }

    return this.prisma.inquiry.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
      },
      include: {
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
          },
        },
      },
    });
  }

  /**
   * Updates only the internal notes of an inquiry.
   */
  async updateNotes(id: string, dto: UpdateInquiryNotesDto) {
    await this.findOne(id);

    return this.prisma.inquiry.update({
      where: { id },
      data: {
        notes: dto.notes.trim() || null,
      },
      include: {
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
          },
        },
      },
    });
  }
}
