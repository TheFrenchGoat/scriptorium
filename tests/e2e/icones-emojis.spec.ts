// tests/e2e/icones-emojis.spec.ts
// Lot G2e2b : le badge de type de la carte de projet montre une icone SVG
// au lieu d'un emoji.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig } from './projet';

const PROJECT = 'Essai icones';

test('Carte de projet : badge de type avec une icone SVG et sans emoji', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    const badge = page.locator('#projectsList .project-type-badge');
    await expect(badge).toHaveCount(1);
    await expect(badge.locator('svg.ui-icon')).toHaveCount(1);
    const text = (await badge.textContent()) || '';
    let surrogates = 0;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdfff) surrogates++;
    }
    expect(surrogates).toBe(0);
    expect(text.trim().length).toBeGreaterThan(0);
  } finally {
    await launched.close();
  }
});
