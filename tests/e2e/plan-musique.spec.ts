// tests/e2e/plan-musique.spec.ts
// Lecteur de musique masquable.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet plan musique';

test('lecteur de musique masquable', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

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
