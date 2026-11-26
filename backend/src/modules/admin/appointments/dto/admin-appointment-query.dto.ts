import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AppointmentStatus, AppointmentType } from '@prisma/client';

export class AdminAppointmentQueryDto {
  @ApiPropertyOptional({
    description: 'Page number for pagination',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search substring matching customerName, email, or phone (case-insensitive)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: AppointmentStatus,
    description: 'Filter by appointment workflow status',
  })
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiPropertyOptional({
    enum: AppointmentType,
    description:
      'Filter by appointment type (TEST_DRIVE, SHOWROOM_CONSULTATION, TRADE_IN_VALUATION)',
  })
  @IsOptional()
  @IsEnum(AppointmentType)
  type?: AppointmentType;

  @ApiPropertyOptional({
    description: 'Filter by associated vehicle UUID',
  })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiPropertyOptional({
    description: 'Filter appointments scheduled on or after this ISO date/string',
    example: '2026-12-01',
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Filter appointments scheduled on or before this ISO date/string',
    example: '2026-12-31',
  })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({
    enum: ['appointmentDate', 'createdAt', 'customerName', 'status', 'type'],
    description: 'Field to sort appointments by',
    default: 'appointmentDate',
  })
  @IsOptional()
  @IsIn(['appointmentDate', 'createdAt', 'customerName', 'status', 'type'])
  sortBy?: 'appointmentDate' | 'createdAt' | 'customerName' | 'status' | 'type' = 'appointmentDate';

  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    description: 'Sort direction',
    default: 'desc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
