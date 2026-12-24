// tests/e2e/scenario-typographie.spec.ts
// Scenario : typographie dans Rechercher / Remplacer (lot E1b).
// Analyser trouve les cas d'un element d'action sur tout le scenario, Tout
// corriger les corrige, la notification Annuler remet le texte d'origine,
// Retablir le corrige de nouveau, et le texte corrige est enregistre.

import { expect, test, type Page } from '@playwright/test';
import { launchApp, readConfig } from './app';
import { openTypography, typoCount } from './projet';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const PROJECT = 'Essai scenario typographie';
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

// Vrai si le texte garde l'espace normale tapee devant le deux-points.
function isOriginal(text: string | null): boolean {
  return text !== null && text.includes(' :');
}

// Vrai si le texte est corrige : plus d'espace normale devant le deux-points.
function isFixed(text: string | null): boolean {
  return text !== null && text.includes('Quoi') && !text.includes(' :');
}

async function screenText(page: Page): Promise<string | null> {
  return page.locator('[data-screenplay-element-id="' + ELEMENT_ID + '"]').first().textContent();
}

interface StoredScreenplay {
  projects?: Record<string, { screenplay?: { scenes?: Array<{ elements?: Array<{ html?: unknown }> }> } }>;
}

// HTML enregistre du premier element de la premiere scene, ou null.
function elementHtml(config: unknown): string | null {
  const root = config as StoredScreenplay | null;
  const html = root?.projects?.[PROJECT]?.screenplay?.scenes?.[0]?.elements?.[0]?.html;
  return typeof html === 'string' ? html : null;
}

test('Scenario : typographie, Tout corriger, Annuler, Retablir et enregistrement', async () => {
  const launched = await launchApp(screenplayConfig(PROJECT));
  let closed = false;
  try {
    const page = launched.page;
    await openScreenplay(page, PROJECT);
    await expect.poll(() => screenText(page)).toBe(ORIGINAL);

    // Analyser sur tout le scenario : au moins un cas.
    await openTypography(page);
    await page.locator('.typo-panel .replace-seg').filter({ hasText: 'Tout le sc' }).first().click();
    await page.locator('.typo-analyze-btn').click();
    await expect.poll(() => typoCount(page)).toBeGreaterThan(0);

    // Tout corriger : plus aucun cas, message compte en scenes.
    await page.locator('.replace-run-btn').filter({ hasText: 'Tout corriger' }).first().click();
    await expect.poll(() => typoCount(page)).toBe(0);
    await expect(page.locator('.typo-message').first()).toContainText(/1 sc.ne/);

    // Fenetre fermee : notification en scenes et texte corrige a l'ecran.
    await page.locator('.replace-close-btn').first().click();
    const toastText = page.locator('.project-history-toast-text').first();
    const toastAction = page.locator('.project-history-toast-action').first();
    await expect(toastText).toContainText(/1 sc.ne/);
    await expect.poll(async () => isFixed(await screenText(page))).toBe(true);

    // Annuler (notification) : le texte d'origine revient.
    await toastAction.click();
    await expect.poll(async () => isOriginal(await screenText(page))).toBe(true);
    await expect(toastText).toContainText('annul');

    // Retablir : le texte corrige revient, a l'ecran et sur le disque.
    await toastAction.click();
    await expect.poll(async () => isFixed(await screenText(page))).toBe(true);
    await expect
      .poll(() => isFixed(elementHtml(readConfig(launched.dataDir))), { timeout: DISK_TIMEOUT })
      .toBe(true);

    closed = true;
    const config = await launched.closeAndRead();
    expect(isFixed(elementHtml(config))).toBe(true);
  } finally {
    if (!closed) await launched.close();
  }
});
