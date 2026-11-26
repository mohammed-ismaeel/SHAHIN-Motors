import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ description: 'Owner account email address', example: 'owner@ztrmotors.com' })
  @IsEmail({}, { message: 'Invalid email address format' })
  @IsNotEmpty({ message: 'Email address is required' })
  @MaxLength(100, { message: 'Email cannot exceed 100 characters' })
  email!: string;

  @ApiProperty({ description: 'Owner account password', example: 'SuperSecret123!' })
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MaxLength(100, { message: 'Password cannot exceed 100 characters' })
  password!: string;
}
