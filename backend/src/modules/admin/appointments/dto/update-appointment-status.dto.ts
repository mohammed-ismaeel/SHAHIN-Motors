import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AppointmentStatus } from '@prisma/client';

export class UpdateAppointmentStatusDto {
  @ApiProperty({
    enum: AppointmentStatus,
    description: 'Target workflow status for the appointment',
    example: AppointmentStatus.CONFIRMED,
  })
  @IsNotEmpty({ message: 'status should not be empty' })
  @IsEnum(AppointmentStatus, {
    message:
      'status must be a valid AppointmentStatus (REQUESTED, CONFIRMED, COMPLETED, CANCELLED)',
  })
  status!: AppointmentStatus;

  @ApiPropertyOptional({
    description: 'Internal showroom follow-up notes (staff-only visibility)',
    example: 'Client VIP test drive confirmed for Saturday morning. Refreshments prepared.',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString({ message: 'internalNotes must be a string' })
  @MaxLength(2000, { message: 'internalNotes cannot exceed 2000 characters' })
  internalNotes?: string;
}
