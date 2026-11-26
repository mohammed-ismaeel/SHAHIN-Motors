import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateInquiryNotesDto {
  @ApiProperty({
    description: 'Internal follow-up notes for showroom staff',
    example: 'Customer requested follow-up next Monday regarding vehicle trade-in.',
  })
  @IsNotEmpty({ message: 'notes should not be empty' })
  @IsString({ message: 'notes must be a string' })
  @MaxLength(2000, { message: 'notes cannot exceed 2000 characters' })
  notes!: string;
}
