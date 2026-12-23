// tests/e2e/scenario-ignorer.spec.ts
// Lot R1 : bouton Ignorer de la typographie en scenario. Un cas ignore quitte
// la liste sans changer le texte, il est enregistre, il reste ignore apres un
// redemarrage, puis il revient avec Restaurer les cas ignores.

import { expect, test, type Page } from '@playwright/test';
import { createDataDir, launchApp, readConfig, removeDataDir } from './app';
import { ignoredCases, openTypography, typoCount } from './projet';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const PROJECT = 'Essai scenario ignorer';
const ELEMENT_ID = 'scene-e2e-1-element';
const ORIGINAL = 'Marie demande : Quoi ?';
const DISK_TIMEOUT = 20000;

function scene(id: string, location: string, time: string, text: string): Record<string, unknown> {
  return {
    id,
    workingTitle: '',
    heading: {
      id: id + '-heading',
      type: 'scene-heading',
      mode: 'structured',
      interiorExterior: 'INT.',
      location,
      timeOfDay: time
    },
    elements: [{ id: id + '-element', type: 'action', html: text }]
  };
}

// Reglages initiaux : un scenario de deux scenes, premiere scene ouverte, interface en francais.
function screenplayConfig(name: string): Record<string, unknown> {
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [name]: {
        projectType: 'screenplay',
        chapters: {},
        screenplay: {
          version: 1,
          settings: {
            conventionLanguage: 'fr',
            pageFormat: 'a4',
            showSceneNumbersInExport: true,
            boldSceneHeadings: true,
            enableShotElement: false
          },
          titlePage: {
            enabled: true,
            title: name,
            authors: '',
            contact: '',
            version: '',
            date: '',
            sourceNote: ''
          },
          scenes: [
            scene('scene-e2e-1', 'CUISINE', 'JOUR', ORIGINAL),
            scene('scene-e2e-2', 'JARDIN', 'NUIT', 'Paul attend.')
          ]
        },
        world: {},
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [],
        wbTimeline: [],
        writingSessions: [],
        goals: []
      }
    },
    uiState: {
      [name]: {
        openTabs: [{ name: 'scene-e2e-1', type: 'scene' }],
        activeTab: 'scene-e2e-1',
        activeType: 'scene'
      }
    }
  };
}

// Ouvre le scenario depuis l'ecran d'accueil et attend l'editeur de scenario.
async function openScreenplay(page: Page, name: string): Promise<void> {
  const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
  await expect(card).toBeVisible({ timeout: 30000 });
  await page.evaluate((key) => window.localStorage.setItem(key, '999.0.0'), WHATS_NEW_KEY);
  await page.reload();
  await expect(card).toBeVisible({ timeout: 30000 });
  await card.focus();
  // La premiere touche apres un rechargement peut se perdre sous Tauri
  // (automatisation) : Entree est renvoyee tant que l accueil reste affiche.
  await expect(async () => {
    if ((await page.locator("body.editor-page").count()) === 0) {
      await card.press("Enter", { timeout: 2000 });
    }
    await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
  }).toPass({ timeout: 40000 });
  const editor = page.locator('.screenplay-editor');
  try {
    await expect(editor).toBeVisible({ timeout: 10000 });
  } catch {
    // Aucune scene ouverte : la premiere scene de la barre laterale.
    await page.locator('#chapterList .sidebar-item-label').first().click();
    await expect(editor).toBeVisible({ timeout: 30000 });
  }
}

async function screenText(page: Page): Promise<string | null> {
  return page.locator('[data-screenplay-element-id="' + ELEMENT_ID + '"]').first().textContent();
}

// Onglet Typographie, portee Tout le scenario, puis Analyser.
async function analyzeWhole(page: Page): Promise<void> {
  await openTypography(page);
  await page.locator('.typo-panel .replace-seg').filter({ hasText: 'Tout le sc' }).first().click();
  await page.locator('.typo-analyze-btn').click();
}

test('Scenario : Ignorer un cas de typographie, redemarrage puis Restaurer', async () => {
  test.setTimeout(180000);
  const dataDir = createDataDir();
  try {
    let total = 0;
    const first = await launchApp(screenplayConfig(PROJECT), { dataDir });
    try {
      const page = first.page;
      await openScreenplay(page, PROJECT);
      await expect.poll(() => screenText(page)).toBe(ORIGINAL);

      await analyzeWhole(page);
      await expect.poll(() => typoCount(page)).toBeGreaterThan(0);
      total = await typoCount(page);

      // Ignorer : le cas quitte la liste, le texte ne change pas.
      const ignoreButton = page.locator('.typo-group').first().locator('.typo-item').first()
        .locator('.typo-item-actions button').filter({ hasText: 'Ignorer' });
      await expect(ignoreButton).toBeVisible();
      await ignoreButton.click();
      await expect.poll(() => typoCount(page)).toBe(total - 1);
      await expect(page.locator('.typo-restore-btn')).toContainText('(1)');
      await expect.poll(() => screenText(page)).toBe(ORIGINAL);

      // Le cas ignore est enregistre sur le disque.
      await expect
        .poll(() => ignoredCases(readConfig(dataDir), PROJECT), { timeout: DISK_TIMEOUT })
        .toBe(1);
    } finally {
      await first.close();
    }

    const second = await launchApp(undefined, { dataDir });
    let closed = false;
    try {
      const page = second.page;
      await openScreenplay(page, PROJECT);

      // Apres le redemarrage, le cas reste ignore.
      await analyzeWhole(page);
      await expect.poll(() => typoCount(page)).toBe(total - 1);
      const restore = page.locator('.typo-restore-btn');
      await expect(restore).toContainText('(1)');

      // Restaurer (deux clics : demande puis confirmation) : le cas revient.
      await restore.click();
      await restore.click();
      await expect.poll(() => typoCount(page)).toBe(total);

      closed = true;
      const config = await second.closeAndRead();
      expect(ignoredCases(config, PROJECT)).toBe(0);
    } finally {
      if (!closed) await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
