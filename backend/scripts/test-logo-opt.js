const sharp = require('sharp');
const fs = require('fs');

async function main() {
  const orig = fs.readFileSync('admin/public/brand/logo.png');
  console.log('Original size:', orig.length, 'bytes');

  // Lossless recompression at 1254x1254
  const lossless = await sharp(orig).png({ compressionLevel: 9, effort: 10 }).toBuffer();
  console.log('Lossless PNG (1254x1254):', lossless.length, 'bytes');

  // High quality 512x512 PNG
  const p512 = await sharp(orig).resize(512, 512).png({ compressionLevel: 9, effort: 10 }).toBuffer();
  console.log('512x512 PNG:', p512.length, 'bytes');

  // WebP
  const webp = await sharp(orig).resize(512, 512).webp({ quality: 85 }).toBuffer();
  console.log('512x512 WebP:', webp.length, 'bytes');
}
main();
