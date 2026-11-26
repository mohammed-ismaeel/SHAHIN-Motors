const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');

function downloadImage(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadImage(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to download: status ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        fs.writeFileSync(dest, buffer);
        resolve(buffer);
      });
    }).on('error', reject);
  });
}

async function runBenchmark() {
  const scratchDir = path.resolve(__dirname, 'scratch');
  if (!fs.existsSync(scratchDir)) {
    fs.mkdirSync(scratchDir, { recursive: true });
  }

  // Representative vehicle image from seed (Mercedes-Benz / Porsche luxury car)
  const sourceUrl = 'https://images.unsplash.com/photo-1617788138017-80ad40651399?fit=crop&w=1920&q=90';
  const sourceFile = path.join(scratchDir, 'sample-vehicle.jpg');

  console.log('Downloading representative automotive image for benchmark...');
  let sourceBuffer;
  if (fs.existsSync(sourceFile) && fs.statSync(sourceFile).size > 10000) {
    sourceBuffer = fs.readFileSync(sourceFile);
  } else {
    try {
      sourceBuffer = await downloadImage(sourceUrl, sourceFile);
    } catch (err) {
      console.warn('Network download failed, using local logo for benchmark:', err.message);
      sourceBuffer = fs.readFileSync(path.resolve(__dirname, '../../frontend/public/brand/logo.png'));
    }
  }

  const meta = await sharp(sourceBuffer).metadata();
  console.log(`Original image: ${meta.width}x${meta.height}, format=${meta.format}, size=${sourceBuffer.length} bytes (${(sourceBuffer.length / 1024).toFixed(1)} KB)`);

  const variants = [
    { name: 'thumb', width: 320, webpQ: 80, avifQ: 65 },
    { name: 'medium', width: 800, webpQ: 80, avifQ: 65 },
    { name: 'large', width: 1600, webpQ: 82, avifQ: 68 },
  ];

  const results = [];

  for (const v of variants) {
    console.log(`\n--- Benchmarking ${v.name.toUpperCase()} (width: ${v.width}px) ---`);

    // First resize to target dimensions
    const resizedBuffer = await sharp(sourceBuffer)
      .resize({ width: v.width, fit: 'inside', withoutEnlargement: true })
      .toBuffer();

    // 1. WebP Benchmark (effort: 4)
    const webpIterations = 5;
    let webpTotalTime = 0;
    let webpBuffer = null;
    for (let i = 0; i < webpIterations; i++) {
      const t0 = performance.now();
      webpBuffer = await sharp(resizedBuffer)
        .webp({ quality: v.webpQ, effort: 4 })
        .toBuffer();
      webpTotalTime += (performance.now() - t0);
    }
    const webpAvgTime = webpTotalTime / webpIterations;

    // 2. AVIF Benchmark (effort: 4)
    const avifIterations = 5;
    let avifTotalTime = 0;
    let avifBuffer = null;
    for (let i = 0; i < avifIterations; i++) {
      const t0 = performance.now();
      avifBuffer = await sharp(resizedBuffer)
        .avif({ quality: v.avifQ, effort: 4 })
        .toBuffer();
      avifTotalTime += (performance.now() - t0);
    }
    const avifAvgTime = avifTotalTime / avifIterations;

    // 3. AVIF Fast Benchmark (effort: 2)
    let avifFastTotalTime = 0;
    let avifFastBuffer = null;
    for (let i = 0; i < avifIterations; i++) {
      const t0 = performance.now();
      avifFastBuffer = await sharp(resizedBuffer)
        .avif({ quality: v.avifQ, effort: 2 })
        .toBuffer();
      avifFastTotalTime += (performance.now() - t0);
    }
    const avifFastAvgTime = avifFastTotalTime / avifIterations;

    const sizeReductionVsWebp = ((webpBuffer.length - avifBuffer.length) / webpBuffer.length * 100).toFixed(1);
    const cpuOverheadFactor = (avifAvgTime / webpAvgTime).toFixed(1);

    results.push({
      variant: v.name,
      targetWidth: v.width,
      webp: {
        sizeBytes: webpBuffer.length,
        sizeKb: (webpBuffer.length / 1024).toFixed(1),
        avgEncodeMs: webpAvgTime.toFixed(1),
      },
      avif: {
        sizeBytes: avifBuffer.length,
        sizeKb: (avifBuffer.length / 1024).toFixed(1),
        avgEncodeMs: avifAvgTime.toFixed(1),
      },
      avifFast: {
        sizeBytes: avifFastBuffer.length,
        sizeKb: (avifFastBuffer.length / 1024).toFixed(1),
        avgEncodeMs: avifFastAvgTime.toFixed(1),
      },
      sizeSavingsVsWebpPercent: `${sizeReductionVsWebp}%`,
      cpuOverheadFactor: `${cpuOverheadFactor}x`,
    });
  }

  console.log('\n=== EMPIRICAL WEBP VS AVIF BENCHMARK RESULTS ===');
  console.table(results.map(r => ({
    Variant: r.variant,
    Width: r.targetWidth,
    'WebP Size (KB)': r.webp.sizeKb,
    'WebP Encode (ms)': r.webp.avgEncodeMs,
    'AVIF Size (KB)': r.avif.sizeKb,
    'AVIF Encode (ms)': r.avif.avgEncodeMs,
    'AVIF Savings vs WebP': r.sizeSavingsVsWebpPercent,
    'AVIF CPU Slowdown': r.cpuOverheadFactor,
  })));

  // Write results JSON
  fs.writeFileSync(
    path.join(scratchDir, 'benchmark-results.json'),
    JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2)
  );

  console.log('\nBenchmark completed successfully. Saved to backend/scripts/scratch/benchmark-results.json');
}

runBenchmark().catch(err => {
  console.error('Benchmark error:', err);
  process.exit(1);
});
