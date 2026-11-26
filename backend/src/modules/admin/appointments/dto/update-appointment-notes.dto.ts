import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAppointmentNotesDto {
  @ApiProperty({
    description:
      'Internal showroom follow-up notes (staff-only visibility). Pass empty string or null to clear.',
    example: 'Client confirmed attendance via phone call on Nov 25.',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString({ message: 'internalNotes must be a string' })
  @MaxLength(2000, { message: 'internalNotes cannot exceed 2000 characters' })
  internalNotes?: string | null;
}
