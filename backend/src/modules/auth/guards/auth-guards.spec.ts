import { ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { OwnerGuard } from './owner.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

describe('Auth Guards', () => {
  describe('JwtAuthGuard', () => {
    let guard: JwtAuthGuard;
    let jwtService: { verifyAsync: jest.Mock };
    let configService: { get: jest.Mock };

    beforeEach(() => {
      jwtService = {
        verifyAsync: jest.fn(),
      };
      configService = {
        get: jest.fn().mockReturnValue('test-secret'),
      };
      guard = new JwtAuthGuard(
        jwtService as unknown as JwtService,
        configService as unknown as ConfigService,
      );
    });

    interface MockRequest {
      cookies: Record<string, string>;
      headers: Record<string, string>;
      user?: AuthenticatedUser;
    }

    function createMockContext(
      cookies: Record<string, string> = {},
      headers: Record<string, string> = {},
    ): { context: ExecutionContext; req: MockRequest } {
      const req: MockRequest = { cookies, headers };
      const context = {
        switchToHttp: () => ({
          getRequest: () => req,
        }),
      } as unknown as ExecutionContext;
      return { context, req };
    }

    it('should extract and verify token from cookie', async () => {
      const { context, req } = createMockContext({
        access_token: 'cookie-jwt-token',
      });
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-id',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
      });

      const canActivate = await guard.canActivate(context);

      expect(canActivate).toBe(true);
      expect(jwtService.verifyAsync).toHaveBeenCalledWith('cookie-jwt-token', {
        secret: 'test-secret',
      });
      expect(req.user).toEqual({
        id: 'owner-id',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
      });
    });

    it('should extract and verify token from Authorization: Bearer header when cookie missing', async () => {
      const { context, req } = createMockContext({}, { authorization: 'Bearer header-jwt-token' });
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-id',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
      });

      const canActivate = await guard.canActivate(context);

      expect(canActivate).toBe(true);
      expect(jwtService.verifyAsync).toHaveBeenCalledWith('header-jwt-token', {
        secret: 'test-secret',
      });
      expect(req.user).toEqual({
        id: 'owner-id',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
      });
    });

    it('should throw UnauthorizedException if no token is present', async () => {
      const { context } = createMockContext();

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if token verification fails', async () => {
      const { context } = createMockContext({ access_token: 'expired-token' });
      jwtService.verifyAsync.mockRejectedValue(new Error('Token expired'));

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('OwnerGuard', () => {
    let guard: OwnerGuard;

    beforeEach(() => {
      guard = new OwnerGuard();
    });

    function createMockContext(user: AuthenticatedUser | null): ExecutionContext {
      return {
        switchToHttp: () => ({
          getRequest: () => ({ user }),
        }),
      } as unknown as ExecutionContext;
    }

    it('should allow access when user role is OWNER', () => {
      const context = createMockContext({
        id: 'owner-id',
        email: 'owner@ztrmotors.com',
        role: 'OWNER',
      });
      expect(guard.canActivate(context)).toBe(true);
    });

    it('should throw ForbiddenException when user is missing', () => {
      const context = createMockContext(null);
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when user role is not OWNER', () => {
      const context = createMockContext({
        id: 'guest-id',
        email: 'staff@ztrmotors.com',
        role: 'STAFF',
      });
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
