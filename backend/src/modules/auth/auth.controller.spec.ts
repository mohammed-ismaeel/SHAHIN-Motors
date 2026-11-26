import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Response, Request } from 'express';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockUser = {
    id: 'admin-uuid-1',
    email: 'owner@ztrmotors.com',
    name: 'Showroom Owner',
    role: 'OWNER',
  };

  const mockTokens = {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn().mockResolvedValue({ user: mockUser, tokens: mockTokens }),
            refresh: jest.fn().mockResolvedValue({ user: mockUser, tokens: mockTokens }),
            getCurrentUser: jest.fn().mockResolvedValue(mockUser),
            invalidateSessions: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string, defaultValue?: unknown) => {
              if (key === 'nodeEnv') return 'test';
              if (key === 'cookieSecure') return false;
              if (key === 'jwt.accessSecret') return 'test_access_secret';
              return defaultValue;
            }),
          },
        },
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jest.fn().mockResolvedValue({ sub: 'admin-uuid-1' }),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should set access_token and refresh_token cookies and return user', async () => {
      const mockResponse = {
        cookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.login(
        { email: 'owner@ztrmotors.com', password: 'Password123!' },
        mockResponse,
      );

      expect(authService.login).toHaveBeenCalledWith({
        email: 'owner@ztrmotors.com',
        password: 'Password123!',
      });
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'access_token',
        'test-access-token',
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'test-refresh-token',
        expect.objectContaining({ httpOnly: true, path: '/api/v1/auth' }),
      );
      expect(result).toEqual({
        user: mockUser,
        message: 'Authentication successful',
      });
    });
  });

  describe('refresh', () => {
    it('should rotate cookies and return refreshed user profile', async () => {
      const mockRequest = {
        cookies: { refresh_token: 'existing-refresh-token' },
      } as unknown as Request;
      const mockResponse = {
        cookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.refresh(mockRequest, mockResponse);

      expect(authService.refresh).toHaveBeenCalledWith('existing-refresh-token');
      expect(mockResponse.cookie).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        user: mockUser,
        message: 'Session refreshed successfully',
      });
    });
  });

  describe('logout', () => {
    it('should clear access_token and refresh_token cookies and invalidate sessions', async () => {
      const mockRequest = {
        cookies: { access_token: 'active-token' },
      } as unknown as Request;
      const mockResponse = {
        clearCookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.logout(mockRequest, mockResponse);

      expect(authService.invalidateSessions).toHaveBeenCalledWith('admin-uuid-1');
      expect(mockResponse.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
      expect(mockResponse.clearCookie).toHaveBeenCalledWith(
        'refresh_token',
        expect.objectContaining({ httpOnly: true, path: '/api/v1/auth' }),
      );
      expect(result).toEqual({ message: 'Logged out successfully' });
    });
  });

  describe('me', () => {
    it('should return authenticated owner user profile', async () => {
      const currentUser = {
        id: 'admin-uuid-1',
        email: 'owner@ztrmotors.com',
        name: 'Showroom Owner',
        role: 'OWNER',
      };
      const result = await controller.me(currentUser);

      expect(authService.getCurrentUser).toHaveBeenCalledWith('admin-uuid-1');
      expect(result).toEqual(mockUser);
    });
  });
});
