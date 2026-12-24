// tests/e2e/scenario-suppression.spec.ts
// Scenario : une scene supprimee depuis la barre laterale revient avec Ctrl+Z
// tape dans le scenario (lot C, C3). Le texte et les actions sur les scenes
// sont annules puis retablis dans l'ordre inverse, une seule etape par appui.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { launchApp } from './app';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const SCENES = '.screenplay-editor section[data-screenplay-scene-id]';
const SIDEBAR_SCENES = '#chapterList li[role="button"]';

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

// Premier paragraphe de la premiere scene.
function firstText(page: Page): Locator {
  return page.locator(SCENES).first().locator('.screenplay-element-content').first();
}

async function firstTextContent(page: Page): Promise<string> {
  return (await firstText(page).innerText()).trim();
}

async function documentText(page: Page): Promise<string> {
  return page.locator('.screenplay-editor').first().innerText();
}

async function sceneCount(page: Page): Promise<number> {
  return page.locator(SCENES).count();
}

async function sidebarSceneCount(page: Page): Promise<number> {
  return page.locator(SIDEBAR_SCENES).count();
}

// Curseur a la fin du texte de la premiere scene, puis raccourci clavier.
async function pressInScreenplay(page: Page, keys: string): Promise<void> {
  await firstText(page).click();
  await page.keyboard.press('End');
  await page.keyboard.press(keys);
}

// Etat attendu, puis verifie qu'il ne change plus (un appui = une seule etape).
async function expectStable(page: Page, scenes: number, withText: boolean): Promise<void> {
  await expect.poll(() => sceneCount(page)).toBe(scenes);
  if (withText) {
    await expect.poll(() => firstTextContent(page)).toContain('sourit');
  } else {
    await expect.poll(() => firstTextContent(page)).not.toContain('sourit');
  }
  await page.waitForTimeout(600);
  expect(await sceneCount(page)).toBe(scenes);
  const text = await firstTextContent(page);
  expect(text.includes('sourit')).toBe(withText);
  expect(text).toContain('Marie entre.');
  const all = await documentText(page);
  expect(all.includes('Paul attend.')).toBe(scenes === 2);
}

test('Scenario : scene supprimee, Ctrl+Z et Ctrl+Y dans l ordre', async () => {
  const PROJECT = 'Essai scenario suppression';
  const launched = await launchApp(screenplayConfig(PROJECT));
  try {
    const page = launched.page;
    await openScreenplay(page, PROJECT);
    await expect.poll(() => sceneCount(page)).toBe(2);
    await expect.poll(() => sidebarSceneCount(page)).toBe(2);
    await expect.poll(() => firstTextContent(page)).toContain('Marie entre.');

    // 1. Texte ajoute a la premiere scene.
    await firstText(page).click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Elle sourit.');
    await expect.poll(() => firstTextContent(page)).toContain('sourit');

    // 2. Seconde scene supprimee depuis la barre laterale (touche Suppr), puis confirmee.
    const item = page.locator(SIDEBAR_SCENES).nth(1);
    await item.focus();
    await item.press('Delete');
    const confirmButton = page.getByRole('button', { name: 'Confirmer', exact: true });
    await expect(confirmButton).toBeVisible();
    await confirmButton.click();
    await expect(confirmButton).toHaveCount(0);
    await expect.poll(() => sidebarSceneCount(page)).toBe(1);
    await expectStable(page, 1, true);

    // 3. Ctrl+Z dans le scenario : la suppression, plus recente, est annulee seule.
    await pressInScreenplay(page, 'Control+z');
    await expectStable(page, 2, true);
    await expect.poll(() => sidebarSceneCount(page)).toBe(2);

    // 4. Ctrl+Z : puis le texte.
    await pressInScreenplay(page, 'Control+z');
    await expectStable(page, 2, false);

    // 5. Ctrl+Y : le texte revient d'abord.
    await pressInScreenplay(page, 'Control+y');
    await expectStable(page, 2, true);

    // 6. Ctrl+Y : puis la scene est de nouveau supprimee.
    await pressInScreenplay(page, 'Control+y');
    await expectStable(page, 1, true);
    await expect.poll(() => sidebarSceneCount(page)).toBe(1);
  } finally {
    await launched.close();
  }
});
