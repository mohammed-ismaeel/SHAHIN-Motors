const sharp = require('sharp');
const fs = require('fs');

async function main() {
  const orig = fs.readFileSync('admin/public/brand/logo.png');

  // Backup original to logo-master.png if not already backed up
  if (!fs.existsSync('admin/public/brand/logo-master.png')) {
    fs.writeFileSync('admin/public/brand/logo-master.png', orig);
  }
  if (!fs.existsSync('frontend/public/brand/logo-master.png')) {
    fs.writeFileSync('frontend/public/brand/logo-master.png', orig);
  }

  // Generate crisp 512x512 PNG (retina-ready for 32px-160px UI displays)
  const optPng = await sharp(orig)
    .resize(512, 512)
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();

  fs.writeFileSync('admin/public/brand/logo.png', optPng);
  fs.writeFileSync('frontend/public/brand/logo.png', optPng);

  // Generate 512x512 WebP
  const optWebp = await sharp(orig)
    .resize(512, 512)
    .webp({ quality: 85, effort: 6 })
    .toBuffer();

  fs.writeFileSync('admin/public/brand/logo.webp', optWebp);
  fs.writeFileSync('frontend/public/brand/logo.webp', optWebp);

  console.log(`Successfully optimized logo.png from ${orig.length} bytes to ${optPng.length} bytes (saved ${( (orig.length - optPng.length) / 1024 ).toFixed(1)} KB, -${( (orig.length - optPng.length)/orig.length*100 ).toFixed(1)}%)`);
  console.log(`Generated logo.webp at ${optWebp.length} bytes (${(optWebp.length/1024).toFixed(1)} KB, -${( (orig.length - optWebp.length)/orig.length*100 ).toFixed(1)}%)`);
}

main().catch(console.error);
