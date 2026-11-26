const { chromium } = require('./frontend/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const screenshotsDir = 'C:\\Users\\Future-Store\\.gemini\\antigravity\\brain\\26e6aea9-e31c-4111-baff-2cfa026c28ee\\screenshots';
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

async function runMeasurements() {
  console.log('=== STARTING REAL-BROWSER IMAGE NETWORK & CLS MEASUREMENT ===');
  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const results = {
    timestamp: new Date().toISOString(),
    admin: {},
    public: {},
  };

  // 1. ADMIN PERFORMANCE
  console.log('\n--- 1. Measuring Admin Vehicles Page (Port 3001) ---');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const imageRequests = [];
    page.on('response', response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/uploads/') || url.includes('unsplash.com') || url.endsWith('.png') || url.endsWith('.jpg') || url.endsWith('.webp')) {
        imageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
          fromCache: response.fromServiceWorker() || response.status() === 304,
        });
      }
    });

    // Seed mock token to bypass login
    await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      localStorage.setItem('auth_token', 'mock_audit_token');
      localStorage.setItem('user', JSON.stringify({ id: 'owner-1', email: 'owner@shahinmotors.com', role: 'OWNER' }));
    });

    // Measure CLS
    await page.evaluate(() => {
      window.__cls = 0;
      const po = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__cls += entry.value;
          }
        }
      });
      po.observe({ type: 'layout-shift', buffered: true });
    });

    await page.goto('http://localhost:3001/vehicles', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const adminCls = await page.evaluate(() => window.__cls || 0);
    await page.screenshot({ path: path.join(screenshotsDir, 'admin-vehicles-optimized.png'), fullPage: false });

    console.log(`Admin Vehicles loaded. Captured ${imageRequests.length} image requests. CLS: ${adminCls.toFixed(4)}`);
    for (const req of imageRequests.slice(0, 5)) {
      console.log(`  -> ${req.url.substring(0, 80)}... [${req.status}] [${req.contentType}] [${req.contentLength} B]`);
    }

    results.admin.vehicles = {
      cls: adminCls,
      totalImageRequests: imageRequests.length,
      imageRequests,
    };

    // Open Vehicle Details Modal
    console.log('Testing Admin Vehicle Details Modal preview image...');
    const modalImageRequests = [];
    const modalResponseListener = response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/uploads/') || url.includes('unsplash.com')) {
        modalImageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
        });
      }
    };
    page.on('response', modalResponseListener);

    const viewButton = page.locator('button:has-text("View"), button:has-text("عرض"), table tbody tr').first();
    if (await viewButton.isVisible()) {
      await viewButton.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotsDir, 'admin-vehicle-details-modal-optimized.png') });
    }
    page.off('response', modalResponseListener);

    results.admin.detailsModal = {
      imageRequests: modalImageRequests,
    };

    await context.close();
  }

  // 2. PUBLIC HOMEPAGE DESKTOP (1440px)
  console.log('\n--- 2. Measuring Public Homepage Desktop (1440px) ---');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const imageRequests = [];
    page.on('response', response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/_next/image') || url.includes('unsplash.com') || url.includes('/uploads/')) {
        imageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
        });
      }
    });

    await page.goto('http://localhost:3000/en', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const cls = await page.evaluate(() => {
      let clsVal = 0;
      const entries = performance.getEntriesByType('layout-shift');
      for (const entry of entries) {
        if (!entry.hadRecentInput) clsVal += entry.value;
      }
      return clsVal;
    });

    await page.screenshot({ path: path.join(screenshotsDir, 'public-homepage-desktop-optimized.png') });
    console.log(`Public Homepage Desktop loaded. Total image requests: ${imageRequests.length}, CLS: ${cls.toFixed(4)}`);

    let totalImageBytes = 0;
    for (const r of imageRequests) {
      totalImageBytes += r.contentLength;
      console.log(`  -> ${r.url.substring(0, 90)}... [${r.status}] [${r.contentType}] [${(r.contentLength / 1024).toFixed(1)} KB]`);
    }

    results.public.homepageDesktop = {
      viewport: '1440x900',
      cls,
      totalImageRequests: imageRequests.length,
      totalImageBytes,
      totalImageKb: (totalImageBytes / 1024).toFixed(1),
      imageRequests,
    };

    await context.close();
  }

  // 3. PUBLIC HOMEPAGE MOBILE (375px)
  console.log('\n--- 3. Measuring Public Homepage Mobile (375px) ---');
  {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true });
    const page = await context.newPage();

    const imageRequests = [];
    page.on('response', response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/_next/image') || url.includes('unsplash.com') || url.includes('/uploads/')) {
        imageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
        });
      }
    });

    await page.goto('http://localhost:3000/en', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const cls = await page.evaluate(() => {
      let clsVal = 0;
      const entries = performance.getEntriesByType('layout-shift');
      for (const entry of entries) {
        if (!entry.hadRecentInput) clsVal += entry.value;
      }
      return clsVal;
    });

    await page.screenshot({ path: path.join(screenshotsDir, 'public-homepage-mobile-optimized.png') });
    console.log(`Public Homepage Mobile loaded. Total image requests: ${imageRequests.length}, CLS: ${cls.toFixed(4)}`);

    let totalImageBytes = 0;
    for (const r of imageRequests) {
      totalImageBytes += r.contentLength;
      console.log(`  -> ${r.url.substring(0, 90)}... [${r.status}] [${r.contentType}] [${(r.contentLength / 1024).toFixed(1)} KB]`);
    }

    results.public.homepageMobile = {
      viewport: '375x812',
      cls,
      totalImageRequests: imageRequests.length,
      totalImageBytes,
      totalImageKb: (totalImageBytes / 1024).toFixed(1),
      imageRequests,
    };

    await context.close();
  }

  // 4. PUBLIC INVENTORY (1440px)
  console.log('\n--- 4. Measuring Public Inventory Page ---');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const imageRequests = [];
    page.on('response', response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/_next/image') || url.includes('unsplash.com') || url.includes('/uploads/')) {
        imageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
        });
      }
    });

    await page.goto('http://localhost:3000/en/inventory', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const cls = await page.evaluate(() => {
      let clsVal = 0;
      const entries = performance.getEntriesByType('layout-shift');
      for (const entry of entries) {
        if (!entry.hadRecentInput) clsVal += entry.value;
      }
      return clsVal;
    });

    await page.screenshot({ path: path.join(screenshotsDir, 'public-inventory-optimized.png') });
    console.log(`Public Inventory loaded. Total image requests: ${imageRequests.length}, CLS: ${cls.toFixed(4)}`);

    let totalImageBytes = 0;
    for (const r of imageRequests) {
      totalImageBytes += r.contentLength;
    }

    results.public.inventory = {
      cls,
      totalImageRequests: imageRequests.length,
      totalImageBytes,
      totalImageKb: (totalImageBytes / 1024).toFixed(1),
      imageRequests,
    };

    await context.close();
  }

  // 5. PUBLIC VEHICLE DETAILS PAGE (1440px)
  console.log('\n--- 5. Measuring Public Vehicle Details Page ---');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const imageRequests = [];
    page.on('response', response => {
      const url = response.url();
      const ct = response.headers()['content-type'] || '';
      if (ct.includes('image') || url.includes('/_next/image') || url.includes('unsplash.com') || url.includes('/uploads/')) {
        imageRequests.push({
          url,
          status: response.status(),
          contentType: ct,
          contentLength: parseInt(response.headers()['content-length'] || '0', 10),
        });
      }
    });

    // Get first vehicle id from inventory
    await page.goto('http://localhost:3000/en/inventory', { waitUntil: 'networkidle' });
    const firstVehicleCard = page.locator('[data-testid="vehicle-card"] a').first();
    const href = await firstVehicleCard.getAttribute('href');

    if (href) {
      imageRequests.length = 0; // reset for detail page
      await page.goto(`http://localhost:3000${href}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2000);

      const cls = await page.evaluate(() => {
        let clsVal = 0;
        const entries = performance.getEntriesByType('layout-shift');
        for (const entry of entries) {
          if (!entry.hadRecentInput) clsVal += entry.value;
        }
        return clsVal;
      });

      await page.screenshot({ path: path.join(screenshotsDir, 'public-vehicle-detail-optimized.png') });
      console.log(`Public Vehicle Details loaded (${href}). Image requests: ${imageRequests.length}, CLS: ${cls.toFixed(4)}`);

      let totalImageBytes = 0;
      for (const r of imageRequests) {
        totalImageBytes += r.contentLength;
        console.log(`  -> ${r.url.substring(0, 90)}... [${r.status}] [${r.contentType}] [${(r.contentLength / 1024).toFixed(1)} KB]`);
      }

      results.public.vehicleDetail = {
        path: href,
        cls,
        totalImageRequests: imageRequests.length,
        totalImageBytes,
        totalImageKb: (totalImageBytes / 1024).toFixed(1),
        imageRequests,
      };
    }

    await context.close();
  }

  await browser.close();

  fs.writeFileSync(
    path.join(screenshotsDir, 'image-network-results.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\n=== REAL BROWSER MEASUREMENTS COMPLETED SUCCESSFULLY ===');
}

runMeasurements().catch(err => {
  console.error('Measurement error:', err);
  process.exit(1);
});
