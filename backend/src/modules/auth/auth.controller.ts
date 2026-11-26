import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { OwnerGuard } from './guards/owner.guard';
import { CurrentUser, AuthenticatedUser } from './decorators/current-user.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  private getCookieOptions(maxAgeMs: number, path = '/') {
    const isProd = this.configService.get<string>('nodeEnv') === 'production';
    const isSecure = isProd ? true : this.configService.get<boolean>('cookieSecure', false);

    return {
      httpOnly: true,
      secure: isSecure,
      sameSite: (isProd ? 'strict' : 'lax') as 'strict' | 'lax',
      path,
      maxAge: maxAgeMs,
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate showroom owner with email and password' })
  @ApiResponse({ status: 200, description: 'Owner authenticated successfully' })
  @ApiResponse({ status: 401, description: 'Invalid email or password' })
  @ApiResponse({ status: 429, description: 'Too many login attempts - throttled' })
  async login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const { user, tokens } = await this.authService.login(loginDto);

    // 15-minute access token cookie
    response.cookie('access_token', tokens.accessToken, this.getCookieOptions(15 * 60 * 1000, '/'));

    // 7-day refresh token cookie restricted to /api/v1/auth path
    response.cookie(
      'refresh_token',
      tokens.refreshToken,
      this.getCookieOptions(7 * 24 * 60 * 60 * 1000, '/api/v1/auth'),
    );

    return {
      user,
      message: 'Authentication successful',
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate and refresh active owner authentication session' })
  @ApiResponse({ status: 200, description: 'Session refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid or missing refresh token' })
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = request.cookies?.['refresh_token'];
    const { user, tokens } = await this.authService.refresh(refreshToken);

    response.cookie('access_token', tokens.accessToken, this.getCookieOptions(15 * 60 * 1000, '/'));

    response.cookie(
      'refresh_token',
      tokens.refreshToken,
      this.getCookieOptions(7 * 24 * 60 * 60 * 1000, '/api/v1/auth'),
    );

    return {
      user,
      message: 'Session refreshed successfully',
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Invalidate active owner session and clear authentication cookies' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    // If request contains an active access token, invalidate server-side tokenVersion
    const accessToken = request.cookies?.['access_token'];
    if (accessToken) {
      try {
        const accessSecret = this.configService.get<string>(
          'jwt.accessSecret',
          'ztr_jwt_dev_access_secret_do_not_use_in_prod',
        );
        const payload = await this.jwtService.verifyAsync<{ sub: string }>(accessToken, {
          secret: accessSecret,
          issuer: 'shahin-motors-api',
          audience: 'shahin-motors-admin',
        });
        if (payload?.sub) {
          await this.authService.invalidateSessions(payload.sub);
        }
      } catch {
        // Continue clearing cookies regardless
      }
    }

    const isProd = this.configService.get<string>('nodeEnv') === 'production';
    const isSecure = isProd ? true : this.configService.get<boolean>('cookieSecure', false);

    response.clearCookie('access_token', {
      httpOnly: true,
      secure: isSecure,
      sameSite: (isProd ? 'strict' : 'lax') as 'strict' | 'lax',
      path: '/',
    });

    response.clearCookie('refresh_token', {
      httpOnly: true,
      secure: isSecure,
      sameSite: (isProd ? 'strict' : 'lax') as 'strict' | 'lax',
      path: '/api/v1/auth',
    });

    return {
      message: 'Logged out successfully',
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, OwnerGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated owner profile' })
  @ApiResponse({ status: 200, description: 'Owner profile returned successfully' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  async me(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.getCurrentUser(currentUser.id);
  }
}
