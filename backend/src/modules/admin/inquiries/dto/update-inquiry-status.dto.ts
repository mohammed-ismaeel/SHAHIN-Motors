import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InquiryStatus } from '@prisma/client';

export class UpdateInquiryStatusDto {
  @ApiProperty({
    enum: InquiryStatus,
    description: 'Target inquiry status',
    example: InquiryStatus.CONTACTED,
  })
  @IsNotEmpty({ message: 'status should not be empty' })
  @IsEnum(InquiryStatus, {
    message: `status must be one of: ${Object.values(InquiryStatus).join(', ')}`,
  })
  status!: InquiryStatus;

  @ApiPropertyOptional({
    description: 'Optional internal follow-up notes for showroom staff',
    example: 'Spoke with customer. Discussed financing options.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'notes cannot exceed 2000 characters' })
  notes?: string;
}
