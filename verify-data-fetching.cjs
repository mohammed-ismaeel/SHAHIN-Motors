const { chromium } = require('./frontend/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/Future-Store/.gemini/antigravity/brain/26e6aea9-e31c-4111-baff-2cfa026c28ee/screenshots';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function runAudit() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  const results = {
    admin: {},
    public: {},
    cls: {},
    cancellation: {}
  };

  const requests = [];
  page.on('request', req => {
    requests.push({
      url: req.url(),
      method: req.method(),
      resourceType: req.resourceType(),
      time: Date.now()
    });
  });

  console.log('--- 1. Testing Admin Login & Overview ---');
  await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle' });
  
  // Fill login
  await page.fill('input[type="email"], input[name="email"]', 'owner@ztrmotors.com');
  await page.fill('input[type="password"], input[name="password"]', 'OwnerSecure2026!');
  
  const initialReqCount = requests.length;
  await page.click('button[type="submit"]');
  await page.waitForURL('http://localhost:3001/', { timeout: 10000 });
  await page.waitForSelector('text=SHAHIN Motors', { timeout: 5000 });
  
  results.admin.loginSuccess = true;
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'admin-overview-loaded.png') });

  console.log('--- 2. Testing Sidebar Hover Prefetching ---');
  const vehiclesLink = page.locator('a[href="/vehicles"]');
  const prefetchReqStart = requests.length;
  await vehiclesLink.hover();
  await page.waitForTimeout(400); // Give prefetch window
  
  const prefetchReqs = requests.slice(prefetchReqStart);
  const chunkPrefetched = prefetchReqs.some(r => r.url.includes('VehiclesPage') || r.url.includes('chunk') || r.resourceType === 'script');
  const apiPrefetched = prefetchReqs.some(r => r.url.includes('/api/v1/admin/vehicles'));
  
  results.admin.hoverPrefetch = {
    chunkPrefetched,
    apiPrefetched,
    prefetchReqCount: prefetchReqs.length
  };
  console.log('Hover prefetch results:', results.admin.hoverPrefetch);

  console.log('--- 3. Testing Navigation to Vehicles (Cache Hit) ---');
  const navClickReqStart = requests.length;
  await vehiclesLink.click();
  await page.waitForURL('http://localhost:3001/vehicles');
  await page.waitForSelector('table, [data-testid="vehicles-table"]', { timeout: 5000 });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'admin-vehicles-instant-nav.png') });

  const navReqs = requests.slice(navClickReqStart);
  console.log(`Requests during instant navigation: ${navReqs.length}`);
  results.admin.vehiclesNavReqCount = navReqs.length;

  console.log('--- 4. Testing Admin Search Debounce & AbortController ---');
  const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="بحث"]');
  if (await searchInput.count() > 0) {
    const searchReqStart = requests.length;
    await searchInput.type('Merc', { delay: 50 }); // Fast typing
    await page.waitForTimeout(500); // Wait for debounce
    const searchReqs = requests.slice(searchReqStart).filter(r => r.url.includes('search='));
    results.admin.searchRequestsTriggered = searchReqs.length;
    console.log(`Search queries fired during typing: ${searchReqs.length}`);
  }

  console.log('--- 5. Testing Instant Back-Navigation to Overview ---');
  const overviewLink = page.locator('a[href="/"]');
  const backReqStart = requests.length;
  await overviewLink.click();
  await page.waitForURL('http://localhost:3001/');
  await page.waitForTimeout(300);
  const backReqs = requests.slice(backReqStart).filter(r => r.url.includes('/api/v1/admin/dashboard/overview'));
  results.admin.overviewCacheHitOnBack = (backReqs.length === 0);
  console.log(`Overview API calls on back navigation (expected 0 due to 60s staleTime): ${backReqs.length}`);

  console.log('--- 6. Testing Logout & Cache Purge ---');
  const logoutBtn = page.locator('button:has-text("Logout"), button:has-text("تسجيل الخروج"), button[title*="Logout"]');
  if (await logoutBtn.count() > 0) {
    await logoutBtn.first().click();
    await page.waitForURL('http://localhost:3001/login', { timeout: 5000 });
    results.admin.logoutSuccess = true;
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'admin-logout-cleared.png') });
  }

  console.log('--- 7. Testing Public Website Navigation & CLS ---');
  // Track Cumulative Layout Shift
  await page.goto('http://localhost:3000/en', { waitUntil: 'networkidle' });
  let cls = await page.evaluate(() => {
    return new Promise(resolve => {
      let clsValue = 0;
      const observer = new PerformanceObserver(entryList => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => {
        observer.disconnect();
        resolve(clsValue);
      }, 500);
    });
  });
  results.cls.homepage = cls;
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'public-homepage.png') });

  // Navigate to Inventory
  await page.goto('http://localhost:3000/en/inventory', { waitUntil: 'networkidle' });
  cls = await page.evaluate(() => {
    return new Promise(resolve => {
      let clsValue = 0;
      const observer = new PerformanceObserver(entryList => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => {
        observer.disconnect();
        resolve(clsValue);
      }, 500);
    });
  });
  results.cls.inventory = cls;
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'public-inventory.png') });

  // Test Catalog Search Debounce & Abort in Public Catalog
  const publicSearch = page.locator('input[placeholder*="Search"]');
  if (await publicSearch.count() > 0) {
    const pubReqStart = requests.length;
    await publicSearch.fill('Pors');
    await page.waitForTimeout(600);
    const pubSearchReqs = requests.slice(pubReqStart).filter(r => r.url.includes('/vehicles?'));
    results.public.searchQueriesFired = pubSearchReqs.length;
  }

  // Navigate to first vehicle detail
  const vehicleCardLink = page.locator('a[href*="/inventory/"]').first();
  if (await vehicleCardLink.count() > 0) {
    const detailReqStart = requests.length;
    await vehicleCardLink.click();
    await page.waitForSelector('h1', { timeout: 8000 });
    
    cls = await page.evaluate(() => {
      return new Promise(resolve => {
        let clsValue = 0;
        const observer = new PerformanceObserver(entryList => {
          for (const entry of entryList.getEntries()) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
        });
        observer.observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => {
          observer.disconnect();
          resolve(clsValue);
        }, 500);
      });
    });
    results.cls.vehicleDetail = cls;
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'public-vehicle-detail.png') });
  }

  await browser.close();

  fs.writeFileSync(
    path.join(ARTIFACT_DIR, 'data-fetching-audit-results.json'),
    JSON.stringify(results, null, 2)
  );
  console.log('=== AUDIT COMPLETE ===');
  console.log(JSON.stringify(results, null, 2));
}

runAudit().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
