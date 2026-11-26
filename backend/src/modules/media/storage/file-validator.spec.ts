import sharp from 'sharp';
import { validateImageFile, processAndSanitizeImage, MAX_DIMENSION } from './file-validator';
import { StorageFile } from './storage.interface';

describe('FileValidator — Magic Bytes & Sharp Image Processing Security', () => {
  describe('Fast Binary Validation (validateImageFile)', () => {
    it('accepts valid JPEG image header with FF D8 FF signature', () => {
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'porsche-gt3.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: jpegBuffer.length,
        buffer: jpegBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(true);
      expect(result.detectedMime).toBe('image/jpeg');
      expect(result.extension).toBe('.jpg');
    });

    it('accepts valid PNG image header with standard 8-byte signature', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'ferrari.png',
        encoding: '7bit',
        mimetype: 'image/png',
        size: pngBuffer.length,
        buffer: pngBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(true);
      expect(result.detectedMime).toBe('image/png');
      expect(result.extension).toBe('.png');
    });

    it('accepts valid WebP image header with RIFF and WEBP signature', () => {
      const webpBuffer = Buffer.from([
        0x52,
        0x49,
        0x46,
        0x46, // RIFF
        0x24,
        0x00,
        0x00,
        0x00, // size
        0x57,
        0x45,
        0x42,
        0x50, // WEBP
        0x56,
        0x50,
        0x38,
        0x20, // VP8
      ]);
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'mclaren.webp',
        encoding: '7bit',
        mimetype: 'image/webp',
        size: webpBuffer.length,
        buffer: webpBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(true);
      expect(result.detectedMime).toBe('image/webp');
      expect(result.extension).toBe('.webp');
    });

    it('rejects SVG images with clear error message', () => {
      const svgContent = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>',
      );
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'vector.svg',
        encoding: '7bit',
        mimetype: 'image/svg+xml',
        size: svgContent.length,
        buffer: svgContent,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/SVG images are strictly prohibited/i);
    });

    it('rejects disguised executable binaries with image MIME type', () => {
      const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'trojan.png',
        encoding: '7bit',
        mimetype: 'image/png',
        size: exeBuffer.length,
        buffer: exeBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/Executable binary files are strictly prohibited/i);
    });

    it('rejects disguised PHP or HTML scripts', () => {
      const scriptBuffer = Buffer.from('<?php system($_GET["cmd"]); ?>');
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'backdoor.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: scriptBuffer.length,
        buffer: scriptBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/script payloads are strictly prohibited/i);
    });

    it('rejects files exceeding maximum limit of 10 MB', () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024);
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'huge.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: largeBuffer.length,
        buffer: largeBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/exceeds maximum limit of 10 MB/i);
    });

    it('rejects unallowed MIME types like PDF or text', () => {
      const textBuffer = Buffer.from('Just a text file');
      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'notes.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: textBuffer.length,
        buffer: textBuffer,
      };

      const result = validateImageFile(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/Unsupported image format/i);
    });
  });

  describe('Sharp Decoding, Sanitization & Decompression Defense (processAndSanitizeImage)', () => {
    it('decodes, sanitizes, and normalizes a genuine JPEG image', async () => {
      const rawJpeg = await sharp({
        create: {
          width: 200,
          height: 150,
          channels: 3,
          background: { r: 255, g: 100, b: 50 },
        },
      })
        .jpeg()
        .toBuffer();

      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'gt3.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: rawJpeg.length,
        buffer: rawJpeg,
      };

      const sanitized = await processAndSanitizeImage(file);
      expect(sanitized.format).toBe('jpeg');
      expect(sanitized.extension).toBe('.jpg');
      expect(sanitized.mimeType).toBe('image/jpeg');
      expect(sanitized.width).toBe(200);
      expect(sanitized.height).toBe(150);
      expect(sanitized.buffer.length).toBeGreaterThan(0);
    });

    it('decodes, sanitizes, and normalizes a genuine PNG image', async () => {
      const rawPng = await sharp({
        create: {
          width: 100,
          height: 100,
          channels: 4,
          background: { r: 0, g: 255, b: 0, alpha: 1 },
        },
      })
        .png()
        .toBuffer();

      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'ferrari.png',
        encoding: '7bit',
        mimetype: 'image/png',
        size: rawPng.length,
        buffer: rawPng,
      };

      const sanitized = await processAndSanitizeImage(file);
      expect(sanitized.format).toBe('png');
      expect(sanitized.extension).toBe('.png');
      expect(sanitized.mimeType).toBe('image/png');
      expect(sanitized.width).toBe(100);
      expect(sanitized.height).toBe(100);
    });

    it('rejects corrupted or truncated image streams with valid magic bytes', async () => {
      // Valid JPEG header bytes followed by corrupted garbage
      const corruptedJpeg = Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
      ]);

      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'corrupted.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: corruptedJpeg.length,
        buffer: corruptedJpeg,
      };

      await expect(processAndSanitizeImage(file)).rejects.toThrow(
        /Corrupted or malformed image payload/i,
      );
    });

    it('rejects images exceeding maximum dimensions of 5000x5000', async () => {
      const oversizedJpeg = await sharp({
        create: {
          width: 5001,
          height: 100,
          channels: 3,
          background: { r: 10, g: 10, b: 10 },
        },
      })
        .jpeg()
        .toBuffer();

      const file: StorageFile = {
        fieldname: 'files',
        originalname: 'wide.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: oversizedJpeg.length,
        buffer: oversizedJpeg,
      };

      await expect(processAndSanitizeImage(file)).rejects.toThrow(
        new RegExp(`exceed maximum allowed limit of ${MAX_DIMENSION}x${MAX_DIMENSION}`, 'i'),
      );
    });
  });
});
