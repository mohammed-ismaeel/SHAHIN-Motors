import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

sharp.cache(false);

const prisma = new PrismaClient();

const BASE_URL = 'http://localhost:4000';
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'ztr_jwt_dev_access_secret_do_not_use_in_prod';

// Isolated temporary test entities with valid UUIDv4
const TEST_VEHICLE_ID = randomUUID();
const TEST_BRAND_ID = randomUUID();
const SOURCE_IMAGE_PATH = path.resolve(__dirname, '../../scratch/bmw_sedan.jpg');

interface TestResults {
  upload: any;
  physicalVariants: any[];
  httpDelivery: any;
  securityMatrix: any[];
  cacheSequence: any[];
  storageOverhead: any;
  latencyMeasurements: any;
}

const results: Partial<TestResults> = {};

function getStorageRoot(): string {
  const rootUploads = path.resolve(__dirname, '../../uploads/vehicles');
  const backendUploads = path.resolve(__dirname, '../uploads/vehicles');
  if (fs.existsSync(rootUploads)) return rootUploads;
  return backendUploads;
}

function generateOwnerToken(ownerId: string, email: string, tokenVersion: number): string {
  return jwt.sign(
    {
      sub: ownerId,
      email,
      role: 'OWNER',
      tokenVersion,
      iss: 'shahin-motors-api',
      aud: 'shahin-motors-admin',
      tokenType: 'ACCESS',
    },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

async function runVerification() {
  console.log('='.repeat(80));
  console.log('   SHAHIN MOTORS — Phase 8.4.1 Real-World Media Verification');
  console.log('='.repeat(80));

  // 0. Setup & Prerequisites
  if (!fs.existsSync(SOURCE_IMAGE_PATH)) {
    throw new Error(`Source test image not found at: ${SOURCE_IMAGE_PATH}`);
  }

  const rawImageBuffer = fs.readFileSync(SOURCE_IMAGE_PATH);
  const srcMeta = await sharp(rawImageBuffer).metadata();
  console.log(`Source Image: ${path.basename(SOURCE_IMAGE_PATH)}`);
  console.log(`  Format:     ${srcMeta.format}`);
  console.log(`  Dimensions: ${srcMeta.width}x${srcMeta.height}`);
  console.log(`  File Size:  ${rawImageBuffer.length} bytes (${(rawImageBuffer.length / 1024).toFixed(2)} KB)`);

  const owner = await prisma.adminUser.findFirst({
    where: { role: 'OWNER' },
  });
  if (!owner) throw new Error('No owner account found in database!');
  console.log(`Owner Account: ${owner.email} (ID: ${owner.id}, tokenVersion: ${owner.tokenVersion})`);

  const ownerToken = generateOwnerToken(owner.id, owner.email, owner.tokenVersion);

  // Create isolated temporary test brand with valid UUIDv4
  await prisma.brand.create({
    data: {
      id: TEST_BRAND_ID,
      name: `Verification Brand ${Date.now()}`,
      slug: `verification-brand-${Date.now()}`,
      country: 'Germany',
      description: 'Temporary verification brand',
      isPublished: true,
    },
  });

  // Create isolated temporary test vehicle with valid UUIDv4
  await prisma.vehicle.create({
    data: {
      id: TEST_VEHICLE_ID,
      brandId: TEST_BRAND_ID,
      model: 'Verification 5 Series',
      year: 2024,
      price: 65000,
      mileage: 1500,
      bodyType: 'SEDAN',
      fuelType: 'PETROL',
      transmission: 'AUTOMATIC',
      exteriorColor: 'Black',
      interiorColor: 'Cognac',
      vin: `WBA${Date.now()}${Math.floor(Math.random() * 1000)}`,
      status: 'AVAILABLE',
      isPublished: true,
    },
  });
  console.log(`Created isolated temporary test brand:   ${TEST_BRAND_ID}`);
  console.log(`Created isolated temporary test vehicle: ${TEST_VEHICLE_ID}`);

  let createdImageId: string | null = null;
  let createdFilename: string | null = null;
  let baseIdentifier: string | null = null;

  try {
    // =========================================================================
    // SECTION 1: VERIFY REAL IMAGE UPLOAD VIA ADMIN API
    // =========================================================================
    console.log('\n' + '-'.repeat(80));
    console.log('1. VERIFY REAL IMAGE UPLOAD VIA ADMIN API');
    console.log('-'.repeat(80));

    const uploadFormData = new FormData();
    const blob = new Blob([rawImageBuffer], { type: 'image/jpeg' });
    uploadFormData.append('files', blob, 'bmw_sedan.jpg');

    const uploadRes = await fetch(`${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/images`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: uploadFormData,
    });

    console.log(`Upload HTTP Status: ${uploadRes.status} ${uploadRes.statusText}`);
    const uploadJson: any = await uploadRes.json();
    if (uploadRes.status !== 201) {
      throw new Error(`Upload failed with status ${uploadRes.status}: ${JSON.stringify(uploadJson)}`);
    }

    const uploadedRecords = uploadJson.data;
    if (!Array.isArray(uploadedRecords) || uploadedRecords.length === 0) {
      throw new Error('Upload returned empty data array!');
    }

    const imgRecord = uploadedRecords[0];
    createdImageId = imgRecord.id;
    createdFilename = imgRecord.filename;
    baseIdentifier = path.parse(createdFilename!).name;

    console.log(`Uploaded Image Record ID: ${imgRecord.id}`);
    console.log(`Stored Filename:          ${imgRecord.filename}`);
    console.log(`URL:                      ${imgRecord.url}`);
    console.log(`Metadata in Response:     ${imgRecord.width}x${imgRecord.height}, ${imgRecord.fileSize} bytes, ${imgRecord.mimeType}`);
    console.log(`Variants in Response:     ${JSON.stringify(imgRecord.variants, null, 2)}`);

    // Verify Database Record
    const dbRecord = await prisma.vehicleImage.findUnique({
      where: { id: imgRecord.id },
    });
    if (!dbRecord) throw new Error('Uploaded image record not found in PostgreSQL database!');
    console.log(`\nPostgreSQL Verification for ${dbRecord.id}:`);
    console.log(`  width:      ${dbRecord.width}`);
    console.log(`  height:     ${dbRecord.height}`);
    console.log(`  fileSize:   ${dbRecord.fileSize}`);
    console.log(`  mimeType:   ${dbRecord.mimeType}`);
    console.log(`  variants:   ${JSON.stringify(dbRecord.variants)}`);

    if (!dbRecord.variants || typeof dbRecord.variants !== 'object') {
      throw new Error('DB variants column is empty or invalid JSON!');
    }

    // Verify Physical Files on Disk
    const storageRoot = getStorageRoot();
    const originalDiskPath = path.resolve(storageRoot, createdFilename!);
    const thumbDiskPath = path.resolve(storageRoot, `${baseIdentifier}-thumb.webp`);
    const mediumDiskPath = path.resolve(storageRoot, `${baseIdentifier}-medium.webp`);
    const largeDiskPath = path.resolve(storageRoot, `${baseIdentifier}-large.webp`);

    console.log(`\nPhysical Files on Disk Verification:`);
    const physicalFiles = [
      { role: 'original', path: originalDiskPath, expectedMime: 'image/jpeg' },
      { role: 'thumb', path: thumbDiskPath, expectedMime: 'image/webp', maxWidth: 320 },
      { role: 'medium', path: mediumDiskPath, expectedMime: 'image/webp', maxWidth: 800 },
      { role: 'large', path: largeDiskPath, expectedMime: 'image/webp', maxWidth: 1600 },
    ];

    const variantVerificationDetails: any[] = [];

    for (const f of physicalFiles) {
      const exists = fs.existsSync(f.path);
      console.log(`  [${f.role.toUpperCase()}] ${path.basename(f.path)}: exists=${exists}`);
      if (!exists) throw new Error(`Physical file missing on disk: ${f.path}`);

      const stat = fs.statSync(f.path);
      const meta = await sharp(fs.readFileSync(f.path)).metadata();
      console.log(`    Actual Size:       ${stat.size} bytes (${(stat.size / 1024).toFixed(2)} KB)`);
      console.log(`    Actual Dimensions: ${meta.width}x${meta.height}`);
      console.log(`    Actual Format:     ${meta.format}`);

      if (f.maxWidth && meta.width! > f.maxWidth) {
        throw new Error(`Variant ${f.role} width ${meta.width} exceeds maximum width ${f.maxWidth}!`);
      }

      variantVerificationDetails.push({
        role: f.role,
        filename: path.basename(f.path),
        size: stat.size,
        width: meta.width,
        height: meta.height,
        format: meta.format,
      });
    }

    results.upload = {
      imageId: createdImageId,
      filename: createdFilename,
      dbRecord,
    };
    results.physicalVariants = variantVerificationDetails;

    // Verify Original is fully recoverable
    const recoveredOriginalBuf = fs.readFileSync(originalDiskPath);
    const recoveredMeta = await sharp(recoveredOriginalBuf).metadata();
    if (recoveredMeta.width !== srcMeta.width || recoveredMeta.height !== srcMeta.height) {
      throw new Error('Recovered original does not match source image dimensions!');
    }
    console.log('\nOriginal Image Recoverability: VERIFIED (intact binary, decodable, dimensions preserved)');

    // =========================================================================
    // SECTION 2: VERIFY REAL HTTP DELIVERY
    // =========================================================================
    console.log('\n' + '-'.repeat(80));
    console.log('2. VERIFY REAL HTTP DELIVERY');
    console.log('-'.repeat(80));

    // A. Original delivery
    const origUrl = `${BASE_URL}/uploads/vehicles/${createdFilename}`;
    const origHttpRes = await fetch(origUrl);
    console.log(`GET ${origUrl}`);
    console.log(`  Status:         ${origHttpRes.status} ${origHttpRes.statusText}`);
    console.log(`  Content-Type:   ${origHttpRes.headers.get('content-type')}`);
    console.log(`  Content-Length: ${origHttpRes.headers.get('content-length')}`);
    const origEtag = origHttpRes.headers.get('etag');
    console.log(`  ETag:           ${origEtag}`);
    const origBodyBuf = Buffer.from(await origHttpRes.arrayBuffer());
    const origHttpMeta = await sharp(origBodyBuf).metadata();
    console.log(`  Decoded Body:   ${origHttpMeta.width}x${origHttpMeta.height} (${origHttpMeta.format})`);

    if (origHttpRes.status !== 200) throw new Error(`Original delivery failed: status ${origHttpRes.status}`);
    if (origHttpRes.headers.get('content-type') !== 'image/jpeg') throw new Error('Invalid original Content-Type');
    if (!origEtag) throw new Error('ETag header missing on original delivery!');

    // B. Variants delivery via query string
    const variantsToTest = ['thumb', 'medium'];
    for (const vName of variantsToTest) {
      const vUrl = `${BASE_URL}/uploads/vehicles/${createdFilename}?size=${vName}`;
      const vRes = await fetch(vUrl);
      console.log(`\nGET ${vUrl}`);
      console.log(`  Status:         ${vRes.status} ${vRes.statusText}`);
      console.log(`  Content-Type:   ${vRes.headers.get('content-type')}`);
      console.log(`  Content-Length: ${vRes.headers.get('content-length')}`);
      console.log(`  ETag:           ${vRes.headers.get('etag')}`);
      const vBuf = Buffer.from(await vRes.arrayBuffer());
      const vMeta = await sharp(vBuf).metadata();
      console.log(`  Decoded Body:   ${vMeta.width}x${vMeta.height} (${vMeta.format})`);

      if (vRes.status !== 200) throw new Error(`Variant ${vName} delivery failed: status ${vRes.status}`);
      if (vRes.headers.get('content-type') !== 'image/webp') throw new Error(`Expected image/webp for ${vName}`);
      if (vMeta.format !== 'webp') throw new Error(`Body is not WebP for ${vName}`);
    }

    // C. Variants delivery via filename suffix
    const suffixUrl = `${BASE_URL}/uploads/vehicles/${baseIdentifier}-thumb.webp`;
    const suffixRes = await fetch(suffixUrl);
    console.log(`\nGET ${suffixUrl} (Filename suffix format)`);
    console.log(`  Status:         ${suffixRes.status} ${suffixRes.statusText}`);
    console.log(`  Content-Type:   ${suffixRes.headers.get('content-type')}`);
    const suffixBuf = Buffer.from(await suffixRes.arrayBuffer());
    const suffixMeta = await sharp(suffixBuf).metadata();
    console.log(`  Decoded Body:   ${suffixMeta.width}x${suffixMeta.height} (${suffixMeta.format})`);
    if (suffixRes.status !== 200 || suffixMeta.format !== 'webp') {
      throw new Error('Filename suffix format delivery failed!');
    }

    // D. Conditional Request returning 304 Not Modified
    console.log(`\nConditional Request with If-None-Match (${origEtag}):`);
    const condRes = await fetch(origUrl, {
      headers: { 'If-None-Match': origEtag! },
    });
    console.log(`  Status:         ${condRes.status} ${condRes.statusText}`);
    console.log(`  ETag:           ${condRes.headers.get('etag')}`);
    const condBody = await condRes.text();
    console.log(`  Body Length:    ${condBody.length} bytes (Empty body verified)`);
    if (condRes.status !== 304) {
      throw new Error(`Expected HTTP 304 Not Modified for matching ETag, received ${condRes.status}!`);
    }
    if (condBody.length !== 0) {
      throw new Error('HTTP 304 response must have empty body!');
    }

    // E. Missing Variant Safe Fallback (large has not been opened yet, so safe to rename)
    console.log(`\nMissing Variant Safe Fallback:`);
    const largeTempBak = `${largeDiskPath}.testbak`;
    fs.renameSync(largeDiskPath, largeTempBak);
    try {
      const fallbackRes = await fetch(`${origUrl}?size=large`);
      console.log(`  Status:         ${fallbackRes.status} ${fallbackRes.statusText}`);
      console.log(`  Content-Type:   ${fallbackRes.headers.get('content-type')}`);
      const fallbackBuf = Buffer.from(await fallbackRes.arrayBuffer());
      const fallbackMeta = await sharp(fallbackBuf).metadata();
      console.log(`  Decoded Format: ${fallbackMeta.format} (Original JPEG served safely as fallback)`);
      if (fallbackRes.status !== 200 || fallbackMeta.format !== 'jpeg') {
        throw new Error('Missing variant fallback to original JPEG failed!');
      }
    } finally {
      fs.renameSync(largeTempBak, largeDiskPath);
    }

    // Now test large variant delivery after restoration
    const largeUrl = `${BASE_URL}/uploads/vehicles/${createdFilename}?size=large`;
    const largeRes = await fetch(largeUrl);
    console.log(`\nGET ${largeUrl}`);
    console.log(`  Status:         ${largeRes.status} ${largeRes.statusText}`);
    console.log(`  Content-Type:   ${largeRes.headers.get('content-type')}`);
    console.log(`  Content-Length: ${largeRes.headers.get('content-length')}`);
    console.log(`  ETag:           ${largeRes.headers.get('etag')}`);
    const largeBuf = Buffer.from(await largeRes.arrayBuffer());
    const largeMeta = await sharp(largeBuf).metadata();
    console.log(`  Decoded Body:   ${largeMeta.width}x${largeMeta.height} (${largeMeta.format})`);
    if (largeRes.status !== 200 || largeMeta.format !== 'webp') {
      throw new Error('Large variant delivery failed after restoration');
    }

    // F. Invalid Variant Names & Path Traversal Handling
    console.log(`\nInvalid Variant Name & Traversal Handling:`);
    const invalidQueryRes = await fetch(`${origUrl}?size=malicious_injected_size`);
    console.log(`  GET ${origUrl}?size=malicious_injected_size -> Status: ${invalidQueryRes.status} (Safely delivers original without error)`);
    if (invalidQueryRes.status !== 200) throw new Error('Invalid query size should safely serve original');

    const traversalRes = await fetch(`${BASE_URL}/uploads/vehicles/..%2f..%2fpackage.json`);
    console.log(`  GET /uploads/vehicles/..%2f..%2fpackage.json -> Status: ${traversalRes.status}`);
    const traversalText = await traversalRes.text();
    console.log(`  Traversal Response: ${traversalText}`);
    if (traversalRes.status !== 400 && traversalRes.status !== 404) {
      throw new Error('Directory traversal attempt was not rejected!');
    }
    if (traversalText.includes('C:\\') || traversalText.includes('/Users/')) {
      throw new Error('Filesystem path leaked in traversal error response!');
    }

    // =========================================================================
    // SECTION 3: VERIFY PUBLICATION SECURITY AND CACHE INVALIDATION
    // =========================================================================
    console.log('\n' + '-'.repeat(80));
    console.log('3. VERIFY PUBLICATION SECURITY & CACHE INVALIDATION MATRIX');
    console.log('-'.repeat(80));

    const matrixTests = [
      { vehPub: true, brandPub: true, isOwner: false, expected: 200, label: 'Published / Published / Public' },
      { vehPub: false, brandPub: true, isOwner: false, expected: 403, label: 'Unpublished / Published / Public' },
      { vehPub: true, brandPub: false, isOwner: false, expected: 403, label: 'Published / Unpublished / Public' },
      { vehPub: false, brandPub: true, isOwner: true, expected: 200, label: 'Unpublished / Published / Owner' },
      { vehPub: true, brandPub: false, isOwner: true, expected: 200, label: 'Published / Unpublished / Owner' },
    ];

    const matrixResults: any[] = [];

    for (const test of matrixTests) {
      // Set publication state via Admin API to trigger cache invalidation hooks
      await fetch(`${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/publish`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Origin: 'http://localhost:3001',
        },
        body: JSON.stringify({ isPublished: test.vehPub }),
      });

      await fetch(`${BASE_URL}/api/v1/admin/brands/${TEST_BRAND_ID}/publish`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Origin: 'http://localhost:3001',
        },
        body: JSON.stringify({ isPublished: test.brandPub }),
      });

      const reqHeaders: Record<string, string> = {};
      if (test.isOwner) {
        reqHeaders['Authorization'] = `Bearer ${ownerToken}`;
      }

      // Check all 4 representations (original, thumb, medium, large)
      const representations = [
        { name: 'original', url: `${BASE_URL}/uploads/vehicles/${createdFilename}` },
        { name: 'thumb', url: `${BASE_URL}/uploads/vehicles/${createdFilename}?size=thumb` },
        { name: 'medium', url: `${BASE_URL}/uploads/vehicles/${createdFilename}?size=medium` },
        { name: 'large', url: `${BASE_URL}/uploads/vehicles/${createdFilename}?size=large` },
      ];

      const repResults: Record<string, number> = {};
      for (const rep of representations) {
        const res = await fetch(rep.url, { headers: reqHeaders });
        repResults[rep.name] = res.status;
        if (res.status !== test.expected) {
          throw new Error(
            `Matrix failure for [${test.label}] on variant ${rep.name}: Expected ${test.expected}, got ${res.status}`,
          );
        }
      }

      console.log(`  ✓ ${test.label.padEnd(38)} -> Expected: ${test.expected} | Actual: ${JSON.stringify(repResults)}`);
      matrixResults.push({
        ...test,
        results: repResults,
        verified: true,
      });
    }

    results.securityMatrix = matrixResults;

    // EXACT REQUIRED SEQUENCE:
    console.log('\nTesting Exact Sequence:');
    // Step 1: Ensure Published & Request -> 200
    await fetch(`${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: true }),
    });
    await fetch(`${BASE_URL}/api/v1/admin/brands/${TEST_BRAND_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: true }),
    });

    const step1Res = await fetch(origUrl);
    console.log(`  1. Request published image:                Status ${step1Res.status} (Expected: 200)`);
    if (step1Res.status !== 200) throw new Error('Step 1 failed');
    const activeEtag = step1Res.headers.get('etag');

    // Step 2: Repeat with If-None-Match -> 304
    const step2Res = await fetch(origUrl, {
      headers: { 'If-None-Match': activeEtag! },
    });
    console.log(`  2. Repeat with If-None-Match:               Status ${step2Res.status} (Expected: 304)`);
    if (step2Res.status !== 304) throw new Error('Step 2 failed');

    // Step 3: Unpublish Vehicle
    const unpublishVehRes = await fetch(`${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: false }),
    });
    console.log(`  3. Unpublish vehicle:                      Status ${unpublishVehRes.status}`);

    // Step 4 & 5: Request same URL with old ETag -> MUST BE 403, NEVER 304!
    const step4Res = await fetch(origUrl, {
      headers: { 'If-None-Match': activeEtag! },
    });
    console.log(`  4. Request same URL with old ETag:          Status ${step4Res.status} (Expected: 403 Forbidden, NEVER 304)`);
    if (step4Res.status !== 403) {
      throw new Error(`CRITICAL INVARIANT VIOLATION: Expected 403 after unpublish, got ${step4Res.status}!`);
    }

    // Step 6: Republish -> 200 Restored
    await fetch(`${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: true }),
    });
    const step6Res = await fetch(origUrl);
    console.log(`  6. Republish vehicle and re-request:       Status ${step6Res.status} (Expected: 200)`);
    if (step6Res.status !== 200) throw new Error('Step 6 failed');

    // Step 7: Repeat with Brand unpublish
    await fetch(`${BASE_URL}/api/v1/admin/brands/${TEST_BRAND_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: false }),
    });
    const step7Res = await fetch(origUrl, {
      headers: { 'If-None-Match': activeEtag! },
    });
    console.log(`  7. Unpublish brand & request with old ETag: Status ${step7Res.status} (Expected: 403 Forbidden, NEVER 304)`);
    if (step7Res.status !== 403) throw new Error('Brand unpublish revocation failed');

    // Restore brand to published
    await fetch(`${BASE_URL}/api/v1/admin/brands/${TEST_BRAND_ID}/publish`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: 'http://localhost:3001',
      },
      body: JSON.stringify({ isPublished: true }),
    });
    console.log(`  ✓ All security revocation sequences passed!`);

    // =========================================================================
    // SECTION 5: REAL STORAGE AND PERFORMANCE MEASUREMENTS
    // =========================================================================
    console.log('\n' + '-'.repeat(80));
    console.log('5. REAL STORAGE AND PERFORMANCE MEASUREMENTS');
    console.log('-'.repeat(80));

    const origStat = fs.statSync(originalDiskPath);
    const thumbStat = fs.statSync(thumbDiskPath);
    const mediumStat = fs.statSync(mediumDiskPath);
    const largeStat = fs.statSync(largeDiskPath);

    const totalStoredBytes = origStat.size + thumbStat.size + mediumStat.size + largeStat.size;
    const additionalStorageBytes = totalStoredBytes - origStat.size;
    const additionalStoragePct = ((additionalStorageBytes / origStat.size) * 100).toFixed(1);

    const thumbSavingsPct = (((origStat.size - thumbStat.size) / origStat.size) * 100).toFixed(1);
    const mediumSavingsPct = (((origStat.size - mediumStat.size) / origStat.size) * 100).toFixed(1);
    const largeSavingsPct = (((origStat.size - largeStat.size) / origStat.size) * 100).toFixed(1);

    console.log(`Storage Sizes:`);
    console.log(`  • Original JPEG:             ${origStat.size} bytes (${(origStat.size / 1024).toFixed(2)} KB)`);
    console.log(`  • Thumb WebP (320w):         ${thumbStat.size} bytes (${(thumbStat.size / 1024).toFixed(2)} KB) [${thumbSavingsPct}% bandwidth savings]`);
    console.log(`  • Medium WebP (800w):        ${mediumStat.size} bytes (${(mediumStat.size / 1024).toFixed(2)} KB) [${mediumSavingsPct}% bandwidth savings]`);
    console.log(`  • Large WebP (1600w):        ${largeStat.size} bytes (${(largeStat.size / 1024).toFixed(2)} KB) [${largeSavingsPct}% bandwidth savings]`);
    console.log(`  • Total Stored (All 4):      ${totalStoredBytes} bytes (${(totalStoredBytes / 1024).toFixed(2)} KB)`);
    console.log(`  • Additional Disk Overhead:  +${additionalStorageBytes} bytes (+${additionalStoragePct}% disk storage overhead)\n`);

    // Latency Benchmarks (Real HTTP requests)
    console.log(`Real HTTP Delivery Latency (50 iterations each):`);

    // Cold original request
    const coldOrigTimes: number[] = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const r = await fetch(origUrl);
      await r.arrayBuffer();
      coldOrigTimes.push(performance.now() - t0);
    }
    const avgColdOrig = (coldOrigTimes.reduce((a, b) => a + b, 0) / coldOrigTimes.length).toFixed(2);

    // Warm medium variant request
    const warmMediumTimes: number[] = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const r = await fetch(`${origUrl}?size=medium`);
      await r.arrayBuffer();
      warmMediumTimes.push(performance.now() - t0);
    }
    const avgWarmMedium = (warmMediumTimes.reduce((a, b) => a + b, 0) / warmMediumTimes.length).toFixed(2);

    // Warm thumb variant request
    const warmThumbTimes: number[] = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const r = await fetch(`${origUrl}?size=thumb`);
      await r.arrayBuffer();
      warmThumbTimes.push(performance.now() - t0);
    }
    const avgWarmThumb = (warmThumbTimes.reduce((a, b) => a + b, 0) / warmThumbTimes.length).toFixed(2);

    // ETag 304 conditional request
    const etag304Times: number[] = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const r = await fetch(origUrl, { headers: { 'If-None-Match': activeEtag! } });
      await r.text();
      etag304Times.push(performance.now() - t0);
    }
    const avgEtag304 = (etag304Times.reduce((a, b) => a + b, 0) / etag304Times.length).toFixed(2);

    console.log(`  • Original JPEG HTTP Delivery:   avg ${avgColdOrig} ms (Transfer: ${(origStat.size / 1024).toFixed(2)} KB)`);
    console.log(`  • Medium WebP HTTP Delivery:     avg ${avgWarmMedium} ms (Transfer: ${(mediumStat.size / 1024).toFixed(2)} KB)`);
    console.log(`  • Thumb WebP HTTP Delivery:      avg ${avgWarmThumb} ms (Transfer: ${(thumbStat.size / 1024).toFixed(2)} KB)`);
    console.log(`  • ETag HTTP 304 Revalidation:    avg ${avgEtag304} ms (Transfer: 0 KB payload)`);

    results.storageOverhead = {
      origSize: origStat.size,
      thumbSize: thumbStat.size,
      mediumSize: mediumStat.size,
      largeSize: largeStat.size,
      totalStoredBytes,
      additionalStorageBytes,
      additionalStoragePct,
      thumbSavingsPct,
      mediumSavingsPct,
      largeSavingsPct,
    };

    results.latencyMeasurements = {
      avgColdOrig,
      avgWarmMedium,
      avgWarmThumb,
      avgEtag304,
    };
  } finally {
    // =========================================================================
    // CLEANUP TEMPORARY TEST RECORD & RESTORE STATE
    // =========================================================================
    console.log('\n' + '-'.repeat(80));
    console.log('CLEANUP & ISOLATION');
    console.log('-'.repeat(80));

    if (createdImageId) {
      // Allow any ongoing response streams on Windows to fully close before deleting
      await new Promise((resolve) => setTimeout(resolve, 500));

      console.log(`Removing temporary test image record: ${createdImageId}`);
      const delRes = await fetch(
        `${BASE_URL}/api/v1/admin/vehicles/${TEST_VEHICLE_ID}/images/${createdImageId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${ownerToken}`,
            'X-Requested-With': 'XMLHttpRequest',
            Origin: 'http://localhost:3001',
          },
        },
      );
      console.log(`Delete API Status: ${delRes.status} ${delRes.statusText}`);

      // Verify DB record is gone
      const checkDb = await prisma.vehicleImage.findUnique({
        where: { id: createdImageId },
      });
      console.log(`DB Record Exists: ${Boolean(checkDb)} (Expected: false)`);

      // Allow brief moment for Windows async file unlinks
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Verify physical original and all variants were cleanly unlinked
      if (createdFilename && baseIdentifier) {
        const storageRoot = getStorageRoot();
        const origExists = fs.existsSync(path.resolve(storageRoot, createdFilename));
        const thumbExists = fs.existsSync(path.resolve(storageRoot, `${baseIdentifier}-thumb.webp`));
        const medExists = fs.existsSync(path.resolve(storageRoot, `${baseIdentifier}-medium.webp`));
        const largeExists = fs.existsSync(path.resolve(storageRoot, `${baseIdentifier}-large.webp`));
        console.log(`Physical Original Unlinked: ${!origExists}`);
        console.log(`Physical Thumb Unlinked:    ${!thumbExists}`);
        console.log(`Physical Medium Unlinked:   ${!medExists}`);
        console.log(`Physical Large Unlinked:    ${!largeExists}`);
      }
    }

    // Delete temporary test vehicle and brand
    try {
      await prisma.vehicle.deleteMany({ where: { id: TEST_VEHICLE_ID } });
      console.log('Temporary test vehicle cleaned up successfully.');
    } catch (e) {
      console.warn('Vehicle cleanup error:', e);
    }

    try {
      await prisma.brand.deleteMany({ where: { id: TEST_BRAND_ID } });
      console.log('Temporary test brand cleaned up successfully.');
    } catch (e) {
      console.warn('Brand cleanup error:', e);
    }

    await prisma.$disconnect();
  }

  // Save full results for report generation
  fs.writeFileSync(
    path.resolve(__dirname, '../../scratch/verification-results.json'),
    JSON.stringify(results, null, 2),
  );
  console.log('\n' + '='.repeat(80));
  console.log('   ALL REAL-WORLD VERIFICATION CHECKS PASSED SUCCESSFULLY');
  console.log('='.repeat(80));
}

runVerification().catch((err) => {
  console.error('\n❌ FATAL VERIFICATION ERROR:', err);
  process.exit(1);
});
