import { IsString, IsNotEmpty, IsOptional, IsBoolean, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBrandDto {
  @ApiProperty({ description: 'Official automotive manufacturer name', example: 'Ferrari' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({
    description: 'Unique URL slug identifier. Auto-generated from name if omitted.',
    example: 'ferrari',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must consist of lowercase alphanumeric characters and hyphens only',
  })
  slug?: string;

  @ApiProperty({ description: 'Country of origin / headquarters', example: 'Italy' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  country!: string;

  @ApiPropertyOptional({ description: 'Brand heritage or overview description' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ description: 'URL or relative path to manufacturer logo image' })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({
    description: 'Whether the brand is published in the public digital showroom',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean = true;
}
