import { expect, test } from '@playwright/test';

/** ADR-059 — statik oyun gerçek CSP altında açılmalı; model ve oda görüntüleri yüklenmeli. */
test('/cilgin açılır, CSP hiçbir dosyayı engellemez, odalar arasında gezilir', async ({ page }) => {
  test.setTimeout(90_000);
  const hatalar: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') hatalar.push(m.text());
  });
  page.on('response', (r) => {
    if (r.url().includes('/cilgin') && r.status() >= 400) hatalar.push(`${r.status()} ${r.url()}`);
  });

  const yanit = await page.goto('/cilgin');
  expect(yanit?.status()).toBe(200);
  expect(yanit?.headers()['permissions-policy']).toContain('microphone=()');

  await expect(page.locator('#yukleniyor')).toHaveCount(0, { timeout: 45_000 });
  await page.getByRole('button', { name: /^Mutfak/ }).click();
  await expect(page.getByRole('button', { name: 'Elma' })).toBeVisible({ timeout: 20_000 });
  expect(hatalar).toEqual([]);
});
