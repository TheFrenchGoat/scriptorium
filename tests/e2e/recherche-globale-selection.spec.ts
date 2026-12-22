// tests/e2e/recherche-globale-selection.spec.ts
// Lot R3 : un clic sur un resultat de la recherche globale ouvre le chapitre
// et y selectionne le passage trouve (apostrophe droite tapee, apostrophe
// courbe dans le texte). L'export Word renseigne aussi lastModifiedBy.

import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { editorParagraphs, editorSelection, novelConfigChapters, openProject } from './projet';

const PROJECT = 'Essai recherche globale';
const STRAIGHT = String.fromCharCode(39);
const APOS = String.fromCharCode(0x2019);
const TYPED = 'l' + STRAIGHT + 'homme';
const SHOWN = 'L' + APOS + 'homme';
const CH1 = ['Rien a signaler ici.'];
const CH2 = ['Le chien dort.', 'Puis ' + SHOWN + ' arrive.'];

test('Recherche globale : le resultat ouvre le chapitre et selectionne le passage', async () => {
  const launched = await launchApp(
    novelConfigChapters(PROJECT, [
      ['Chapitre 1', CH1],
      ['Chapitre 2', CH2]
    ])
  );
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await expect.poll(() => editorParagraphs(page)).toEqual(CH1);

    await page.locator('.toolbar-global-search-btn').first().click();
    const modal = page.locator('.modal-content').filter({ has: page.locator('ul.item-list') });
    await expect(modal).toHaveCount(1);
    await modal.locator('input[type="text"]').first().fill(TYPED);
    const results = modal.locator('.search-result');
    await expect(results).toHaveCount(1);
    await results.first().click();
    await expect(modal).toBeHidden();

    await expect.poll(() => editorParagraphs(page), { timeout: 15000 }).toEqual(CH2);
    await expect
      .poll(() => editorSelection(page), { timeout: 15000 })
      .toEqual({ paragraph: 1, offset: 5, text: SHOWN });
  } finally {
    await launched.close();
  }
});

test('Export Word : auteur aussi dans Derniere modification par', () => {
  // Lot T4e : le traitement peut etre dans src/shared (sans Node.js).
  const partage = path.resolve(__dirname, '..', '..', 'src', 'shared', 'export-docx.ts');
  const principal = path.resolve(__dirname, '..', '..', 'src', 'main', 'export-docx.ts');
  const file = fs.existsSync(partage) ? partage : principal;
  const source = fs.readFileSync(file, 'utf8');
  expect(source).toContain("creator: doc.author || 'Scriptorium'");
  expect(source).toContain("lastModifiedBy: doc.author || 'Scriptorium'");
  expect(source.includes('Un-named')).toBe(false);
});
