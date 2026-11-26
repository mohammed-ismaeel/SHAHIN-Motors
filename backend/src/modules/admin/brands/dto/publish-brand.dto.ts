import { IsBoolean, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PublishBrandDto {
  @ApiProperty({
    description: 'Whether the brand should be published in the public digital showroom',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  isPublished!: boolean;
}
