import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import {
  StorageFile,
  StorageService,
  StoredFileResult,
  ValidationResult,
  ImageVariantInfo,
} from './storage.interface';
import {
  validateImageFile,
  processAndSanitizeImage,
  generateResponsiveWebPVariants,
} from './file-validator';
import sharp from 'sharp';

@Injectable()
export class LocalStorageService implements StorageService {
  private readonly logger = new Logger(LocalStorageService.name);
  private readonly storageRoot: string;
  private readonly publicUrlPrefix: string;

  constructor(private readonly configService: ConfigService) {
    const configuredPath = this.configService.get<string>('media.storagePath', 'uploads');
    // Resolve absolute root outside temporary build folders
    this.storageRoot = path.isAbsolute(configuredPath)
      ? configuredPath
      : path.resolve(process.cwd(), configuredPath);

    this.publicUrlPrefix = this.configService
      .get<string>('media.publicUrlPrefix', 'http://localhost:4000/uploads')
      .replace(/\/$/, '');

    // Ensure root storage directory exists with safe permissions
    if (!fs.existsSync(this.storageRoot)) {
      fs.mkdirSync(this.storageRoot, { recursive: true, mode: 0o755 });
    }
  }

  /**
   * Fast file validation: checks file size, client MIME, and binary magic bytes.
   */
  validateFile(file: StorageFile): ValidationResult {
    return validateImageFile(file);
  }

  /**
   * Decodes, sanitizes, normalizes, and saves a validated image file to persistent local storage.
   * Uses UUID-generated filenames, strips metadata, and prevents directory traversal.
   */
  async saveFile(file: StorageFile, subfolder = 'vehicles'): Promise<StoredFileResult> {
    // 1. Process, validate, and sanitize image with Sharp
    const sanitized = await processAndSanitizeImage(file);

    // Sanitize subfolder and prevent directory traversal
    const cleanSubfolder = path.normalize(subfolder).replace(/^(\.\.(\/|\\|$))+/, '');
    const targetDir = path.resolve(this.storageRoot, cleanSubfolder);

    // Verify targetDir remains strictly within storageRoot
    if (!targetDir.startsWith(this.storageRoot)) {
      throw new Error('Path traversal detected');
    }

    if (!fs.existsSync(targetDir)) {
      await fs.promises.mkdir(targetDir, { recursive: true, mode: 0o755 });
    }

    const fileId = crypto.randomUUID();
    const generatedFilename = `${fileId}${sanitized.extension}`;
    const destinationPath = path.resolve(targetDir, generatedFilename);

    await fs.promises.writeFile(destinationPath, sanitized.buffer, { mode: 0o644 });

    // Generate responsive WebP variants for vehicle images
    const variants: Record<string, ImageVariantInfo> = {};
    const createdVariantPaths: string[] = [];

    if (cleanSubfolder === 'vehicles') {
      try {
        const generatedVariants = await generateResponsiveWebPVariants(sanitized.buffer);
        for (const variant of generatedVariants) {
          const variantFilename = `${fileId}-${variant.name}${variant.extension}`;
          const variantPath = path.resolve(targetDir, variantFilename);
          await fs.promises.writeFile(variantPath, variant.buffer, { mode: 0o644 });
          createdVariantPaths.push(variantPath);

          const variantRelUrl = `${cleanSubfolder.replace(/\\/g, '/')}/${variantFilename}`;
          variants[variant.name] = {
            name: variant.name,
            filename: variantFilename,
            url: `${this.publicUrlPrefix}/${variantRelUrl}`,
            width: variant.width,
            height: variant.height,
            size: variant.size,
            mimeType: variant.mimeType,
          };
        }
      } catch (variantErr) {
        // Rollback created variant files and original on failure to maintain filesystem consistency
        for (const vp of createdVariantPaths) {
          await fs.promises.unlink(vp).catch(() => undefined);
        }
        await fs.promises.unlink(destinationPath).catch(() => undefined);
        throw variantErr;
      }
    }

    // Construct stable public URL
    const relativeUrl = `${cleanSubfolder.replace(/\\/g, '/')}/${generatedFilename}`;
    const publicUrl = `${this.publicUrlPrefix}/${relativeUrl}`;

    return {
      id: fileId,
      filename: generatedFilename,
      path: destinationPath,
      url: publicUrl,
      size: sanitized.size,
      mimeType: sanitized.mimeType,
      width: sanitized.width,
      height: sanitized.height,
      variants: Object.keys(variants).length > 0 ? variants : undefined,
    };
  }

