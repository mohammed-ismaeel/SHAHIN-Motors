import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class PublishVehicleDto {
  @ApiProperty({ description: 'Desired publication status', example: true })
  @IsNotEmpty({ message: 'isPublished is required' })
  @IsBoolean({ message: 'isPublished must be a boolean value (true or false)' })
  isPublished!: boolean;
}
