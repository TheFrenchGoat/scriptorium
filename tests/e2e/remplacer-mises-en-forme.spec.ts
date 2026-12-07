// tests/e2e/remplacer-mises-en-forme.spec.ts
// Lot R4 : Rechercher / Remplacer trouve un passage coupe par une mise en
// forme (ici du gras au milieu d'un mot), jamais d'un paragraphe a l'autre.
// Le texte de remplacement garde la mise en forme du debut du passage,
// Ctrl+Z remet le texte d'origine et chaque etape est enregistree.

import { expect, test, type Page } from '@playwright/test';
import { launchApp } from './app';
import { chapterHtml, diskParagraphs, editorParagraphs, htmlParagraphs, openProject } from './projet';

const PROJECT = 'Essai remplacer mises en forme';
const CHAPTER = 'Chapitre 1';
const HTML =
  '<p>Il dit <b>bon</b>jour au chat.</p>' +
  '<p>Puis bonjour encore.</p>' +
  '<p>Fin bon</p>' +
  '<p>jour suivant.</p>';
const ORIGINAL = ['Il dit bonjour au chat.', 'Puis bonjour encore.', 'Fin bon', 'jour suivant.'];
const REPLACED = ['Il dit salut au chat.', 'Puis salut encore.', 'Fin bon', 'jour suivant.'];

function config(): Record<string, unknown> {
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: 'novel',
        chapters: { [CHAPTER]: HTML },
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
      [PROJECT]: {
        openTabs: [{ name: CHAPTER, type: 'chapter' }],
        activeTab: CHAPTER,
        activeType: 'chapter'
      }
    }
  };
}

function same(a: readonly string[], b: readonly string[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function setOption(page: Page, label: string, wanted: boolean): Promise<void> {
  const button = page.locator('.replace-toggle').filter({ hasText: label });
  await expect(button).toHaveCount(1);
  const pressed = (await button.getAttribute('aria-pressed')) === 'true';
  if (pressed !== wanted) await button.click();
  await expect(button).toHaveAttribute('aria-pressed', wanted ? 'true' : 'false');
}

// Ferme le message affiche apres le remplacement.
async function closeInfo(page: Page): Promise<void> {
  const info = page.locator('#infoModalMessage');
  await expect(info).toBeVisible({ timeout: 30000 });
  await page.keyboard.press('Escape');
  await expect(info).toBeHidden();
}

test('Remplacer : passage coupe par du gras, Ctrl+Z et enregistrement', async () => {
  const launched = await launchApp(config());
  let closed = false;
  try {
    const page = launched.page;
    const editor = await openProject(page, PROJECT);
    await expect.poll(() => editorParagraphs(page)).toEqual(ORIGINAL);

    // Compte : le mot coupe par le gras compte, pas celui coupe entre deux paragraphes.
    await page.locator('.toolbar-replace-btn').first().click();
    await expect(page.locator('#replace-find-input')).toBeVisible();
    const scope = page.locator('.replace-seg').filter({ hasText: 'Ce chapitre' });
    await expect(scope).toHaveCount(1);
    await scope.click();
    await setOption(page, 'Mot entier', false);
    await setOption(page, 'Majuscules', false);
    await page.locator('#replace-find-input').fill('bonjour');
    await expect(page.locator('.replace-count')).toHaveText('2 occurrence(s) dans ce chapitre.');

    // Tout remplacer : le passage coupe garde le gras de son debut.
    await page.locator('#replace-rep-input').fill('salut');
    await page.locator('.replace-run-btn').click();
    await expect(page.locator('#replace-find-input')).toBeHidden();
    await closeInfo(page);
    await expect.poll(() => editorParagraphs(page)).toEqual(REPLACED);
    const bold = page.locator('#editor p').first().locator('b, strong');
    await expect(bold).toHaveCount(1);
    await expect(bold).toHaveText('salut');
    await expect
      .poll(() => diskParagraphs(launched.dataDir, PROJECT, CHAPTER), { timeout: 20000 })
      .toEqual(REPLACED);

    // Ctrl+Z : le texte d'origine revient (au plus trois appuis, comptes).
    await editor.click();
    let presses = 0;
    while (presses < 3 && !same(await editorParagraphs(page), ORIGINAL)) {
      await page.keyboard.press('Control+z');
      await page.waitForTimeout(1000);
      presses += 1;
    }
    console.log('Appuis sur Ctrl+Z : ' + presses);
    expect(await editorParagraphs(page)).toEqual(ORIGINAL);
    await expect
      .poll(() => diskParagraphs(launched.dataDir, PROJECT, CHAPTER), { timeout: 20000 })
      .toEqual(ORIGINAL);

    // Fermeture : le texte d'origine est bien enregistre.
    closed = true;
    const stored = await launched.closeAndRead();
    const html = chapterHtml(stored, PROJECT, CHAPTER);
    expect(html === null ? null : htmlParagraphs(html)).toEqual(ORIGINAL);
  } finally {
    if (!closed) await launched.close();
  }
});
