import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcryptjs';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  tokens: TokenPair;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(loginDto: LoginDto) {
    const user = await this.prisma.adminUser.findUnique({
      where: { email: loginDto.email.trim().toLowerCase() },
    });

    if (!user) {
      this.logger.warn(`Failed login attempt for nonexistent user: ${loginDto.email}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);
    if (!isPasswordValid) {
      this.logger.warn(`Failed login attempt (invalid credentials) for user: ${loginDto.email}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    return user;
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const user = await this.validateUser(loginDto);
    const tokens = await this.generateTokens(user.id, user.email, user.role, user.tokenVersion);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      tokens,
    };
  }

  async refresh(refreshToken: string): Promise<AuthResponse> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const refreshSecret = this.configService.get<string>(
      'jwt.refreshSecret',
      'ztr_jwt_dev_refresh_secret_do_not_use_in_prod',
    );

    let payload: {
      sub: string;
      email: string;
      role: string;
      tokenVersion?: number;
      iss?: string;
      aud?: string;
      tokenType?: string;
    };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: refreshSecret,
      });
      if (payload.iss && payload.iss !== 'shahin-motors-api') {
        throw new UnauthorizedException('Invalid token issuer');
      }
      if (payload.aud && payload.aud !== 'shahin-motors-admin') {
        throw new UnauthorizedException('Invalid token audience');
      }
      if (payload.tokenType && payload.tokenType !== 'REFRESH') {
        throw new UnauthorizedException('Invalid token type: refresh token required');
      }
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    // Token replay prevention: ensure the tokenVersion matches the current active database version
    if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion) {
      this.logger.warn(
        `Token replay attempt detected for user: ${user.email}. Revocation triggered.`,
      );
      throw new UnauthorizedException('Refresh token has expired or been revoked');
    }

    // Token rotation: increment tokenVersion to revoke the used refresh token immediately
    const updatedUser = await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
    });

    const tokens = await this.generateTokens(
      updatedUser.id,
      updatedUser.email,
      updatedUser.role,
      updatedUser.tokenVersion,
    );

    return {
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
      },
      tokens,
    };
  }

  // In-memory revocation cache: userId -> { minTokenVersion: number, expiresAt: number }
  // Provides O(1) instantaneous access-token invalidation upon logout without per-request DB queries
  private static readonly revokedTokenVersions = new Map<
    string,
    { minTokenVersion: number; expiresAt: number }
  >();

  isTokenVersionRevoked(userId: string, tokenVersion?: number): boolean {
    if (tokenVersion === undefined) return false;
    const entry = AuthService.revokedTokenVersions.get(userId);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      AuthService.revokedTokenVersions.delete(userId);
      return false;
    }
    return tokenVersion < entry.minTokenVersion;
  }

  async invalidateSessions(userId: string): Promise<void> {
    const updated = await this.prisma.adminUser
      .update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } },
        select: { tokenVersion: true },
      })
      .catch(() => undefined);

    if (updated) {
      // 15-minute TTL matches access token max lifetime (JWT_ACCESS_EXPIRES_IN)
      AuthService.revokedTokenVersions.set(userId, {
        minTokenVersion: updated.tokenVersion,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });
    }
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.adminUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account not found');
    }

    return user;
  }

  private async generateTokens(
    userId: string,
    email: string,
    role: string,
    tokenVersion = 1,
  ): Promise<TokenPair> {
    const accessPayload = { sub: userId, email, role, tokenVersion, tokenType: 'ACCESS' };
    const refreshPayload = { sub: userId, email, role, tokenVersion, tokenType: 'REFRESH' };

    const accessSecret = this.configService.get<string>(
      'jwt.accessSecret',
      'ztr_jwt_dev_access_secret_do_not_use_in_prod',
    );
    const refreshSecret = this.configService.get<string>(
      'jwt.refreshSecret',
      'ztr_jwt_dev_refresh_secret_do_not_use_in_prod',
    );

    const accessExpiresIn = this.configService.get<string>('jwt.accessExpiresIn', '15m');
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn', '7d');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
        issuer: 'shahin-motors-api',
        audience: 'shahin-motors-admin',
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
        issuer: 'shahin-motors-api',
        audience: 'shahin-motors-admin',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
