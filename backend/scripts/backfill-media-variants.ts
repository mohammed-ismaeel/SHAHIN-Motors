import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import sharp, { Metadata } from 'sharp';
import { generateResponsiveWebPVariants } from '../src/modules/media/storage/file-validator';

interface BackfillStats {
  totalScanned: number;
  externalSkipped: number;
  alreadyOptimized: number;
  missingFiles: number;
  corruptStubsSkipped: number;
  successfullyProcessed: number;
  dryRunEligible: number;
  originalBytes: number;
  variantBytes: number;
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const isForce = args.includes('--force');

  console.log('='.repeat(70));
  console.log('   SHAHIN MOTORS — Media Pipeline Optimization Backfill CLI');
  console.log('='.repeat(70));
  console.log(` Mode:        ${isDryRun ? 'DRY RUN (no database or disk writes)' : 'EXECUTE'}`);
  console.log(` Force mode:  ${isForce ? 'ENABLED (re-process already optimized)' : 'DISABLED'}`);

  const prisma = new PrismaClient();
  const storageRoot = process.env.MEDIA_STORAGE_ROOT || path.resolve(process.cwd(), 'uploads');
  console.log(` Storage Root: ${storageRoot}`);
  console.log('='.repeat(70));

  const stats: BackfillStats = {
    totalScanned: 0,
    externalSkipped: 0,
    alreadyOptimized: 0,
    missingFiles: 0,
    corruptStubsSkipped: 0,
    successfullyProcessed: 0,
    dryRunEligible: 0,
    originalBytes: 0,
    variantBytes: 0,
  };

  try {
    const images = await prisma.vehicleImage.findMany({
      orderBy: { sortOrder: 'asc' },
    });

    stats.totalScanned = images.length;
    console.log(`Found ${images.length} VehicleImage record(s) in database.\n`);

    for (const img of images) {
      console.log(`[Image ID: ${img.id}] Vehicle: ${img.vehicleId}`);

      // 1. Check if external URL (e.g. Unsplash)
      const isExternal =
        !img.filename ||
        (img.url.startsWith('http') &&
          !img.url.includes('/uploads/vehicles/') &&
          !img.url.includes('localhost'));

      if (isExternal) {
        console.log(`  -> [SKIP: EXTERNAL] Remote external image URL (${img.url}). Preserved.`);
        stats.externalSkipped++;
        continue;
      }

      // 2. Check if already optimized with variants
      if (img.variants && !isForce) {
        console.log(`  -> [SKIP: ALREADY OPTIMIZED] Image has variants metadata:`, img.variants);
        stats.alreadyOptimized++;
        continue;
      }

      // 3. Resolve physical file path
      const filename = img.filename!;
      const filePath = path.resolve(storageRoot, 'vehicles', filename);
      if (!fs.existsSync(filePath)) {
        console.log(`  -> [WARN: MISSING FILE] Physical file not found at: ${filePath}`);
        stats.missingFiles++;
        continue;
      }

      // 4. Inspect file size and decode integrity
      const fileStat = fs.statSync(filePath);
      if (fileStat.size < 128) {
        console.log(
          `  -> [SKIP: CORRUPT/STUB] File is a ${fileStat.size}-byte header stub. Skipping variant generation safely.`,
        );
        stats.corruptStubsSkipped++;
        continue;
      }

      let metadata: Metadata;
      let fileBuffer: Buffer;
      try {
        fileBuffer = await fs.promises.readFile(filePath);
        metadata = await sharp(fileBuffer).metadata();
        if (!metadata.width || !metadata.height) {
          throw new Error('Sharp could not determine image dimensions');
        }
      } catch (decodeErr: any) {
        console.log(
          `  -> [SKIP: DECODE FAILED] File cannot be decoded by Sharp: ${decodeErr.message}. Preserved as-is.`,
        );
        stats.corruptStubsSkipped++;
        continue;
      }

      console.log(
        `  -> [VALID ORIGINAL] ${metadata.width}x${metadata.height} (${metadata.format}, ${(fileStat.size / 1024).toFixed(1)} KB)`,
      );

      if (isDryRun) {
        console.log(`  -> [DRY RUN] Would generate WebP variants (thumb, medium, large) and update DB.`);
        stats.dryRunEligible++;
        continue;
      }

      // 5. Generate responsive WebP variants
      try {
        const variants = await generateResponsiveWebPVariants(fileBuffer);
        const ext = path.extname(filename);
        const baseName = path.basename(filename, ext);

        const variantsJson: Record<string, any> = {};
        let variantsSize = 0;

        for (const variant of variants) {
          const variantFilename = `${baseName}-${variant.name}.webp`;
          const variantPath = path.resolve(storageRoot, 'vehicles', variantFilename);
          await fs.promises.writeFile(variantPath, variant.buffer);

          variantsJson[variant.name] = {
            filename: variantFilename,
            url: `/uploads/vehicles/${variantFilename}`,
            width: variant.width,
            height: variant.height,
            size: variant.size,
            mimeType: 'image/webp',
          };
          variantsSize += variant.size;
        }

        // 6. Update database record
        await prisma.vehicleImage.update({
          where: { id: img.id },
          data: {
            width: metadata.width,
            height: metadata.height,
            fileSize: fileStat.size,
            mimeType: `image/${metadata.format}`,
            variants: variantsJson,
          },
        });

        console.log(
          `  -> [OPTIMIZED] Generated 3 WebP variants (${(variantsSize / 1024).toFixed(1)} KB total). DB updated.`,
        );
        stats.successfullyProcessed++;
        stats.originalBytes += fileStat.size;
        stats.variantBytes += variantsSize;
      } catch (err: any) {
        console.error(`  -> [ERROR] Failed to generate variants for ${img.filename}: ${err.message}`);
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('   BACKFILL EXECUTION SUMMARY');
    console.log('='.repeat(70));
    console.log(` Total VehicleImage records scanned:    ${stats.totalScanned}`);
    console.log(` External URLs skipped (preserved):      ${stats.externalSkipped}`);
    console.log(` Already optimized (skipped):           ${stats.alreadyOptimized}`);
    console.log(` Missing files on storage:               ${stats.missingFiles}`);
    console.log(` Corrupt / header stubs skipped safely: ${stats.corruptStubsSkipped}`);
    if (isDryRun) {
      console.log(` Dry-run eligible for optimization:     ${stats.dryRunEligible}`);
    } else {
      console.log(` Successfully processed & stored:       ${stats.successfullyProcessed}`);
      if (stats.successfullyProcessed > 0) {
        console.log(` Total original bytes processed:        ${stats.originalBytes} bytes`);
        console.log(` Total responsive variants generated:   ${stats.variantBytes} bytes`);
      }
    }
    console.log('='.repeat(70) + '\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Fatal error during media backfill:', err);
  process.exit(1);
});
