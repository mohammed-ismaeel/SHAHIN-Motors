import { test, expect } from '@playwright/test';

test.describe('Customer Website Smoke Tests', () => {
  test('should load English locale by default with LTR layout', async ({ page }) => {
    await page.goto('/en');
    await expect(page).toHaveTitle(/ZTR Motors/i);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(html).toHaveAttribute('lang', 'en');
  });

  test('should load Arabic locale with RTL layout', async ({ page }) => {
    await page.goto('/ar');
    await expect(page).toHaveTitle(/ZTR Motors/i);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(html).toHaveAttribute('lang', 'ar');
  });

  test('should allow toggling between English and Arabic', async ({ page }) => {
    await page.goto('/en');
    const switchButton = page.getByRole('button', { name: /switch language/i });
    await expect(switchButton).toBeVisible();
    await switchButton.click();
    await page.waitForURL('**/ar');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('dir', 'rtl');
  });
});
