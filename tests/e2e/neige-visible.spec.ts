// tests/e2e/neige-visible.spec.ts
// Lot H1a : neige du theme Noel plus visible sur la page creme
// (70 flocons, degrade bleu-gris et fin contour).

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig } from './projet';

const PROJECT = 'Projet neige visible';

test('Theme Noel : neige bien visible sur fond clair', async () => {
  const config = novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']);
  config['theme'] = 'christmas';
  const launched = await launchApp(config);
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await expect(page.locator('body')).toHaveClass(/christmas/);

    await page.evaluate(() => window.localStorage.setItem('scriptorium.christmasSnow', '1'));
    await page.reload();
    await expect(card).toBeVisible({ timeout: 30000 });

    const flakes = page.locator('.christmas-snow .christmas-flake');
    await expect(flakes).toHaveCount(70);
    const look = await flakes.first().evaluate((el) => {
      const style = window.getComputedStyle(el);
      return { image: style.backgroundImage, shadow: style.boxShadow, width: parseFloat(style.width) };
    });
    expect(look.image.includes('radial-gradient')).toBe(true);
    expect(look.shadow).not.toBe('none');
    expect(look.width).toBeGreaterThanOrEqual(5);
  } finally {
    await launched.close();
  }
});
