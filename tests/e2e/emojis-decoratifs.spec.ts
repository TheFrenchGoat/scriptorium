// tests/e2e/emojis-decoratifs.spec.ts
// Lot G2e2a : plus d'emoji decoratif sur l'ecran d'accueil
// (titre Scriptorium et bouton Parametres).

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig } from './projet';

const PROJECT = 'Essai emojis';
const PARAMETRES = 'Param' + String.fromCharCode(232) + 'tres';

test('Accueil : titre et bouton Parametres sans emoji', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.menu-header-title h1')).toHaveText('Scriptorium');
    const settings = page.locator('.menu-header button').filter({ hasText: PARAMETRES });
    await expect(settings).toHaveCount(1);
    await expect(settings).toHaveText(PARAMETRES);
  } finally {
    await launched.close();
  }
});
