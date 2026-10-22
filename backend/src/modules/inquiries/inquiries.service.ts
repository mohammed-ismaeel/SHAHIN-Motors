import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInquiryDto } from './dto/create-inquiry.dto';

@Injectable()
export class InquiriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInquiryDto) {
    if (dto.vehicleId) {
      const vehicleExists = await this.prisma.vehicle.findUnique({
        where: { id: dto.vehicleId },
        select: { id: true },
      });
      if (!vehicleExists) {
        throw new BadRequestException(`Vehicle with ID '${dto.vehicleId}' does not exist`);
      }
    }

    return this.prisma.inquiry.create({
      data: {
        vehicleId: dto.vehicleId,
        customerName: dto.customerName,
        email: dto.email,
        phone: dto.phone,
        message: dto.message,
        preferredContactMethod: dto.preferredContactMethod || 'EMAIL',
        status: 'PENDING',
      },
    });
  }
}
