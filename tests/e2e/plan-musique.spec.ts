// tests/e2e/plan-musique.spec.ts
// Plan du livre accessible depuis l'Atelier ; lecteur de musique masquable.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet plan musique';

test('plan du livre depuis l atelier et lecteur de musique masquable', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    await page.locator('#btnWbWorkspace').click();
    await page.locator('.wb-ws-plan').click();
    await expect(page.locator('.book-plan')).toBeVisible();
    await expect(page.locator('.wb-ws')).toHaveCount(0);
    await page.locator('.book-plan-close').click();

    await expect(page.locator('#btnLoadMusic')).toBeVisible();
    await page.locator('#btnSettingsToggle').click();
    await page.locator('[data-tab="appearance"]').click();
    const box = page.getByLabel('Afficher le lecteur de musique (barre du bas)');
    await box.uncheck();
    await expect(page.locator('#btnLoadMusic')).toHaveCount(0);
    await box.check();
    await expect(page.locator('#btnLoadMusic')).toHaveCount(1);
  } finally {
    await launched.close();
  }
});
