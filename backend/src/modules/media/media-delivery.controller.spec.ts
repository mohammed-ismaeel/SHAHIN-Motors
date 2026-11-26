import { Test, TestingModule } from '@nestjs/testing';
import { MediaDeliveryController } from './media-delivery.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { LocalStorageService } from './storage/local-storage.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Request, Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import {
  clearMediaPublicationCache,
  invalidateMediaPublicationCache,
  setMediaCacheEnabled,
} from './media-cache';

jest.mock('fs');

describe('MediaDeliveryController — Public vs Private Access Control', () => {
  let controller: MediaDeliveryController;
  let prisma: {
    vehicleImage: { findFirst: jest.Mock };
    adminUser: { findUnique: jest.Mock };
    brand: { findFirst: jest.Mock };
  };
  let jwtService: { verifyAsync: jest.Mock };
  let storageService: { getStorageRoot: jest.Mock };

  const mockRes = () => {
    const res: Partial<Response> = {
      setHeader: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis(),
      sendFile: jest.fn().mockReturnValue(undefined),
    };
    return res as Response;
  };

  const mockPublishedImage = {
    id: 'img-pub-1',
    url: 'http://localhost:4000/uploads/vehicles/pub-1.jpg',
    vehicle: {
      id: 'veh-1',
      isPublished: true,
      brand: {
        id: 'brand-1',
        isPublished: true,
      },
    },
  };

  const mockDraftImage = {
    id: 'img-draft-1',
    url: 'http://localhost:4000/uploads/vehicles/draft-1.jpg',
    vehicle: {
      id: 'veh-2',
      isPublished: false, // DRAFT VEHICLE
      brand: {
        id: 'brand-1',
        isPublished: true,
      },
    },
  };

  const mockPublishedVehicleDraftBrandImage = {
    id: 'img-draft-brand-1',
    url: 'http://localhost:4000/uploads/vehicles/draft-brand-1.jpg',
    vehicle: {
      id: 'veh-3',
      isPublished: true, // PUBLISHED VEHICLE
      brand: {
        id: 'brand-2',
        isPublished: false, // BUT DRAFT BRAND
      },
    },
  };

  const mockDraftVehicleDraftBrandImage = {
    id: 'img-both-draft-1',
    url: 'http://localhost:4000/uploads/vehicles/both-draft-1.jpg',
    vehicle: {
      id: 'veh-4',
      isPublished: false,
      brand: {
        id: 'brand-2',
        isPublished: false,
      },
    },
  };

  beforeEach(async () => {
    prisma = {
      vehicleImage: { findFirst: jest.fn() },
      adminUser: { findUnique: jest.fn() },
      brand: { findFirst: jest.fn() },
    };

    jwtService = {
      verifyAsync: jest.fn(),
    };

    storageService = {
      getStorageRoot: jest.fn().mockReturnValue(path.resolve(process.cwd(), 'uploads')),
    };

    const configService = {
      get: jest.fn().mockImplementation((key) => {
        if (key === 'jwt.accessSecret') return 'test_jwt_secret';
        if (key === 'corsOrigin') return 'http://localhost:3000,http://localhost:3001';
        if (key === 'adminCorsOrigin') return 'http://localhost:3001';
        return null;
      }),
    };

    (fs.existsSync as jest.Mock).mockReturnValue(true);
    (fs.statSync as jest.Mock).mockReturnValue({
      size: 2048,
      mtimeMs: 1700000000000,
    });
    clearMediaPublicationCache();
    setMediaCacheEnabled(true);

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaDeliveryController],
      providers: [
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: LocalStorageService, useValue: storageService },
      ],
    }).compile();

    controller = module.get<MediaDeliveryController>(MediaDeliveryController);
  });

  describe('getVehicleImage', () => {
    it('allows unauthenticated access for published vehicle images with public caching headers and wildcard CORS', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await controller.getVehicleImage('pub-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'public, no-cache, must-revalidate',
      );
      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/jpeg');
      expect(res.setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
      expect(res.setHeader).toHaveBeenCalledWith('Cross-Origin-Resource-Policy', 'cross-origin');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).not.toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('rejects unauthenticated access for draft vehicle images with 403 Forbidden', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(controller.getVehicleImage('draft-1.jpg', req, res)).rejects.toThrow(
        ForbiddenException,
      );
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('strictly rejects URL query-string token authentication for draft images with 403 Forbidden', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      const res = mockRes();
      const req = {
        headers: {},
        cookies: {},
        query: { token: 'attempted_query_jwt_token' },
      } as unknown as Request;

      await expect(controller.getVehicleImage('draft-1.jpg', req, res)).rejects.toThrow(
        /URL query-string token authentication is prohibited/i,
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('allows authenticated owner access via HTTP-only cookie with trusted CORS origin and private caching', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: { origin: 'http://localhost:3001' },
        cookies: { access_token: 'valid_owner_token' },
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('draft-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, no-cache, no-store, must-revalidate',
      );
      expect(res.setHeader).toHaveBeenCalledWith(
        'Access-Control-Allow-Origin',
        'http://localhost:3001',
      );
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Origin');
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('allows authenticated owner access via Authorization Bearer header', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: {
          origin: 'http://localhost:3001',
          authorization: 'Bearer valid_owner_token',
        },
        cookies: {},
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('draft-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('does NOT reflect untrusted origins or allow credentials for untrusted origins on draft vehicle images', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: { origin: 'http://evil-attacker.com' },
        cookies: { access_token: 'valid_owner_token' },
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('draft-1.jpg', req, res);

      // Verify evil origin is NOT reflected and credentials are NOT granted
      expect(res.setHeader).not.toHaveBeenCalledWith(
        'Access-Control-Allow-Origin',
        'http://evil-attacker.com',
      );
      expect(res.setHeader).not.toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('rejects access if token is expired or revoked', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);
      jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      const res = mockRes();
      const req = {
        headers: {},
        cookies: { access_token: 'expired_token' },
        query: {},
      } as unknown as Request;

      await expect(controller.getVehicleImage('draft-1.jpg', req, res)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws 404 NotFoundException if vehicle image does not exist in database', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(null);
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(controller.getVehicleImage('nonexistent.jpg', req, res)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects path traversal attempts with 400 BadRequestException', async () => {
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(controller.getVehicleImage('../../etc/passwd', req, res)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects unauthenticated access when vehicle is published but its brand is unpublished with 403 Forbidden', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedVehicleDraftBrandImage);
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(controller.getVehicleImage('draft-brand-1.jpg', req, res)).rejects.toThrow(
        ForbiddenException,
      );
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated access when both vehicle and brand are unpublished with 403 Forbidden', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftVehicleDraftBrandImage);
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(controller.getVehicleImage('both-draft-1.jpg', req, res)).rejects.toThrow(
        ForbiddenException,
      );
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('allows authenticated owner access to vehicle image when vehicle is published but brand is unpublished', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedVehicleDraftBrandImage);
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: { origin: 'http://localhost:3001' },
        cookies: { access_token: 'valid_owner_token' },
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('draft-brand-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, no-cache, no-store, must-revalidate',
      );
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });
  });

  describe('getGeneralMedia — Brand Logos Access Control', () => {
    it('allows unauthenticated public access for published brand logos with public caching', async () => {
      prisma.brand.findFirst.mockResolvedValue({ isPublished: true });
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await controller.getGeneralMedia('brands', 'porsche-logo.webp', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'public, no-cache, must-revalidate',
      );
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('rejects unauthenticated public access for unpublished brand logos with 403 Forbidden', async () => {
      prisma.brand.findFirst.mockResolvedValue({ isPublished: false });
      const res = mockRes();
      const req = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await expect(
        controller.getGeneralMedia('brands', 'bugatti-logo.webp', req, res),
      ).rejects.toThrow(ForbiddenException);
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('strictly rejects URL query-string token authentication for unpublished brand logos with 403 Forbidden', async () => {
      prisma.brand.findFirst.mockResolvedValue({ isPublished: false });
      const res = mockRes();
      const req = {
        headers: {},
        cookies: {},
        query: { token: 'leakable_jwt_query_string' },
      } as unknown as Request;

      await expect(
        controller.getGeneralMedia('brands', 'bugatti-logo.webp', req, res),
      ).rejects.toThrow(/URL query-string token authentication is prohibited/i);
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('allows authenticated owner access to unpublished brand logo via HTTP-only cookie', async () => {
      prisma.brand.findFirst.mockResolvedValue({ isPublished: false });
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: { origin: 'http://localhost:3001' },
        cookies: { access_token: 'valid_owner_token' },
        query: {},
      } as unknown as Request;

      await controller.getGeneralMedia('brands', 'bugatti-logo.webp', req, res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, no-cache, no-store, must-revalidate',
      );
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });

    it('allows authenticated owner access to unpublished brand logo via Authorization Bearer header', async () => {
      prisma.brand.findFirst.mockResolvedValue({ isPublished: false });
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });
      prisma.adminUser.findUnique.mockResolvedValue({
        id: 'owner-uuid-1',
        role: 'OWNER',
        tokenVersion: 1,
      });

      const res = mockRes();
      const req = {
        headers: {
          origin: 'http://localhost:3001',
          authorization: 'Bearer valid_owner_token',
        },
        cookies: {},
        query: {},
      } as unknown as Request;

      await controller.getGeneralMedia('brands', 'bugatti-logo.webp', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.sendFile).toHaveBeenCalled();
    });
  });

  describe('Responsive Variants, ETags & Publication Cache', () => {
    it('serves responsive variant when requested via query parameter and variant file exists', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      (fs.existsSync as jest.Mock).mockImplementation((p: string) => {
        return p.includes('pub-1-thumb.webp') || p.includes('pub-1.jpg');
      });

      const res = mockRes();
      const req = {
        headers: {},
        cookies: {},
        query: { size: 'thumb' },
      } as unknown as Request;

      await controller.getVehicleImage('pub-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/webp');
      expect(res.sendFile).toHaveBeenCalledWith(expect.stringContaining('pub-1-thumb.webp'));
    });

    it('serves responsive variant when requested directly by filename suffix', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      (fs.existsSync as jest.Mock).mockImplementation((p: string) => {
        return p.includes('pub-1-thumb.webp') || p.includes('pub-1.jpg');
      });

      const res = mockRes();
      const req = {
        headers: {},
        cookies: {},
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('pub-1-thumb.webp', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/webp');
      expect(res.sendFile).toHaveBeenCalledWith(expect.stringContaining('pub-1-thumb.webp'));
    });

    it('safely falls back to original image if the requested variant file does not exist', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      (fs.existsSync as jest.Mock).mockImplementation((p: string) => {
        if (p.includes('-large.webp')) return false;
        return p.includes('pub-1.jpg');
      });

      const res = mockRes();
      const req = {
        headers: {},
        cookies: {},
        query: { size: 'large' },
      } as unknown as Request;

      await controller.getVehicleImage('pub-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/jpeg');
      expect(res.sendFile).toHaveBeenCalledWith(expect.stringContaining('pub-1.jpg'));
    });

    it('returns HTTP 304 Not Modified when If-None-Match matches ETag', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.statSync as jest.Mock).mockReturnValue({
        size: 4096,
        mtimeMs: 1700000000000,
      });

      const expectedEtag = `W/"${(4096).toString(16)}-${(1700000000000).toString(16)}"`;
      const res = mockRes();
      const req = {
        headers: { 'if-none-match': expectedEtag },
        cookies: {},
        query: {},
      } as unknown as Request;

      await controller.getVehicleImage('pub-1.jpg', req, res);

      expect(res.setHeader).toHaveBeenCalledWith('ETag', expectedEtag);
      expect(res.status).toHaveBeenCalledWith(304);
      expect(res.end).toHaveBeenCalled();
      expect(res.sendFile).not.toHaveBeenCalled();
    });

    it('instantaneously invalidates publication cache when vehicle is unpublished', async () => {
      prisma.vehicleImage.findFirst.mockResolvedValue(mockPublishedImage);
      const res1 = mockRes();
      const reqPublic = { headers: {}, cookies: {}, query: {} } as unknown as Request;

      await controller.getVehicleImage('pub-1.jpg', reqPublic, res1);
      expect(res1.sendFile).toHaveBeenCalled();

      invalidateMediaPublicationCache({ vehicleId: 'veh-1' });

      prisma.vehicleImage.findFirst.mockResolvedValue(mockDraftImage);

      const res2 = mockRes();
      await expect(controller.getVehicleImage('pub-1.jpg', reqPublic, res2)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
