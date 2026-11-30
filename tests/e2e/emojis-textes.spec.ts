// tests/e2e/emojis-textes.spec.ts
// Lot G2e3 : plus d'emoji au debut des textes de l'interface
// (bouton Importer de l'accueil).

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig } from './projet';

const PROJECT = 'Essai textes';

test('Accueil : bouton Importer sans emoji', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    const importButton = page.locator('button').filter({ hasText: 'Importer' });
    await expect(importButton).toHaveCount(1);
    expect(((await importButton.textContent()) || '').trim()).toBe('Importer');
  } finally {
    await launched.close();
  }
});
