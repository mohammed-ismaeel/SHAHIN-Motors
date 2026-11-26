import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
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
  @IsNotEmpty({ message: 'customerName should not be empty' })
  @IsString({ message: 'customerName must be a string' })
  @MaxLength(100, { message: 'customerName cannot exceed 100 characters' })
  customerName!: string;

  @ApiProperty({ description: 'Customer email address', example: 'catherine.vance@example.com' })
  @IsEmail({}, { message: 'email must be an email' })
  @IsNotEmpty({ message: 'email should not be empty' })
  @MaxLength(100, { message: 'email cannot exceed 100 characters' })
  email!: string;

  @ApiProperty({ description: 'Customer telephone number', example: '+1 (555) 987-6543' })
  @IsNotEmpty({ message: 'phone should not be empty' })
  @IsString({ message: 'phone must be a string' })
  @MaxLength(50, { message: 'phone cannot exceed 50 characters' })
  phone!: string;

  @ApiProperty({
    enum: AppointmentType,
    default: AppointmentType.TEST_DRIVE,
    description: 'Appointment type',
  })
  @IsEnum(AppointmentType)
  type: AppointmentType = AppointmentType.TEST_DRIVE;

  @ApiProperty({
    description: 'Desired appointment date (ISO 8601 string, must be in the future)',
    example: '2026-12-05T10:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  appointmentDate!: string;

  @ApiProperty({ description: 'Preferred time slot', example: '10:00 AM - 11:30 AM' })
  @IsNotEmpty({ message: 'timeSlot should not be empty' })
  @IsString({ message: 'timeSlot must be a string' })
  @MaxLength(100, { message: 'timeSlot cannot exceed 100 characters' })
  timeSlot!: string;

  @ApiPropertyOptional({ description: 'Additional requests or special requirements' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'notes cannot exceed 2000 characters' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Bot honeypot field - must remain empty' })
  @IsOptional()
  @IsString({ message: 'honeypot must be a string' })
  @MaxLength(100)
  honeypot?: string;
}
