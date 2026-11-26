import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateInquiryDto {
  @ApiPropertyOptional({
    description: 'Target vehicle UUID (optional)',
    example: 'd3b07384-d113-4a44-9343-41a4a45f9d12',
  })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiProperty({ description: 'Customer full name', example: 'Alexander Wright' })
  @IsNotEmpty({ message: 'customerName should not be empty' })
  @IsString({ message: 'customerName must be a string' })
  @MaxLength(100, { message: 'customerName cannot exceed 100 characters' })
  customerName!: string;

  @ApiProperty({ description: 'Customer contact email', example: 'alexander@example.com' })
  @IsEmail({}, { message: 'email must be an email' })
  @IsNotEmpty({ message: 'email should not be empty' })
  @MaxLength(100, { message: 'email cannot exceed 100 characters' })
  email!: string;

  @ApiProperty({ description: 'Customer phone number', example: '+1 (555) 234-5678' })
  @IsNotEmpty({ message: 'phone should not be empty' })
  @IsString({ message: 'phone must be a string' })
  @MaxLength(50, { message: 'phone cannot exceed 50 characters' })
  phone!: string;

  @ApiProperty({
    description: 'Customer inquiry message or questions',
    example: 'I would like to inquire about availability and delivery options.',
  })
  @IsNotEmpty({ message: 'message should not be empty' })
  @IsString({ message: 'message must be a string' })
  @MaxLength(3000, { message: 'message cannot exceed 3000 characters' })
  message!: string;

  @ApiPropertyOptional({
    description: 'Preferred contact method',
    enum: ['EMAIL', 'PHONE', 'WHATSAPP'],
    default: 'EMAIL',
  })
  @IsOptional()
  @IsEnum(['EMAIL', 'PHONE', 'WHATSAPP'], {
    message: 'preferredContactMethod must be EMAIL, PHONE, or WHATSAPP',
  })
  preferredContactMethod?: string = 'EMAIL';

  @ApiPropertyOptional({ description: 'Bot honeypot field - must remain empty' })
  @IsOptional()
  @IsString({ message: 'honeypot must be a string' })
  @MaxLength(100)
  honeypot?: string;
}
