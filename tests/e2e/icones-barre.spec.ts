// tests/e2e/icones-barre.spec.ts
// Lot G2a : les boutons Annuler et Retablir de la barre d outils montrent une
// icone SVG (plus de caractere fleche) et fonctionnent toujours au clic.

import { test, expect, type Locator, type Page } from '@playwright/test';
import { launchApp } from './app';
import { caretAtEnd, editorParagraphs, novelConfig, openProject } from './projet';

const PROJECT = 'Essai icones';
const CHAPTER = 'Chapitre 1';
const TEXT = 'Bonjour.';
const TYPED = 'Bonjour. Ajout';

// Clique le bouton jusqu a obtenir les paragraphes attendus (10 clics au plus).
async function clickUntil(page: Page, button: Locator, expected: string[]): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    const now = await editorParagraphs(page);
    if (JSON.stringify(now) === JSON.stringify(expected)) return;
    if (await button.isDisabled()) break;
    await button.click();
    await page.waitForTimeout(250);
  }
  expect(await editorParagraphs(page)).toEqual(expected);
}

// Le bouton contient une seule icone SVG visible et aucun texte.
async function expectIconOnly(button: Locator): Promise<void> {
  await expect(button).toHaveCount(1);
  await expect(button.locator('svg.ui-icon')).toHaveCount(1);
  await expect(button.locator('svg.ui-icon')).toBeVisible();
  expect(((await button.textContent()) || '').trim()).toBe('');
}

test('barre d outils : icones Annuler et Retablir', async () => {
  const launched = await launchApp(novelConfig(PROJECT, CHAPTER, [TEXT]));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    const undo = page.locator('.toolbar button[title*="(Ctrl+Z)"]');
    const redo = page.locator('.toolbar button[title*="(Ctrl+Y)"]');

    // 1. Les deux boutons montrent une icone et aucun caractere.
    await expectIconOnly(undo);
    await expectIconOnly(redo);

    // 2. Une saisie active Annuler.
    await caretAtEnd(page);
    await page.keyboard.type(' Ajout');
    await expect.poll(() => editorParagraphs(page)).toEqual([TYPED]);
    await expect(undo).toBeEnabled();

    // 3. Clic sur l icone Annuler : le texte d origine revient.
    await clickUntil(page, undo, [TEXT]);

    // 4. Clic sur l icone Retablir : la saisie revient.
    await expect(redo).toBeEnabled();
    await clickUntil(page, redo, [TYPED]);
  } finally {
    await launched.close();
  }
});
