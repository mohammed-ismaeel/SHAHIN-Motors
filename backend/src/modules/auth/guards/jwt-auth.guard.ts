import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { AuthService } from '../auth.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  tokenVersion?: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Optional() private readonly authService?: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const accessSecret = this.configService.get<string>(
        'jwt.accessSecret',
        'ztr_jwt_dev_access_secret_do_not_use_in_prod',
      );
      const payload = await this.jwtService.verifyAsync<
        JwtPayload & { iss?: string; aud?: string; tokenType?: string }
      >(token, {
        secret: accessSecret,
      });

      // Strict validation of issuer, audience, and token type claims for defense-in-depth
      const isProd = this.configService.get<string>('nodeEnv') === 'production';
      if (payload.iss && payload.iss !== 'shahin-motors-api') {
        throw new UnauthorizedException('Invalid token issuer');
      }
      if (payload.aud && payload.aud !== 'shahin-motors-admin') {
        throw new UnauthorizedException('Invalid token audience');
      }
      if (payload.tokenType && payload.tokenType !== 'ACCESS') {
        throw new UnauthorizedException('Invalid token type: access token required');
      }
      if (isProd && (!payload.iss || !payload.aud)) {
        throw new UnauthorizedException('Token missing mandatory issuer or audience');
      }

      // Immediate session revocation check (O(1) memory lookup, zero database queries)
      if (payload.tokenVersion !== undefined && this.authService) {
        if (this.authService.isTokenVersionRevoked(payload.sub, payload.tokenVersion)) {
          throw new UnauthorizedException('Authentication session has been revoked');
        }
      }

      // Attach authenticated user identity to request object
      (request as Request & { user: AuthenticatedUser }).user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };

      return true;
    } catch (err: unknown) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Invalid or expired authentication session');
    }
  }

  private extractToken(request: Request): string | null {
    // 1. Prefer HTTP-only secure cookie
    if (request.cookies && request.cookies['access_token']) {
      return request.cookies['access_token'];
    }

    // 2. Fallback to Authorization: Bearer <token> header for API flexibility
    const authHeader = request.headers['authorization'];
    if (authHeader && typeof authHeader === 'string') {
      const [type, token] = authHeader.split(' ');
      if (type === 'Bearer' && token) {
        return token;
      }
    }

    return null;
  }
}
