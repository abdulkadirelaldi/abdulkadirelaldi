import { expect, test } from '@playwright/test';

/** ADR-059 — statik oyun gerçek CSP altında açılmalı; mikrofon izni yalnızca burada. */
test('/cilgin açılır, betikleri CSP engellemez, dokunmaya tepki verir', async ({ page }) => {
  const hatalar: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') hatalar.push(m.text());
  });

  const yanit = await page.goto('/cilgin');
  expect(yanit?.status()).toBe(200);
  expect(yanit?.headers()['permissions-policy']).toContain('microphone=(self)');

  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole('button', { name: 'Sinek' }).click();
  await expect(page.locator('#bubble')).toContainText('Sinek');
  expect(hatalar.filter((h) => h.includes('Content Security Policy'))).toEqual([]);
});