  /**
   * Generates responsive WebP variants for an existing valid original image on disk.
   * Used for idempotent backfills and migrations without re-encoding the original.
   */
  async generateVariantsForExistingFile(
    subfolder: string,
    filename: string,
  ): Promise<{
    width: number;
    height: number;
    fileSize: number;
    mimeType: string;
    variants: Record<string, ImageVariantInfo>;
  } | null> {
    const cleanSubfolder = path.normalize(subfolder).replace(/^(\.\.(\/|\\|$))+/, '');
    const cleanFilename = path.basename(filename);
    const targetDir = path.resolve(this.storageRoot, cleanSubfolder);
    const sourcePath = path.resolve(targetDir, cleanFilename);

    if (!fs.existsSync(sourcePath)) {
      return null;
    }

    const fileBuffer = await fs.promises.readFile(sourcePath);
    // Verify file is readable by Sharp and retrieve dimensions
    const meta = await sharp(fileBuffer).metadata();
    if (!meta.width || !meta.height) {
      throw new Error('Image metadata invalid or unreadable');
    }

    const fileId = path.parse(cleanFilename).name.replace(/-(thumb|medium|large)$/, '');
    const generatedVariants = await generateResponsiveWebPVariants(fileBuffer);
    const variants: Record<string, ImageVariantInfo> = {};

    for (const variant of generatedVariants) {
      const variantFilename = `${fileId}-${variant.name}${variant.extension}`;
      const variantPath = path.resolve(targetDir, variantFilename);
      await fs.promises.writeFile(variantPath, variant.buffer, { mode: 0o644 });

      const variantRelUrl = `${cleanSubfolder.replace(/\\/g, '/')}/${variantFilename}`;
      variants[variant.name] = {
        name: variant.name,
        filename: variantFilename,
        url: `${this.publicUrlPrefix}/${variantRelUrl}`,
        width: variant.width,
        height: variant.height,
        size: variant.size,
        mimeType: variant.mimeType,
      };
    }

    const ext = path.extname(cleanFilename).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };

    return {
      width: meta.width,
      height: meta.height,
      fileSize: fileBuffer.length,
      mimeType: mimeMap[ext] || 'image/jpeg',
      variants,
    };
  }

  /**
   * Permanently deletes a physical file from local storage, along with all responsive variants.
   * Path traversal protected and sanitized against leaking host system paths in logs.
   */
  async deleteFile(fileUrlOrRelativePath: string): Promise<boolean> {
    try {
      if (!fileUrlOrRelativePath) return false;

      // Extract relative path from URL if a full URL is supplied
      let relativePath = fileUrlOrRelativePath;
      if (fileUrlOrRelativePath.startsWith(this.publicUrlPrefix)) {
        relativePath = fileUrlOrRelativePath.slice(this.publicUrlPrefix.length).replace(/^\//, '');
      } else if (fileUrlOrRelativePath.startsWith('/uploads/')) {
        relativePath = fileUrlOrRelativePath.slice('/uploads/'.length);
      }

      // Sanitize path against directory traversal
      const normalizedRelative = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
      const filePath = path.resolve(this.storageRoot, normalizedRelative);

      // Verify path traversal safety (must stay strictly within storageRoot)
      if (!filePath.startsWith(this.storageRoot + path.sep) && filePath !== this.storageRoot) {
        this.logger.warn('Path traversal attempt blocked during media deletion');
        return false;
      }

      let deleted = false;
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        deleted = true;
      }

      // Also clean up any associated responsive variants ({fileId}-thumb.webp, medium, large)
      const parsed = path.parse(filePath);
      const baseId = parsed.name.replace(/-(thumb|medium|large)$/, '');
      for (const variant of ['thumb', 'medium', 'large']) {
        const variantPath = path.resolve(parsed.dir, `${baseId}-${variant}.webp`);
        if (fs.existsSync(variantPath)) {
          await fs.promises.unlink(variantPath).catch(() => undefined);
          deleted = true;
        }
      }

      return deleted;
    } catch (err: unknown) {
      // Do not leak internal host filesystem paths in error logs
      const errName = err instanceof Error ? err.name : 'UnknownError';
      this.logger.error(`Failed to delete physical media file: ${errName}`);
      return false;
    }
  }

  getStorageRoot(): string {
    return this.storageRoot;
  }
}
