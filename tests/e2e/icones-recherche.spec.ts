// tests/e2e/icones-recherche.spec.ts
// Lot G2e1 : les boutons Recherche globale et Remplacer de la barre d outils
// n affichent plus qu une icone SVG (loupe, remplacement) de 17 px, comme les
// boutons d alignement. L info-bulle et le nom accessible restent.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Icones recherche';
const SEARCH_TITLE = 'Rechercher dans tout le projet';
const REPLACE_TITLE = 'Rechercher / Remplacer dans le chapitre actuel';

test('barre d outils : recherche globale et remplacer en icones', async () => {
  const config = await novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']);
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, PROJECT);

    const search = page.locator('.toolbar .toolbar-global-search-btn');
    const replace = page.locator('.toolbar .toolbar-replace-btn');
    await expect(search).toHaveCount(1);
    await expect(replace).toHaveCount(1);

    await expect(search).toHaveAttribute('title', SEARCH_TITLE);
    await expect(search).toHaveAttribute('aria-label', SEARCH_TITLE);
    await expect(replace).toHaveAttribute('title', REPLACE_TITLE);
    await expect(replace).toHaveAttribute('aria-label', REPLACE_TITLE);

    for (const button of [search, replace]) {
      await expect(button).toHaveText('');
      const icon = button.locator('svg.ui-icon');
      await expect(icon).toHaveCount(1);
      await expect(icon).toHaveAttribute('width', '17');
      await expect(icon).toHaveAttribute('height', '17');
    }

    await replace.click();
    await expect(page.locator('#replace-find-input')).toBeVisible();
  } finally {
    await app.close();
  }
});
