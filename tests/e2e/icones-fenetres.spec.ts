// tests/e2e/icones-fenetres.spec.ts
// Lot G2c : les boutons a icone (carte de projet, retour, lecteur de musique)
// affichent un dessin SVG (composant Icon) et plus aucun symbole texte.

import { test, expect, type Locator } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet icones fenetres';

async function expectIconOnly(button: Locator, label: string): Promise<void> {
  await expect(button, label).toHaveCount(1, { timeout: 20000 });
  await expect(button.locator('svg.ui-icon'), label + ' : une icone SVG').toHaveCount(1);
  const text = ((await button.textContent()) || '').trim();
  expect(text, label + ' : aucun symbole texte').toBe('');
}

test('icones SVG : carte de projet, retour et lecteur de musique', async () => {
  const app = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = app.page;

    await expectIconOnly(page.locator('.btn-options').first(), 'bouton options de la carte');

    await openProject(page, PROJECT);
    await expectIconOnly(page.locator('#btnBack'), 'bouton retour');

    const musicButtons = ['#btnLoadMusic', '#btnPrevTrack', '#btnPlayPause', '#btnNextTrack'];
    for (const selector of musicButtons) {
      const button = page.locator(selector);
      if ((await button.count()) === 0) continue;
      await expectIconOnly(button, 'lecteur ' + selector);
    }
  } finally {
    await app.close();
  }
});
