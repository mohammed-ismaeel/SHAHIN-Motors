import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, Min, IsEnum, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { BodyType, FuelType, Transmission } from '@prisma/client';

export enum PublicVehicleStatus {
  AVAILABLE = 'AVAILABLE',
  RESERVED = 'RESERVED',
}

export class VehicleQueryDto {
  @ApiPropertyOptional({ description: 'Filter by brand slug' })
  @IsOptional()
  @IsString()
  brandSlug?: string;

  @ApiPropertyOptional({ description: 'Filter by model search term' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: BodyType, description: 'Filter by body type' })
  @IsOptional()
  @IsEnum(BodyType)
  bodyType?: BodyType;

  @ApiPropertyOptional({ enum: FuelType, description: 'Filter by fuel type' })
  @IsOptional()
  @IsEnum(FuelType)
  fuelType?: FuelType;

  @ApiPropertyOptional({ enum: Transmission, description: 'Filter by transmission' })
  @IsOptional()
  @IsEnum(Transmission)
  transmission?: Transmission;

  @ApiPropertyOptional({ description: 'Minimum year (e.g. 2021)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1990)
  minYear?: number;

  @ApiPropertyOptional({ description: 'Maximum year (e.g. 2025)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxYear?: number;

  @ApiPropertyOptional({ description: 'Minimum price in USD' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Maximum price in USD' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Filter for featured vehicles only' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({
    enum: PublicVehicleStatus,
    description:
      'Filter by public status (AVAILABLE or RESERVED only; SOLD is excluded from public access)',
  })
  @IsOptional()
  @IsEnum(PublicVehicleStatus, {
    message:
      'status must be either AVAILABLE or RESERVED. SOLD vehicles are excluded from public inventory.',
  })
  status?: PublicVehicleStatus;

  @ApiPropertyOptional({ default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 12, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 12;

  @ApiPropertyOptional({
    enum: ['price_asc', 'price_desc', 'year_desc', 'created_desc'],
    default: 'created_desc',
  })
  @IsOptional()
  @IsString()
  sortBy?: 'price_asc' | 'price_desc' | 'year_desc' | 'created_desc' = 'created_desc';
}
