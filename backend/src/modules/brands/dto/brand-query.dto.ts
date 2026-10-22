import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class BrandQueryDto {
  @ApiPropertyOptional({ description: 'Filter brands by country of origin (e.g. Germany, Italy)' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Search brand by name' })
  @IsOptional()
  @IsString()
  search?: string;
}
