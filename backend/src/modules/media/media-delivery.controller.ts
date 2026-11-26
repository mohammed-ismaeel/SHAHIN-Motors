import {
  Controller,
  Get,
  Param,
  Req,
  Res,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as path from 'path';
import * as fs from 'fs';
import { PrismaService } from '../../prisma/prisma.service';
import { LocalStorageService } from './storage/local-storage.service';
import { getMediaPublicationCache, setMediaPublicationCache } from './media-cache';

@ApiTags('Media')
@Controller('uploads')
export class MediaDeliveryController {
  private readonly logger = new Logger(MediaDeliveryController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly storageService: LocalStorageService,
  ) {}

  private getAllowedOrigins(): string[] {
    const corsOrigin = this.configService.get<string>(
      'corsOrigin',
      'http://localhost:3000,http://localhost:3001',
    );
    const adminCorsOrigin = this.configService.get<string>(
      'adminCorsOrigin',
      'http://localhost:3001',
    );
    const rawOrigins = [...corsOrigin.split(','), ...adminCorsOrigin.split(',')];
    return Array.from(
      new Set(rawOrigins.map((o) => o.trim()).filter((o) => o.length > 0 && o !== '*')),
    );
  }

  @Get('vehicles/:filename')
  @ApiOperation({
    summary: 'Deliver vehicle media asset with publication, variant, and access control',
  })
  @ApiParam({
    name: 'filename',
    description: 'Stored image filename (e.g. uuid.jpg or uuid-thumb.webp)',
  })
  @ApiQuery({
    name: 'size',
    required: false,
    description: 'Responsive size variant (thumb, medium, large)',
    enum: ['thumb', 'medium', 'large'],
  })
  @ApiResponse({ status: 200, description: 'Image delivered successfully' })
  @ApiResponse({ status: 304, description: 'Image not modified (conditional request ETag match)' })
  @ApiResponse({
    status: 403,
    description:
      'Access denied: vehicle is unpublished and owner authentication is missing/invalid',
  })
  @ApiResponse({ status: 404, description: 'Image not found' })
  async getVehicleImage(
    @Param('filename') filename: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 1. Sanitize filename to prevent directory traversal
    const cleanFilename = path.basename(filename);
    if (cleanFilename !== filename || !/^[\w\-.]+$/.test(cleanFilename)) {
      throw new BadRequestException('Invalid filename');
    }

    // 2. Parse requested variant from filename suffix (uuid-thumb.webp) or query (?size=thumb)
    const variantMatch = cleanFilename.match(/^(.+?)-(thumb|thumbnail|medium|large)\.webp$/i);
    let baseIdentifier = path.parse(cleanFilename).name;
    let requestedVariant: string | null = null;

    if (variantMatch) {
      baseIdentifier = variantMatch[1];
      const matchedKey = variantMatch[2].toLowerCase();
      requestedVariant = matchedKey === 'thumbnail' ? 'thumb' : matchedKey;
    } else if (req.query?.size) {
      const qSize = String(req.query.size).toLowerCase();
      if (qSize === 'thumb' || qSize === 'thumbnail') requestedVariant = 'thumb';
      else if (qSize === 'medium') requestedVariant = 'medium';
      else if (qSize === 'large') requestedVariant = 'large';
    }

    // 3. Resolve publication status using bounded in-memory cache
    const cacheKey = `vehicle_img:${baseIdentifier}`;
    const cached = getMediaPublicationCache(cacheKey);
    let isPublic = false;
    let originalFilename: string = cleanFilename;

    if (cached) {
      isPublic = cached.isPublic;
      if (cached.originalFilename) {
        originalFilename = cached.originalFilename;
      }
    } else {
      // Query database for image, vehicle, and brand publication status
      // Indexed filename lookup with fallback to base identifier prefix and URL contains
      let image = await this.prisma.vehicleImage.findFirst({
        where: { filename: cleanFilename },
        include: {
          vehicle: {
            select: {
              id: true,
              isPublished: true,
              brand: {
                select: {
                  id: true,
                  isPublished: true,
                },
              },
            },
          },
        },
      });

      if (!image) {
        image = await this.prisma.vehicleImage.findFirst({
          where: {
            url: { contains: variantMatch ? baseIdentifier : cleanFilename },
          },
          include: {
            vehicle: {
              select: {
                id: true,
                isPublished: true,
                brand: {
                  select: {
                    id: true,
                    isPublished: true,
                  },
                },
              },
            },
          },
        });
      }

      if (!image || !image.vehicle) {
        throw new NotFoundException('Vehicle image not found');
      }

      isPublic = Boolean(image.vehicle.isPublished && image.vehicle.brand?.isPublished);
      if (image.filename) {
        originalFilename = image.filename;
      }

      if (isPublic) {
        setMediaPublicationCache(cacheKey, {
          isPublic,
          vehicleId: image.vehicle.id,
          brandId: image.vehicle.brand?.id,
          originalFilename,
        });
      }
    }

    // 4. Resolve physical file path with graceful fallback to original if variant is missing
    const storageRoot = path.resolve(this.storageService.getStorageRoot());
    let targetFilename = cleanFilename;

    if (requestedVariant) {
      const variantFilename = `${baseIdentifier}-${requestedVariant}.webp`;
      const candidateVariantPath = path.resolve(storageRoot, 'vehicles', variantFilename);
      if (fs.existsSync(candidateVariantPath)) {
        targetFilename = variantFilename;
      } else {
        // Safe fallback: serve original file if variant has not been generated yet
        targetFilename = originalFilename || cleanFilename;
      }
    } else {
      const directPath = path.resolve(storageRoot, 'vehicles', cleanFilename);
      if (!fs.existsSync(directPath) && originalFilename && originalFilename !== cleanFilename) {
        targetFilename = originalFilename;
      }
    }

    const filePath = path.resolve(storageRoot, 'vehicles', targetFilename);

    // Verify path safety
    if (!filePath.startsWith(storageRoot + path.sep) && filePath !== storageRoot) {
      throw new BadRequestException('Invalid path');
    }

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Physical media file not found on storage');
    }

    // 5. Access Control & CORS Headers: Published vs Draft Policy
    // Enforce publication policy: Image is publicly accessible ONLY IF BOTH vehicle and its brand are published
    const origin = req.headers.origin;
    const allowedOrigins = this.getAllowedOrigins();

    if (!isPublic) {
      // Draft / Unpublished vehicle image OR unpublished brand: Requires authenticated Owner (via cookie or Bearer header)
      await this.verifyOwnerAccess(req);

      // Private cache for draft images
      res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

      // Exact CORS for trusted admin origins with credentials (never wildcard)
      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
      }
    } else {
      // Public catalog image: Revalidation required so publication revocation is immediately respected by intermediaries
      res.setHeader('Cache-Control', 'public, no-cache, must-revalidate');
      res.setHeader('Access-Control-Allow-Origin', '*');
    }

    // 6. ETag generation and HTTP 304 conditional validation
    let etag: string | undefined;
    try {
      if (typeof fs.statSync === 'function') {
        const stats = fs.statSync(filePath);
        if (stats && typeof stats.size === 'number') {
          etag = `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs || 0).toString(16)}"`;
          res.setHeader('ETag', etag);
        }
      }
    } catch {
      // Graceful fallback if statSync is unavailable
    }

    if (etag) {
      const ifNoneMatch = req.headers['if-none-match'];
      if (ifNoneMatch && (ifNoneMatch === etag || ifNoneMatch === etag.replace(/^W\//, ''))) {
        if (typeof res.status === 'function') {
          return res.status(304).end();
        }
      }
    }

    // 7. Content Security & MIME Headers
    const ext = path.extname(targetFilename).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };
    const contentType = mimeMap[ext] || 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    return res.sendFile(filePath);
  }

  @Get(':subfolder/:filename')
  @ApiOperation({ summary: 'Deliver general media assets (e.g. brand logos)' })
  async getGeneralMedia(
    @Param('subfolder') subfolder: string,
    @Param('filename') filename: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (subfolder === 'vehicles') {
      return this.getVehicleImage(filename, req, res);
    }

    const cleanSubfolder = path.basename(subfolder);
    const cleanFilename = path.basename(filename);
    if (!/^[\w-]+$/.test(cleanSubfolder) || !/^[\w\-.]+$/.test(cleanFilename)) {
      throw new BadRequestException('Invalid media path');
    }

    const storageRoot = path.resolve(this.storageService.getStorageRoot());
    const filePath = path.resolve(storageRoot, cleanSubfolder, cleanFilename);

    if (!filePath.startsWith(storageRoot + path.sep) && filePath !== storageRoot) {
      throw new BadRequestException('Invalid path');
    }

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Physical media file not found on storage');
    }

    const ext = path.extname(cleanFilename).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };
    res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    // Access control: if brand logo belongs to an unpublished brand (or not found), require Owner authentication
    if (subfolder === 'brands') {
      const brand = await this.prisma.brand.findFirst({
        where: { logoUrl: { contains: cleanFilename } },
        select: { isPublished: true },
      });

      if (!brand || !brand.isPublished) {
        await this.verifyOwnerAccess(req);
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

        const origin = req.headers.origin;
        const allowedOrigins = this.getAllowedOrigins();
        if (origin && allowedOrigins.includes(origin)) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Access-Control-Allow-Credentials', 'true');
          res.setHeader('Vary', 'Origin');
        }
      } else {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, no-cache, must-revalidate');
      }
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }

    return res.sendFile(filePath);
  }

  private async verifyOwnerAccess(req: Request) {
    // Explicitly reject query parameter tokens to prevent token leakage in server logs / browser history
    if (req.query?.token) {
      throw new ForbiddenException(
        'Access denied: URL query-string token authentication is prohibited. Use HTTP-only cookie or Authorization header.',
      );
    }

    // Accept authentication ONLY through HTTP-only access_token cookie or Authorization Bearer header
    const token =
      req.cookies?.access_token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null);

    if (!token) {
      throw new ForbiddenException(
        'Access denied: unpublished and owner authentication is required',
      );
    }

    try {
      const secret = this.configService.get<string>('jwt.accessSecret');
      const payload = await this.jwtService.verifyAsync<{
        role?: string;
        sub?: string;
        tokenVersion?: number;
        iss?: string;
        aud?: string;
        tokenType?: string;
      }>(token, { secret });

      if (payload.iss && payload.iss !== 'shahin-motors-api') {
        throw new ForbiddenException('Access denied: invalid token issuer');
      }
      if (payload.aud && payload.aud !== 'shahin-motors-admin') {
        throw new ForbiddenException('Access denied: invalid token audience');
      }
      if (payload.tokenType && payload.tokenType !== 'ACCESS') {
        throw new ForbiddenException('Access denied: access token required');
      }

      if (payload.role !== 'OWNER') {
        throw new ForbiddenException('Access denied: Owner role required');
      }

      // Verify token version in database
      const user = await this.prisma.adminUser.findUnique({
        where: { id: payload.sub },
      });

      if (!user || user.tokenVersion !== payload.tokenVersion || user.role !== 'OWNER') {
        throw new ForbiddenException('Access denied: session is expired or revoked');
      }
    } catch (err: unknown) {
      if (err instanceof ForbiddenException) throw err;
      // Never log or leak the raw token
      throw new ForbiddenException('Access denied: invalid or expired credentials');
    }
  }
}
