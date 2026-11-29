// tests/e2e/icones-menus.spec.ts
// Lot G2d : fleches des menus deroulants dessinees en SVG (composant Icon).
// Verifie la fleche du menu Couleur du texte et, s il y en a a l ecran,
// celles des listes deroulantes (Select).

import { test, expect } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Icones menus';

test('fleches des menus deroulants en SVG', async () => {
  const config = novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']);
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, PROJECT);

    const arrow = page.locator('.toolbar .text-color-arrow').first();
    await expect(arrow).toBeVisible({ timeout: 15000 });
    await expect(arrow.locator('svg.ui-icon')).toHaveCount(1);
    expect((await arrow.innerText()).trim()).toBe('');

    const chevrons = page.locator('.ui-select-chevron');
    const total = await chevrons.count();
    for (let i = 0; i < total; i += 1) {
      await expect(chevrons.nth(i).locator('svg.ui-icon')).toHaveCount(1);
    }
  } finally {
    await app.close();
  }
});
