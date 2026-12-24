// tests/e2e/scenario-frappe.spec.ts
// Scenario : typographie pendant la frappe (lot E2).
// Avec le reglage Corriger en tapant, le point d'interrogation tape apres une
// espace normale est ecrit avec une espace insecable ; Ctrl+Z retire la
// correction, Ctrl+Y la remet, et le texte corrige est enregistre.

import { expect, test, type Page } from '@playwright/test';
import { launchApp, readConfig } from './app';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const PROJECT = 'Essai scenario frappe';
const ELEMENT_ID = 'scene-e2e-1-element';
const ORIGINAL = 'Marie entre.';
const DISK_TIMEOUT = 20000;
const NBSP = String.fromCharCode(160);
const NNBSP = String.fromCharCode(8239);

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

// Reglages initiaux : un scenario de deux scenes, correction pendant la frappe active.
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
        typography: { ignored: [], fixWhileTyping: true },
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

// Vrai si le point d'interrogation suit une espace insecable (fine ou non).
function hasFix(text: string | null): boolean {
  if (text === null) return false;
  const clean = text.split('&nbsp;').join(NBSP);
  return clean.includes(NNBSP + '?') || clean.includes(NBSP + '?');
}

async function screenText(page: Page): Promise<string> {
  return (await page.locator('[data-screenplay-element-id="' + ELEMENT_ID + '"]').first().textContent()) ?? '';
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

test('Scenario : typographie pendant la frappe, Ctrl+Z, Ctrl+Y et enregistrement', async () => {
  const launched = await launchApp(screenplayConfig(PROJECT));
  let closed = false;
  try {
    const page = launched.page;
    await openScreenplay(page, PROJECT);
    await expect.poll(() => screenText(page)).toBe(ORIGINAL);

    // Frappe a la fin de l'element : le point d'interrogation est corrige.
    const element = page.locator('[data-screenplay-element-id="' + ELEMENT_ID + '"]').first();
    await element.click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Quoi ?');
    await expect.poll(async () => hasFix(await screenText(page))).toBe(true);
    expect(await screenText(page)).not.toContain(' ?');
    expect(await screenText(page)).toContain(ORIGINAL);

    // Ctrl+Z : la correction est retiree, le debut du texte reste.
    await page.keyboard.press('Control+z');
    await expect.poll(async () => hasFix(await screenText(page))).toBe(false);
    expect(await screenText(page)).toContain(ORIGINAL);

    // Ctrl+Y : la correction revient.
    await page.keyboard.press('Control+y');
    await expect.poll(async () => hasFix(await screenText(page))).toBe(true);

    // Enregistrement sur le disque.
    await expect
      .poll(() => hasFix(elementHtml(readConfig(launched.dataDir))), { timeout: DISK_TIMEOUT })
      .toBe(true);

    closed = true;
    const config = await launched.closeAndRead();
    expect(hasFix(elementHtml(config))).toBe(true);
  } finally {
    if (!closed) await launched.close();
  }
});
