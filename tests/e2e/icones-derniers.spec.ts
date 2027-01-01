// tests/e2e/icones-derniers.spec.ts
// Lot G2e4 : derniers symboles en icones SVG (taille du texte, zoom des
// relations, bouton Parametres de l accueil) et ordre de la barre d outils :
// Rechercher, Remplacer, separateur, Notes, Session, Concentration.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet icones derniers';

// Chaque element trouve : une seule icone SVG et aucun texte.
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

test('Derniers symboles en icones et ordre de la barre d outils', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await expect(page.locator('#btnHomeSettings svg.ui-icon')).toHaveCount(1);

    await openProject(page, PROJECT);

    // Taille du texte : boutons moins et plus en icones.
    expect(await iconesSeules(page, '.toolbar-font-size-control button')).toBe(2);

    // Le bouton Session est place dans la barre par Timer.
    const slot = page.locator('.toolbar-session-slot');
    await expect.poll(() => slot.locator('button').count(), { timeout: 10000 }).toBeGreaterThan(0);

    // Ordre : Remplacer, separateur, Notes, Session, Concentration.
    const ordre = await page.evaluate(() => {
      const notes = document.querySelector('.toolbar-notes-btn');
      const parent = notes ? notes.parentElement : null;
      if (!parent) return '';
      const noms: string[] = [];
      for (const el of Array.from(parent.children)) {
               const c = el.classList;
 if (el.hasAttribute('hidden')) continue;
        if (c.contains('toolbar-replace-btn')) {
          noms.push('replace');
        } else if (c.contains('toolbar-separator')) {
          noms.push('sep');
        } else if (c.contains('toolbar-notes-btn')) {
          noms.push('notes');
        } else if (c.contains('toolbar-session-slot')) {
          noms.push('session');
        } else if (c.contains('toolbar-focus-btn')) {
          noms.push('focus');
        } else if (c.contains('toolbar-spacer')) {
   noms.push('espace');
        } else if (el.id === 'btnRepetitions') {
   noms.push('repetitions');
 } else if (el.id === 'btnDrafts') {
          noms.push('brouillons');
        } else {
          noms.push('autre');
        }
      }
      const debut = noms.indexOf('replace');
      return debut < 0 ? '' : noms.slice(debut).join(',');
    });
    expect(ordre).toBe('replace,espace,autre,repetitions,brouillons,notes,session,focus');

    // Session et Concentration restent colles a Notes (plus de marge automatique).
    const mesures = await page.evaluate(() => {
      const lire = (sel: string): { left: number; right: number; top: number; marge: number } => {
        const el = document.querySelector(sel);
        if (!el) return { left: -1, right: -1, top: -1, marge: -1 };
        const r = el.getBoundingClientRect();
        const marge = parseFloat(window.getComputedStyle(el).marginLeft) || 0;
        return { left: r.left, right: r.right, top: r.top, marge: marge };
      };
      return {
        notes: lire('.toolbar-notes-btn'),
        session: lire('.toolbar-session-slot'),
        focus: lire('.toolbar-focus-btn')
      };
    });
    expect(mesures.session.marge).toBeGreaterThanOrEqual(0);
    expect(mesures.session.marge).toBeLessThanOrEqual(16);
    expect(mesures.focus.marge).toBeGreaterThanOrEqual(0);
    expect(mesures.focus.marge).toBeLessThanOrEqual(16);
    if (Math.abs(mesures.session.top - mesures.notes.top) < 10) {
      expect(mesures.session.left - mesures.notes.right).toBeLessThanOrEqual(24);
    }
    if (Math.abs(mesures.focus.top - mesures.session.top) < 10) {
      expect(mesures.focus.left - mesures.session.right).toBeLessThanOrEqual(24);
    }

    // Vue Relations de l atelier : zoom moins et plus en icones.
    await page.locator('#btnWbWorkspace').click();
    const relTab = page.locator('#wb-ws-tab-relations');
    await expect(relTab).toBeVisible({ timeout: 10000 });
    await relTab.click();
    const zoom = page.locator('.wb-rel-zoom .wb-rel-btn[aria-label]');
    await expect(zoom.first()).toBeVisible({ timeout: 10000 });
    expect(await iconesSeules(page, '.wb-rel-zoom .wb-rel-btn[aria-label]')).toBe(2);
  } finally {
    await launched.close();
  }
});
