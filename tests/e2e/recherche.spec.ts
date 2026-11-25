// tests/e2e/recherche.spec.ts
// Lot D (1.5.4) : la recherche trouve le texte malgre les apostrophes courbes
// et les espaces insecables ; Mot entier et Majuscules donnent le bon compte.
// Rechercher / Remplacer (chapitre et projet) et recherche globale.

import { test, expect, type Locator, type Page } from '@playwright/test';
import { launchApp } from './app';
import { diskParagraphs, editorParagraphs, novelConfigChapters, openProject } from './projet';

const PROJECT = 'Essai recherche';
const STRAIGHT = String.fromCharCode(39);
const APOS = String.fromCharCode(0x2019);
const NNBSP = String.fromCharCode(0x202f);
const E = String.fromCharCode(0xe9);
const BIG_E = String.fromCharCode(0xc9);
const ETE = E + 't' + E;
const TYPED_HOMME = 'l' + STRAIGHT + 'homme';
const SHOWN_HOMME = 'L' + APOS + 'homme';

const CH1_P1 = SHOWN_HOMME + ' arrive. Quoi' + NNBSP + '?';
const CH1_P2 = 'Un ' + ETE + ', deux ' + ETE + 's, ' + BIG_E + 't' + E + '.';
const CH2_P1 = SHOWN_HOMME + ' dort.';
const NEW_CH1_P1 = 'La femme arrive. Quoi' + NNBSP + '?';

const IN_CHAPTER = ' occurrence(s) dans ce chapitre.';

async function openReplace(page: Page): Promise<void> {
  await page.locator('button').filter({ hasText: 'Remplacer' }).filter({ hasNotText: 'Tout' }).first().click();
  await expect(page.locator('#replace-find-input')).toBeVisible();
}

async function setOption(page: Page, label: string, wanted: boolean): Promise<void> {
  const button = page.locator('.replace-toggle').filter({ hasText: label });
  await expect(button).toHaveCount(1);
  const pressed = (await button.getAttribute('aria-pressed')) === 'true';
  if (pressed !== wanted) await button.click();
  await expect(button).toHaveAttribute('aria-pressed', wanted ? 'true' : 'false');
}

async function setScope(page: Page, label: string): Promise<void> {
  const button = page.locator('.replace-seg').filter({ hasText: label });
  await expect(button).toHaveCount(1);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

async function find(page: Page, text: string): Promise<void> {
  await page.locator('#replace-find-input').fill(text);
}

async function expectCount(page: Page, label: string): Promise<void> {
  await expect(page.locator('.replace-count')).toHaveText(label);
}

async function openGlobalSearch(page: Page): Promise<Locator> {
  const button = page.locator('button').filter({ hasText: 'Recherche globale' }).first();
  if (await button.isVisible()) await button.click();
  else await page.keyboard.press('Control+Shift+F');
  const modal = page.locator('.modal-content').filter({ has: page.locator('ul.item-list') });
  await expect(modal).toHaveCount(1);
  return modal;
}

test('recherche : apostrophes, espaces, mot entier et majuscules', async () => {
  const launched = await launchApp(
    novelConfigChapters(PROJECT, [
      ['Chapitre 1', [CH1_P1, CH1_P2]],
      ['Chapitre 2', [CH2_P1]]
    ])
  );
  const { page, dataDir } = launched;
  try {
    await openProject(page, PROJECT);
    await expect.poll(() => editorParagraphs(page)).toEqual([CH1_P1, CH1_P2]);

    // 1. Recherche globale : apostrophe droite et espace normale tapees.
    const modal = await openGlobalSearch(page);
    const input = modal.locator('input[type="text"]').first();
    await input.fill(TYPED_HOMME);
    await expect(modal.locator('.search-result')).toHaveCount(2);
    await expect(modal.locator('.search-result-snippet mark')).toHaveText([SHOWN_HOMME, SHOWN_HOMME]);
    await input.fill('quoi ?');
    await expect(modal.locator('.search-result')).toHaveCount(1);
    await expect(modal.locator('.search-result-snippet mark')).toHaveText(['Quoi' + NNBSP + '?']);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();

    // 2. Rechercher / Remplacer : options Mot entier et Majuscules.
    await openReplace(page);
    await setScope(page, 'Ce chapitre');
    await setOption(page, 'Mot entier', false);
    await setOption(page, 'Majuscules', true);
    await find(page, ETE);
    await expectCount(page, '2' + IN_CHAPTER);
    await setOption(page, 'Majuscules', false);
    await expectCount(page, '3' + IN_CHAPTER);
    await setOption(page, 'Mot entier', true);
    await expectCount(page, '2' + IN_CHAPTER);
    await setOption(page, 'Majuscules', true);
    await expectCount(page, '1' + IN_CHAPTER);

    // 3. Apostrophe droite tapee, apostrophe courbe dans le texte.
    await find(page, TYPED_HOMME);
    await expectCount(page, 'Aucune occurrence.');
    await setOption(page, 'Majuscules', false);
    await expectCount(page, '1' + IN_CHAPTER);
    await setScope(page, 'Tout le projet');
    await expectCount(page, '2 occurrence(s) dans 2 chapitre(s).');

    // 4. Espace normale tapee, espace fine insecable dans le texte.
    await find(page, 'quoi ?');
    await expectCount(page, '1 occurrence(s) dans 1 chapitre(s).');
    await setScope(page, 'Ce chapitre');
    await expectCount(page, '1' + IN_CHAPTER);
    await setScope(page, 'Tout le projet');
    await expectCount(page, '1 occurrence(s) dans 1 chapitre(s).');

    // 5. Tout remplacer dans le projet : ecran et disque.
    await find(page, TYPED_HOMME);
    await expectCount(page, '2 occurrence(s) dans 2 chapitre(s).');
    await page.locator('#replace-rep-input').fill('La femme');
    await page.locator('.replace-run-btn').click();
    await expect(page.locator('#replace-find-input')).toBeHidden();
    await expect.poll(() => editorParagraphs(page)).toEqual([NEW_CH1_P1, CH1_P2]);
    await expect
      .poll(() => diskParagraphs(dataDir, PROJECT, 'Chapitre 1'), { timeout: 15000 })
      .toEqual([NEW_CH1_P1, CH1_P2]);
    await expect
      .poll(() => diskParagraphs(dataDir, PROJECT, 'Chapitre 2'), { timeout: 15000 })
      .toEqual(['La femme dort.']);
  } finally {
    await launched.closeAndRead();
  }
});
