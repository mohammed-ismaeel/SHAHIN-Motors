import sharp, { Metadata } from 'sharp';
import { StorageFile, ValidationResult } from './storage.interface';

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_DIMENSION = 5000; // 5000px max width or height
export const MAX_PIXELS = 25_000_000; // 25 Megapixels (prevents decompression bombs)
export const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface SanitizedImage {
  buffer: Buffer;
  format: 'jpeg' | 'png' | 'webp';
  extension: '.jpg' | '.png' | '.webp';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
  size: number;
}

/**
 * Fast binary validation: checks file size, client MIME, script/SVG/executable patterns,
 * and magic byte signatures before attempting full decoding.
 */
export function validateImageFile(file: StorageFile): ValidationResult {
  // 1. Size Validation
  if (!file || !file.buffer) {
    return { isValid: false, error: 'File data is empty or missing' };
  }

  if (file.size > MAX_IMAGE_SIZE || file.buffer.length > MAX_IMAGE_SIZE) {
    return {
      isValid: false,
      error: `File size exceeds maximum limit of 10 MB (${(file.size / (1024 * 1024)).toFixed(2)} MB uploaded)`,
    };
  }

  if (file.buffer.length === 0) {
    return { isValid: false, error: 'Uploaded file is 0 bytes' };
  }

  // 2. Client MIME check
  const declaredMime = file.mimetype.toLowerCase();
  if (declaredMime === 'image/svg+xml' || file.originalname.toLowerCase().endsWith('.svg')) {
    return { isValid: false, error: 'SVG images are strictly prohibited for security reasons' };
  }

  if (!ALLOWED_MIME_TYPES.has(declaredMime)) {
    return {
      isValid: false,
      error: `Unsupported image format '${declaredMime}'. Allowed formats are JPEG, PNG, and WebP`,
    };
  }

  // 3. Security checks for executable / script content
  const headerHex = file.buffer.subarray(0, 16).toString('hex');
  const initialText = file.buffer.subarray(0, 256).toString('utf8').toLowerCase();

  // Executable signatures (DOS/PE MZ, ELF, Mach-O)
  if (headerHex.startsWith('4d5a') || headerHex.startsWith('7f454c46')) {
    return { isValid: false, error: 'Executable binary files are strictly prohibited' };
  }

  // Script signatures (HTML, XML, PHP, bash)
  if (
    initialText.includes('<svg') ||
    initialText.includes('<?xml') ||
    initialText.includes('<?php') ||
    initialText.includes('<script') ||
    initialText.startsWith('#!/')
  ) {
    return { isValid: false, error: 'SVG or script payloads are strictly prohibited' };
  }

  // 4. Magic Bytes Inspection
  const buf = file.buffer;

  // JPEG: Starts with FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return {
      isValid: true,
      detectedMime: 'image/jpeg',
      extension: '.jpg',
    };
  }

  // PNG: Starts with 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return {
      isValid: true,
      detectedMime: 'image/png',
      extension: '.png',
    };
  }

  // WebP: Starts with RIFF (52 49 46 46), bytes 8-11 are WEBP (57 45 42 50)
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return {
      isValid: true,
      detectedMime: 'image/webp',
      extension: '.webp',
    };
  }

  return {
    isValid: false,
    error: 'File content does not match genuine JPEG, PNG, or WebP binary signatures',
  };
}

/**
 * Full image decoding, dimension validation, decompression bomb prevention,
 * and metadata sanitization using Sharp.
 * Strips EXIF metadata and generates canonical re-encoded image streams.
 */
