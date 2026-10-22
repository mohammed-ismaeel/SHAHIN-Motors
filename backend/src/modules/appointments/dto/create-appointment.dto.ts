import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { AppointmentType } from '@prisma/client';

export class CreateAppointmentDto {
  @ApiPropertyOptional({
    description: 'Vehicle UUID if booking test drive for specific car',
    example: 'd3b07384-d113-4a44-9343-41a4a45f9d12',
  })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiProperty({ description: 'Customer full name', example: 'Lady Catherine Vance' })
  @IsNotEmpty()
  @IsString()
  customerName!: string;

  @ApiProperty({ description: 'Customer email address', example: 'catherine.vance@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ description: 'Customer telephone number', example: '+1 (555) 987-6543' })
  @IsNotEmpty()
  @IsString()
  phone!: string;

  @ApiProperty({
    enum: AppointmentType,
    default: AppointmentType.TEST_DRIVE,
    description: 'Appointment type',
  })
  @IsEnum(AppointmentType)
  type: AppointmentType = AppointmentType.TEST_DRIVE;

  @ApiProperty({
    description: 'Desired appointment date (ISO 8601 string)',
    example: '2026-11-05T10:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  appointmentDate!: string;

  @ApiProperty({ description: 'Preferred time slot', example: '10:00 AM - 11:30 AM' })
  @IsNotEmpty()
  @IsString()
  timeSlot!: string;

  @ApiPropertyOptional({ description: 'Additional requests or special requirements' })
  @IsOptional()
  @IsString()
  notes?: string;
}
