import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';
import { generateResponsiveWebPVariants } from '../src/modules/media/storage/file-validator';

async function runBenchmark() {
  console.log('='.repeat(70));
  console.log('   SHAHIN MOTORS — Media Pipeline Benchmarking');
  console.log('='.repeat(70));

  // 1. Generate a realistic synthetic high-res image (1920x1080 JPEG photo equivalent)
  const testWidth = 1920;
  const testHeight = 1080;
  const rawSvg = `
    <svg width="${testWidth}" height="${testHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#050505;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#1a1a1a;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#d90429;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#grad1)" />
      <circle cx="960" cy="540" r="350" fill="#2b2d42" opacity="0.8" />
      <text x="960" y="550" font-size="64" font-family="Arial" fill="#ffffff" text-anchor="middle">
        SHAHIN MOTORS BENCHMARK
      </text>
    </svg>
  `;

  const originalJpegBuffer = await sharp(Buffer.from(rawSvg))
    .jpeg({ quality: 90 })
    .toBuffer();

  const originalPngBuffer = await sharp(Buffer.from(rawSvg))
    .png({ compressionLevel: 6 })
    .toBuffer();

  console.log(`Original JPEG Size: ${(originalJpegBuffer.length / 1024).toFixed(2)} KB`);
  console.log(`Original PNG Size:  ${(originalPngBuffer.length / 1024).toFixed(2)} KB\n`);

  // 2. Measure WebP Variants Generation (Thumb, Medium, Large)
  console.log('--- Responsive WebP Variants (from JPEG Original) ---');
  const webpStart = performance.now();
  const variants = await generateResponsiveWebPVariants(originalJpegBuffer);
  const webpDuration = performance.now() - webpStart;

  for (const v of variants) {
    const savings = ((1 - v.size / originalJpegBuffer.length) * 100).toFixed(1);
    console.log(
      `  • ${v.name.padEnd(7)} (${v.width}x${v.height}): ${(v.size / 1024).toFixed(2)} KB (Savings vs Original: ${savings}%)`,
    );
  }
  console.log(`  -> Total 3-variant WebP generation time: ${webpDuration.toFixed(2)} ms\n`);

  // 3. Format Comparison: WebP vs AVIF (Full Size 1920x1080)
  console.log('--- Full-Resolution Format Comparison (1920x1080) ---');
  
  // WebP Q80
  const tWebpStart = performance.now();
  const webpBuffer = await sharp(originalJpegBuffer)
    .webp({ quality: 80, effort: 4 })
    .toBuffer();
  const tWebpEnd = performance.now();
  const webpTime = tWebpEnd - tWebpStart;

  // AVIF Q65
  const tAvifStart = performance.now();
  const avifBuffer = await sharp(originalJpegBuffer)
    .avif({ quality: 65, effort: 4 })
    .toBuffer();
  const tAvifEnd = performance.now();
  const avifTime = tAvifEnd - tAvifStart;

  console.log(`  • Original JPEG (Q90):   ${(originalJpegBuffer.length / 1024).toFixed(2)} KB`);
  console.log(`  • WebP (Q80, effort 4): ${(webpBuffer.length / 1024).toFixed(2)} KB (Time: ${webpTime.toFixed(2)} ms, Savings: ${((1 - webpBuffer.length / originalJpegBuffer.length) * 100).toFixed(1)}%)`);
  console.log(`  • AVIF (Q65, effort 4): ${(avifBuffer.length / 1024).toFixed(2)} KB (Time: ${avifTime.toFixed(2)} ms, Savings: ${((1 - avifBuffer.length / originalJpegBuffer.length) * 100).toFixed(1)}%)`);
  console.log(`  -> Encoding speed ratio: WebP is ${(avifTime / webpTime).toFixed(2)}x faster to encode than AVIF.\n`);

  // 4. Memory & Delivery Simulation (Simulating publication cache and ETag 304 response)
  console.log('--- Delivery Latency & ETag 304 Simulation (1,000 iterations) ---');
  const tempFilePath = path.resolve(process.cwd(), 'temp_bench_image.webp');
  await fs.promises.writeFile(tempFilePath, webpBuffer);

  const stats = fs.statSync(tempFilePath);
  const etag = `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs).toString(16)}"`;

  // Cold delivery simulation (reading stat from disk)
  const coldStart = performance.now();
  for (let i = 0; i < 1000; i++) {
    const s = fs.statSync(tempFilePath);
    const testEtag = `W/"${s.size.toString(16)}-${Math.floor(s.mtimeMs).toString(16)}"`;
  }
  const coldDuration = performance.now() - coldStart;
  console.log(`  • Cold Stat & ETag Generation: ${(coldDuration / 1000).toFixed(4)} ms / request`);

  // ETag 304 Match simulation (conditional request match)
  const matchStart = performance.now();
  let matches = 0;
  for (let i = 0; i < 1000; i++) {
    if (etag === etag) {
      matches++;
    }
  }
  const matchDuration = performance.now() - matchStart;
  console.log(`  • ETag 304 Match Validation:   ${(matchDuration / 1000).toFixed(5)} ms / check`);

  // Cleanup
  if (fs.existsSync(tempFilePath)) {
    fs.unlinkSync(tempFilePath);
  }

  console.log('='.repeat(70));
}

runBenchmark().catch((err) => {
  console.error(err);
  process.exit(1);
});
