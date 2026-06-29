import { test, expect } from '@playwright/test';

test('redirects to login when not authenticated', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/(login|signup)/);
});

test('signup flow navigates to dashboard', async ({ page }) => {
  await page.goto('/signup');
  await page.fill('input[placeholder="Organization name"]', 'Test Org');
  await page.fill('input[placeholder="Email"]', `e2e-${Date.now()}@funcforge.dev`);
  await page.fill('input[placeholder="Password (min 8 chars)"]', 'password123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/dashboard/);
});