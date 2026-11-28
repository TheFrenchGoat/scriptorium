// tests/e2e/icones-panneau.spec.ts
//
// Lot G2b : les icones du panneau lateral (fleches des sections, crayon,
// corbeille) et la croix des onglets sont des dessins SVG (composant Icon),
// sans caractere visible dans le bouton.

import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJET = 'Icones panneau';

// Pour chaque element trouve : exactement une icone SVG et aucun texte.
async function iconesSeules(page: Page, selecteur: string): Promise<number> {
  const resultats = await page.locator(selecteur).evaluateAll((elements) =>
    elements.map((el) => ({
      svg: el.querySelectorAll('svg.ui-icon').length,
      texte: (el.textContent || '').trim()
    }))
  );
  for (const r of resultats) {
    expect(r.svg, selecteur).toBe(1);
    expect(r.texte, selecteur).toBe('');
  }
  return resultats.length;
}

test('panneau lateral et onglets : icones SVG', async () => {
  const config = novelConfig(PROJET, 'Chapitre 1', ['Bonjour.']);
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, PROJET);

    const chevrons = page.locator('.sidebar-section-chevron');
    await expect.poll(() => chevrons.count()).toBeGreaterThanOrEqual(1);
    expect(await iconesSeules(page, '.sidebar-section-chevron')).toBeGreaterThanOrEqual(1);

    expect(await iconesSeules(page, '.item-actions .rename-btn')).toBeGreaterThanOrEqual(1);
    expect(await iconesSeules(page, '.item-actions .delete-btn')).toBeGreaterThanOrEqual(1);

    await expect.poll(() => page.locator('.close-tab').count()).toBeGreaterThanOrEqual(1);
    expect(await iconesSeules(page, '.close-tab')).toBeGreaterThanOrEqual(1);

    // Replier puis deplier la premiere section : la fleche change de dessin.
    const premiere = chevrons.first();
    const avant = await premiere.innerHTML();
    const entete = page.locator('button:has(> .sidebar-section-chevron)').first();
    await entete.click();
    await expect.poll(() => premiere.innerHTML()).not.toBe(avant);
    expect(await iconesSeules(page, '.sidebar-section-chevron')).toBeGreaterThanOrEqual(1);
    await entete.click();
    await expect.poll(() => premiere.innerHTML()).toBe(avant);
  } finally {
    await app.close();
  }
});
