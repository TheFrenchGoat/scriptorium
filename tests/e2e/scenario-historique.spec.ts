// tests/e2e/scenario-historique.spec.ts
// Scenario : Annuler / Retablir dans un en-tete de scene (lot C, C1).
// Ctrl+Z dans un en-tete modifie remet l'ancien en-tete et laisse le curseur
// dans l'en-tete ; Ctrl+Y remet aussitot le nouvel en-tete. Quitter un
// en-tete sans le modifier ne vide plus la pile Retablir.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { launchApp } from './app';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';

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

/** Reglages initiaux : un scenario de deux scenes, premiere scene ouverte, interface en francais. */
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
            scene('scene-e2e-1', 'CUISINE', 'JOUR', 'Marie entre.'),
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

/** Ouvre le scenario depuis l'ecran d'accueil et attend l'editeur de scenario. */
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

function firstHeading(page: Page): Locator {
  return page.locator('.screenplay-scene-heading').first();
}

async function headingText(page: Page): Promise<string> {
  return (await firstHeading(page).innerText()).toUpperCase();
}

async function focusInHeading(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const active = document.activeElement;
    return active instanceof HTMLElement && active.dataset.screenplayHeadingId !== undefined;
  });
}

test('Scenario : Ctrl+Z puis Ctrl+Y dans un en-tete de scene', async () => {
  const PROJECT = 'Essai scenario historique';
  const launched = await launchApp(screenplayConfig(PROJECT));
  try {
    const page = launched.page;
    await openScreenplay(page, PROJECT);
    const heading = firstHeading(page);
    await expect(heading).toBeVisible();
    await expect.poll(() => headingText(page)).toContain('CUISINE');

    // Nouvel en-tete tape a la place de l'ancien.
    await heading.click();
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+Home');
    await page.keyboard.type('INT. SALON - NUIT');
    await expect.poll(() => headingText(page)).toContain('SALON');

    // Ctrl+Z : l'ancien en-tete revient et le curseur reste dans l'en-tete.
    await page.keyboard.press('Control+z');
    await expect.poll(() => headingText(page)).toContain('CUISINE');
    await expect.poll(() => focusInHeading(page)).toBe(true);

    // Ctrl+Y : le nouvel en-tete revient.
    await page.keyboard.press('Control+y');
    await expect.poll(() => headingText(page)).toContain('SALON');
    await expect.poll(() => focusInHeading(page)).toBe(true);

    // Une seconde fois dans les deux sens.
    await page.keyboard.press('Control+z');
    await expect.poll(() => headingText(page)).toContain('CUISINE');
    await expect.poll(() => focusInHeading(page)).toBe(true);
    await page.keyboard.press('Control+y');
    await expect.poll(() => headingText(page)).toContain('SALON');
    expect(await headingText(page)).toContain('NUIT');
  } finally {
    await launched.close();
  }
});
