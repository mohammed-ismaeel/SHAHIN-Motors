const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const prisma = new PrismaClient();

async function checkFile(filePath) {
  const stat = fs.statSync(filePath);
  const buf = fs.readFileSync(filePath);
  const headerHex = buf.subarray(0, 16).toString('hex');
  const previewText = buf.subarray(0, 30).toString('utf8');

  let sharpMeta = null;
  let isValidImage = false;
  try {
    sharpMeta = await sharp(buf).metadata();
    isValidImage = Boolean(sharpMeta.width && sharpMeta.height);
  } catch (err) {
    sharpMeta = { error: err.message };
  }

  return {
    path: filePath,
    size: stat.size,
    headerHex,
    previewText,
    isValidImage,
    sharpMeta,
  };
}

async function main() {
  console.log('=== DETAILED MEDIA STORAGE AUDIT ===');

  // Check upload directories
  for (const dir of ['backend/uploads', 'uploads']) {
    const absDir = path.resolve(dir);
    console.log(`\nDirectory: ${absDir} (exists: ${fs.existsSync(absDir)})`);
    if (!fs.existsSync(absDir)) continue;

    const subfolders = fs.readdirSync(absDir);
    for (const sub of subfolders) {
      const subPath = path.join(absDir, sub);
      if (fs.statSync(subPath).isDirectory()) {
        const files = fs.readdirSync(subPath);
        console.log(`  Subfolder '${sub}' contains ${files.length} files:`);
        for (const f of files.slice(0, 5)) {
          const filePath = path.join(subPath, f);
          const info = await checkFile(filePath);
          console.log(`    - ${f} (${info.size} bytes): isValidImage=${info.isValidImage}, headerHex=${info.headerHex}, preview=${JSON.stringify(info.previewText)}`);
        }
        if (files.length > 5) {
          console.log(`    ... and ${files.length - 5} more`);
        }
      }
    }
  }

  console.log('\n=== PRISMA VEHICLE IMAGES DETAILED ===');
  const allImages = await prisma.vehicleImage.findMany();
  for (const img of allImages) {
    console.log(`ID: ${img.id} | isPrimary: ${img.isPrimary} | sort: ${img.sortOrder} | url: ${img.url} | filename: ${img.filename} | variants: ${JSON.stringify(img.variants)}`);
  }

  console.log('\n=== PRISMA BRANDS DETAILED ===');
  const allBrands = await prisma.brand.findMany();
  for (const b of allBrands) {
    console.log(`Brand: ${b.name} (${b.slug}) | logoUrl: ${b.logoUrl}`);
  }

  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
