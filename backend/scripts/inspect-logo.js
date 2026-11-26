const sharp = require('sharp');
const fs = require('fs');

async function main() {
  const meta = await sharp('frontend/public/brand/logo.png').metadata();
  console.log('Logo meta:', meta);

  // Check if admin has its own brand logo
  if (fs.existsSync('admin/public/brand/logo.png')) {
    const adminMeta = await sharp('admin/public/brand/logo.png').metadata();
    console.log('Admin logo meta:', adminMeta);
  }
}
main();