export async function processAndSanitizeImage(file: StorageFile): Promise<SanitizedImage> {
  // 1. Initial fast validation
  const validation = validateImageFile(file);
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid image file');
  }

  // 2. Decode with Sharp enforcing pixel limit (prevents decompression bombs)
  const pipeline = sharp(file.buffer, {
    failOn: 'error',
    limitInputPixels: MAX_PIXELS,
  });

  let metadata: Metadata;
  try {
    metadata = await pipeline.metadata();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Input image exceeds pixel limit') || msg.includes('pixel limit')) {
      throw new Error(
        `Decompression bomb detected: image exceeds maximum pixel limit of ${MAX_PIXELS} pixels`,
      );
    }
    throw new Error(`Corrupted or malformed image payload: ${msg}`);
  }

  // 3. Verify decoded format
  if (!metadata.format || !['jpeg', 'png', 'webp'].includes(metadata.format)) {
    throw new Error(
      `Unsupported image format '${metadata.format}' detected during decoding. Allowed: JPEG, PNG, WebP`,
    );
  }

  // 4. Verify decoded dimensions
  if (!metadata.width || !metadata.height || metadata.width < 10 || metadata.height < 10) {
    throw new Error('Image dimensions are too small or invalid (minimum 10x10 pixels required)');
  }

  if (metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
    throw new Error(
      `Image dimensions (${metadata.width}x${metadata.height}) exceed maximum allowed limit of ${MAX_DIMENSION}x${MAX_DIMENSION} pixels`,
    );
  }

  // 5. Re-encode and sanitize: strips all EXIF/GPS/device metadata while respecting EXIF orientation
  let sanitizedBuffer: Buffer;
  let extension: '.jpg' | '.png' | '.webp';
  let mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  const format = metadata.format as 'jpeg' | 'png' | 'webp';

  if (format === 'jpeg') {
    sanitizedBuffer = await pipeline.rotate().jpeg({ quality: 85, mozjpeg: true }).toBuffer();
    extension = '.jpg';
    mimeType = 'image/jpeg';
  } else if (format === 'png') {
    sanitizedBuffer = await pipeline.rotate().png({ compressionLevel: 8 }).toBuffer();
    extension = '.png';
    mimeType = 'image/png';
  } else {
    sanitizedBuffer = await pipeline.rotate().webp({ quality: 85 }).toBuffer();
    extension = '.webp';
    mimeType = 'image/webp';
  }

  return {
    buffer: sanitizedBuffer,
    format,
    extension,
    mimeType,
    width: metadata.width,
    height: metadata.height,
    size: sanitizedBuffer.length,
  };
}

export interface VariantSpec {
  name: 'thumb' | 'medium' | 'large';
  maxWidth: number;
  quality: number;
}

export const VARIANT_SPECS: VariantSpec[] = [
  { name: 'thumb', maxWidth: 320, quality: 80 },
  { name: 'medium', maxWidth: 800, quality: 80 },
  { name: 'large', maxWidth: 1600, quality: 82 },
];

export interface GeneratedVariant {
  name: 'thumb' | 'medium' | 'large';
  buffer: Buffer;
  width: number;
  height: number;
  size: number;
  mimeType: 'image/webp';
  extension: '.webp';
}

/**
 * Generates responsive WebP image variants (thumb: 320w, medium: 800w, large: 1600w)
 * preserving aspect ratio, without enlargement, and stripping metadata.
 */
export async function generateResponsiveWebPVariants(
  imageBuffer: Buffer,
): Promise<GeneratedVariant[]> {
  const variants: GeneratedVariant[] = [];
  for (const spec of VARIANT_SPECS) {
    const resizedBuffer = await sharp(imageBuffer, { failOn: 'error' })
      .resize({
        width: spec.maxWidth,
        withoutEnlargement: true,
        fit: 'inside',
      })
      .webp({ quality: spec.quality, effort: 4 })
      .toBuffer();

    const meta = await sharp(resizedBuffer).metadata();
    variants.push({
      name: spec.name,
      buffer: resizedBuffer,
      width: meta.width || spec.maxWidth,
      height: meta.height || 0,
      size: resizedBuffer.length,
      mimeType: 'image/webp',
      extension: '.webp',
    });
  }
  return variants;
}
