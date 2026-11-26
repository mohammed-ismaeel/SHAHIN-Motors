import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID, ArrayMinSize } from 'class-validator';

export class ReorderImagesDto {
  @ApiProperty({
    description: 'Ordered list of image UUIDs for the vehicle',
    example: ['d3b07384-d113-4a44-9343-41a4a45f9d12', 'c2a07384-d113-4a44-9343-41a4a45f9d11'],
  })
  @IsArray({ message: 'imageIds must be an array of image UUID strings' })
  @ArrayMinSize(1, { message: 'imageIds array cannot be empty' })
  @IsUUID('4', { each: true, message: 'Each imageId must be a valid UUID' })
  imageIds!: string[];
}
