import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { AdminUser } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const mockAdminUser: AdminUser = {
    id: 'admin-uuid-1',
    email: 'owner@ztrmotors.com',
    passwordHash: '$2a$12$e6yM6Xq8g7.3X3g45yM6Xq8g7.3X3g45yM6Xq8g7.3X3g45yM6Xq',
    name: 'Showroom Owner',
    role: 'OWNER',
    tokenVersion: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            adminUser: {
              findUnique: jest.fn(),
              update: jest.fn().mockResolvedValue({ ...mockAdminUser, tokenVersion: 2 }),
            },
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest
              .fn()
              .mockImplementation((payload) => Promise.resolve(`mock-jwt-${payload.sub}`)),
            verifyAsync: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string, defaultValue?: unknown) => {
              if (key === 'jwt.accessSecret') return 'test_access_secret';
              if (key === 'jwt.refreshSecret') return 'test_refresh_secret';
              if (key === 'jwt.accessExpiresIn') return '15m';
              if (key === 'jwt.refreshExpiresIn') return '7d';
              return defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('validateUser', () => {
    it('should validate and return user on correct credentials', async () => {
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(mockAdminUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser({
        email: 'owner@ztrmotors.com',
        password: 'ValidPassword123!',
      });

      expect(result).toEqual(mockAdminUser);
    });

    it('should normalize email to lowercase and trim whitespace', async () => {
      const findSpy = jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(mockAdminUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await service.validateUser({
        email: '  OWNER@ztrmotors.com  ',
        password: 'ValidPassword123!',
      });

      expect(findSpy).toHaveBeenCalledWith({
        where: { email: 'owner@ztrmotors.com' },
      });
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(null);

      await expect(
        service.validateUser({
          email: 'unknown@ztrmotors.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when password does not match', async () => {
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(mockAdminUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.validateUser({
          email: 'owner@ztrmotors.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('login', () => {
    it('should return user info and token pair upon successful login', async () => {
      jest.spyOn(service, 'validateUser').mockResolvedValue(mockAdminUser);

      const result = await service.login({
        email: 'owner@ztrmotors.com',
        password: 'ValidPassword123!',
      });

      expect(result.user).toEqual({
        id: mockAdminUser.id,
        email: mockAdminUser.email,
        name: mockAdminUser.name,
        role: mockAdminUser.role,
      });
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });
  });

  describe('refresh', () => {
    it('should throw UnauthorizedException when refresh token is missing or empty', async () => {
      await expect(service.refresh('')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when refresh token verification fails', async () => {
      jest.spyOn(jwtService, 'verifyAsync').mockRejectedValue(new Error('Invalid token'));

      await expect(service.refresh('invalid-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user from token no longer exists in DB', async () => {
      jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue({
        sub: 'deleted-user-id',
        email: 'deleted@ztrmotors.com',
        role: 'OWNER',
      });
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(null);

      await expect(service.refresh('valid-looking-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException on token replay when tokenVersion does not match DB', async () => {
      jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue({
        sub: mockAdminUser.id,
        email: mockAdminUser.email,
        role: mockAdminUser.role,
        tokenVersion: 1,
      });
      jest
        .spyOn(prisma.adminUser, 'findUnique')
        .mockResolvedValue({ ...mockAdminUser, tokenVersion: 2 });

      await expect(service.refresh('replayed-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should rotate tokens and return updated token pair when refresh token is valid', async () => {
      jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue({
        sub: mockAdminUser.id,
        email: mockAdminUser.email,
        role: mockAdminUser.role,
        tokenVersion: 1,
      });
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(mockAdminUser);
      jest
        .spyOn(prisma.adminUser, 'update')
        .mockResolvedValue({ ...mockAdminUser, tokenVersion: 2 });

      const result = await service.refresh('valid-refresh-token');

      expect(result.user.id).toBe(mockAdminUser.id);
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });
  });

  describe('getCurrentUser', () => {
    it('should return user profile without passwordHash', async () => {
      const safeUser = {
        id: mockAdminUser.id,
        email: mockAdminUser.email,
        name: mockAdminUser.name,
        role: mockAdminUser.role,
        tokenVersion: 1,
        createdAt: mockAdminUser.createdAt,
        updatedAt: mockAdminUser.updatedAt,
      };
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(safeUser as AdminUser);

      const result = await service.getCurrentUser(mockAdminUser.id);
      expect(result).toEqual(safeUser);
      expect((result as unknown as { passwordHash?: string }).passwordHash).toBeUndefined();
    });

    it('should throw UnauthorizedException when user is not found', async () => {
      jest.spyOn(prisma.adminUser, 'findUnique').mockResolvedValue(null);

      await expect(service.getCurrentUser('nonexistent-id')).rejects.toThrow(UnauthorizedException);
    });
  });
});
