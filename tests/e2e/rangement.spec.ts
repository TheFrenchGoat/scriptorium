// tests/e2e/rangement.spec.ts
// Rangement 1.11 : outils a droite, Statistiques en haut, un seul onglet
// pour les sessions et le minuteur.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet rangement';

test('rangement : outils a droite, statistiques visibles, onglet unique', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    await expect(page.locator('.toolbar-session-slot button')).toHaveCount(1);
    const ecart = await page.evaluate(() => {
      const barre = document.querySelector('.toolbar')?.getBoundingClientRect();
      const focus = document.querySelector('.toolbar-focus-btn')?.getBoundingClientRect();
      return barre && focus ? barre.right - focus.right : -1;
    });
    expect(ecart).toBeGreaterThanOrEqual(0);
    expect(ecart).toBeLessThanOrEqual(30);

    await page.locator('#btnStats').click();
    await expect(page.getByText('Statistiques et journal d\'écriture')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.locator('#btnSettingsToggle').click();
    await expect(page.locator('[data-tab="timer"]')).toHaveCount(0);
    await page.locator('[data-tab="sessions"]').click();
    await expect(page.locator('.settings-panel')).toContainText('Sonnerie');
    await expect(page.locator('.settings-panel')).toContainText('Échelle de concentration');
  } finally {
    await launched.close();
  }
});
