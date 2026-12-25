// tests/e2e/panneau-unique.spec.ts
// Un seul panneau a droite : Notes ou Dictionnaire, jamais les deux.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet panneau unique';

test('Notes et Dictionnaire : un seul panneau ouvert a la fois', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    const notes = page.locator('.notes-panel');
    const dico = page.locator('.dico-panel');

    await page.locator('.toolbar-notes-btn').click();
    await expect(notes).toBeVisible();

    await page.locator('.toolbar-dico-btn').click();
    await expect(dico).toBeVisible();
    await expect(notes).toHaveCount(0);

    await page.locator('.toolbar-notes-btn').click();
    await expect(notes).toBeVisible();
    await expect(dico).toHaveCount(0);
  } finally {
    await launched.close();
  }
});
