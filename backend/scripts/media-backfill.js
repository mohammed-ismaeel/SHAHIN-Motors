const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const prisma = new PrismaClient();

const VARIANT_SPECS = [
  { name: 'thumb', maxWidth: 320, quality: 80 },
  { name: 'medium', maxWidth: 800, quality: 80 },
  { name: 'large', maxWidth: 1600, quality: 82 },
];

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  console.log(`=== SHAHIN MOTORS MEDIA PIPELINE BACKFILL & AUDIT UTILITY ===`);
  console.log(`Mode: ${isDryRun ? 'DRY-RUN (Safe Read-Only Simulation)' : 'EXECUTE (Active Safe Migration)'}\n`);

  const storageRoot = path.resolve(__dirname, '../uploads');
  const vehicleUploadsDir = path.join(storageRoot, 'vehicles');

  console.log(`Storage root: ${storageRoot}`);
  console.log(`Vehicles upload directory: ${vehicleUploadsDir}\n`);

  const images = await prisma.vehicleImage.findMany({
    include: {
      vehicle: {
        select: {
          id: true,
          model: true,
          brand: { select: { name: true } }
        }
      }
    }
  });

  console.log(`Found ${images.length} total VehicleImage records.`);

  const summary = {
    totalRecords: images.length,
    remoteRecords: 0,
    localRecords: 0,
    validLocalFiles: 0,
    invalidOrStubFiles: 0,
    missingFiles: 0,
    alreadyOptimized: 0,
    backfilled: 0,
  };

  for (const img of images) {
    const isRemote = /^https?:\/\//i.test(img.url) && !img.url.includes('/uploads/');
    if (isRemote) {
      summary.remoteRecords++;
      continue;
    }
    summary.localRecords++;

    const filename = img.filename || path.basename(img.url.split('?')[0]);
    const filePath = path.join(vehicleUploadsDir, filename);

    if (!fs.existsSync(filePath)) {
      console.warn(`[MISSING] Image ID ${img.id}: physical file not found at ${filePath}`);
      summary.missingFiles++;
      continue;
    }

    const stat = fs.statSync(filePath);
    if (stat.size < 100) {
      console.warn(`[STUB/INVALID] Image ID ${img.id} (${filename}): file size ${stat.size} bytes is a test/seed stub. Skipping safely.`);
      summary.invalidOrStubFiles++;
      continue;
    }

    let meta;
    try {
      meta = await sharp(filePath).metadata();
      if (!meta.width || !meta.height) throw new Error('Invalid dimensions');
    } catch (err) {
      console.warn(`[CORRUPT] Image ID ${img.id} (${filename}): cannot decode with Sharp (${err.message}). Skipping safely.`);
      summary.invalidOrStubFiles++;
      continue;
    }

    summary.validLocalFiles++;

    // Check existing variants
    const baseId = path.parse(filename).name.replace(/-(thumb|medium|large)$/, '');
    const missingVariants = [];
    for (const spec of VARIANT_SPECS) {
      const vPath = path.join(vehicleUploadsDir, `${baseId}-${spec.name}.webp`);
      if (!fs.existsSync(vPath)) {
        missingVariants.push(spec);
      }
    }

    if (missingVariants.length === 0 && img.variants) {
      summary.alreadyOptimized++;
      continue;
    }

    console.log(`[ACTION NEEDED] Image ID ${img.id} (${filename}): ${missingVariants.length} variants missing.`);
    if (isDryRun) {
      console.log(`  -> [DRY-RUN] Would generate WebP variants: ${missingVariants.map(v => v.name).join(', ')}`);
      summary.backfilled++;
    } else {
      const fileBuffer = fs.readFileSync(filePath);
      const variantsData = (typeof img.variants === 'object' && img.variants) ? { ...img.variants } : {};

      for (const spec of missingVariants) {
        // Skip large variant if original width is smaller than 800px to save storage
        if (spec.name === 'large' && meta.width <= 800) {
          console.log(`  -> Skipping ${spec.name} (image width ${meta.width}px <= 800px)`);
          continue;
        }

        const variantFilename = `${baseId}-${spec.name}.webp`;
        const variantPath = path.join(vehicleUploadsDir, variantFilename);
        const resized = await sharp(fileBuffer)
          .resize({ width: spec.maxWidth, withoutEnlargement: true, fit: 'inside' })
          .webp({ quality: spec.quality, effort: 4 })
          .toBuffer();

        fs.writeFileSync(variantPath, resized);
        const vMeta = await sharp(resized).metadata();

        variantsData[spec.name] = {
          name: spec.name,
          filename: variantFilename,
          url: `http://localhost:4000/uploads/vehicles/${variantFilename}`,
          width: vMeta.width,
          height: vMeta.height,
          size: resized.length,
          mimeType: 'image/webp',
        };
        console.log(`  -> Generated ${variantFilename} (${(resized.length / 1024).toFixed(1)} KB)`);
      }

      await prisma.vehicleImage.update({
        where: { id: img.id },
        data: {
          width: meta.width,
          height: meta.height,
          fileSize: stat.size,
          mimeType: meta.format ? `image/${meta.format}` : 'image/jpeg',
          variants: variantsData,
        }
      });
      console.log(`  -> Updated Prisma metadata for image ID ${img.id}`);
      summary.backfilled++;
    }
  }

  console.log('\n=== SUMMARY ===');
  console.table(summary);
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
