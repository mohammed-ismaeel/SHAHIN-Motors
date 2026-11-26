import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsInt,
  Min,
  Max,
  IsNumber,
  IsBoolean,
  IsEnum,
  MaxLength,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BodyType, FuelType, Transmission, VehicleStatus } from '@prisma/client';

export class CreateVehicleDto {
  @ApiProperty({
    description: 'Referenced Brand UUID',
    example: 'd3b07384-d113-4a44-9343-41a4a45f9d12',
  })
  @IsNotEmpty({ message: 'brandId is required' })
  @IsUUID('4', { message: 'brandId must be a valid UUID' })
  brandId!: string;

  @ApiProperty({ description: 'Vehicle model name', example: '911 GT3 RS' })
  @IsNotEmpty({ message: 'model is required' })
  @IsString()
  @MaxLength(100)
  model!: string;

  @ApiPropertyOptional({ description: 'Vehicle trim or edition', example: 'Weissach Package' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  trim?: string;

  @ApiProperty({ description: 'Model manufacturing year', example: 2024 })
  @IsNotEmpty({ message: 'year is required' })
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() + 2)
  year!: number;

  @ApiPropertyOptional({
    description: 'Vehicle price (leave empty for price on request)',
    example: 295000.0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'price must be a valid number' })
  @Min(0, { message: 'price cannot be negative' })
  price?: number;

  @ApiPropertyOptional({ description: 'Explicit Price on Request flag', default: false })
  @IsOptional()
  @IsBoolean()
  isPriceOnRequest?: boolean;

  @ApiPropertyOptional({ description: 'Price currency code', default: 'USD', example: 'USD' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({ description: 'Odometer mileage reading', default: 0, example: 1200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage?: number;

  @ApiPropertyOptional({ description: 'Mileage unit', default: 'km', example: 'km' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  mileageUnit?: string;

  @ApiProperty({ enum: BodyType, description: 'Vehicle body style', example: BodyType.COUPE })
  @IsNotEmpty({ message: 'bodyType is required' })
  @IsEnum(BodyType, { message: 'bodyType must be SEDAN, COUPE, SUV, CABRIOLET, or SUPERCAR' })
  bodyType!: BodyType;

  @ApiProperty({ enum: FuelType, description: 'Powertrain fuel type', example: FuelType.PETROL })
  @IsNotEmpty({ message: 'fuelType is required' })
  @IsEnum(FuelType, { message: 'fuelType must be PETROL, DIESEL, HYBRID, or ELECTRIC' })
  fuelType!: FuelType;

  @ApiProperty({
    enum: Transmission,
    description: 'Transmission type',
    example: Transmission.DUAL_CLUTCH,
  })
  @IsNotEmpty({ message: 'transmission is required' })
  @IsEnum(Transmission, { message: 'transmission must be AUTOMATIC, MANUAL, or DUAL_CLUTCH' })
  transmission!: Transmission;

  @ApiPropertyOptional({ description: 'Drivetrain configuration', example: 'RWD' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  drivetrain?: string;

  @ApiPropertyOptional({ description: 'Engine displacement or size', example: '4.0L Flat-6' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  engineSize?: string;

  @ApiPropertyOptional({ description: 'Engine power in horsepower', example: 518 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  powerHp?: number;

  @ApiProperty({ description: 'Exterior finish color', example: 'GT Silver Metallic' })
  @IsNotEmpty({ message: 'exteriorColor is required' })
  @IsString()
  @MaxLength(50)
  exteriorColor!: string;

  @ApiProperty({ description: 'Interior upholstery color', example: 'Black / Guard Red' })
  @IsNotEmpty({ message: 'interiorColor is required' })
  @IsString()
  @MaxLength(50)
  interiorColor!: string;

  @ApiPropertyOptional({
    description: 'Vehicle Identification Number (VIN) - Admin only',
    example: 'WP0AF2A97RS123456',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  vin?: string;

  @ApiPropertyOptional({ enum: VehicleStatus, default: VehicleStatus.AVAILABLE })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiPropertyOptional({ description: 'Showcase on homepage featured section', default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ description: 'Publish to public inventory immediately', default: false })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ description: 'Detailed technical specifications JSON' })
  @IsOptional()
  @IsObject()
  specifications?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'English showroom description' })
  @IsOptional()
  @IsString()
  descriptionEn?: string;

  @ApiPropertyOptional({ description: 'Arabic showroom description' })
  @IsOptional()
  @IsString()
  descriptionAr?: string;
}
