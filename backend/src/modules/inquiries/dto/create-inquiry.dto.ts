import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateInquiryDto {
  @ApiPropertyOptional({
    description: 'Target vehicle UUID (optional)',
    example: 'd3b07384-d113-4a44-9343-41a4a45f9d12',
  })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiProperty({ description: 'Customer full name', example: 'Alexander Wright' })
  @IsNotEmpty()
  @IsString()
  customerName!: string;

  @ApiProperty({ description: 'Customer contact email', example: 'alexander@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ description: 'Customer phone number', example: '+1 (555) 234-5678' })
  @IsNotEmpty()
  @IsString()
  phone!: string;

  @ApiProperty({
    description: 'Customer inquiry message or questions',
    example: 'I would like to inquire about availability and delivery options.',
  })
  @IsNotEmpty()
  @IsString()
  message!: string;

  @ApiPropertyOptional({
    description: 'Preferred contact method',
    enum: ['EMAIL', 'PHONE', 'WHATSAPP'],
    default: 'EMAIL',
  })
  @IsOptional()
  @IsString()
  preferredContactMethod?: string = 'EMAIL';
}
