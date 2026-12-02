// tests/e2e/typographie-exposants.spec.ts
// Lot R2 : ordinaux en exposant (1er, XIXe) dans l onglet Typographie.
// Regle pure (findOrdinalSuperscripts), puis dans l editeur : Analyser,
// Corriger, Tout corriger, Ctrl+Z, Ctrl+Y et enregistrement sur le disque.

import { expect, test } from '@playwright/test';
import { findOrdinalSuperscripts, findTypoIssues } from '../../src/shared/typography';
import { typoOptionsFor } from '../../src/shared/typography-project';
import { launchApp, readConfig } from './app';
import { chapterHtml, novelConfig, openProject, openTypography, typoCount } from './projet';

const PROJECT = 'Essai exposants typo';
const CHAPTER = 'Chapitre 1';
const P1 = 'Le 1er mai, le XIXe siecle.';
const P2 = 'Deja juste, le 2e jour.';
const HTML = '<p>' + P1 + '</p><p>Deja juste, le 2<sup>e</sup> jour.</p>';
const NEVER = (): boolean => false;

function supCount(html: string | null): number {
  return html === null ? -1 : html.split('<sup>').length - 1;
}

function suffixes(text: string): string[] {
  return findOrdinalSuperscripts(text, typoOptionsFor(undefined, 'fr'), NEVER).map((issue) => issue.original);
}

function configWithHtml(): Record<string, unknown> {
  const config = novelConfig(PROJECT, CHAPTER, ['Bonjour.']);
  const projects = config.projects as Record<string, { chapters: Record<string, string> }>;
  projects[PROJECT].chapters[CHAPTER] = HTML;
  return config;
}

test('Exposants : regle des ordinaux (fonction pure)', () => {
  expect(suffixes(P1)).toEqual(['er', 'e']);
  expect(suffixes('Francois Ier et le IIe acte, la 1re et le 2d.')).toEqual(['er', 'e', 're', 'd']);
  expect(suffixes('Le Ce Me, 3er, 1e, 0e, v2e, 1,5e, 1ere fois.')).toEqual([]);
  expect(findOrdinalSuperscripts(P1, typoOptionsFor({ language: 'en' }, 'fr'), NEVER)).toEqual([]);
  expect(findOrdinalSuperscripts(P1, typoOptionsFor(undefined, 'fr', ['spaces']), NEVER)).toEqual([]);
  const already = P2.indexOf('2e') + 1;
  expect(findOrdinalSuperscripts(P2, typoOptionsFor(undefined, 'fr'), (p) => p === already)).toEqual([]);
  expect(findOrdinalSuperscripts(P2, typoOptionsFor(undefined, 'fr'), NEVER).length).toBe(1);
});

test('Exposants : Corriger, Tout corriger, Ctrl+Z, Ctrl+Y et enregistrement', async () => {
  const options = typoOptionsFor(undefined, 'fr');
  const base = [P1, P2].map((text) => findTypoIssues(text, options));
  const baseTotal = base.reduce((sum, list) => sum + list.length, 0);
  const fixable = base.reduce((sum, list) => sum + list.filter((issue) => issue.replacement !== null).length, 0);
  expect(fixable, 'texte d essai : aucune autre correction').toBe(0);
  console.log('Autres cas seulement signales : ' + baseTotal);
  const launched = await launchApp(configWithHtml());
  let closed = false;
  try {
    const page = launched.page;
    const editor = await openProject(page, PROJECT);
    await expect.poll(async () => supCount(await editor.innerHTML())).toBe(1);

    // Analyser : les deux ordinaux sans exposant, pas le 2e deja en exposant.
    await openTypography(page);
    await page.locator('.typo-analyze-btn').click();
    await expect.poll(() => typoCount(page)).toBe(baseTotal + 2);
    const supItems = page.locator('.typo-item').filter({ has: page.locator('.typo-new sup') });
    await expect(supItems).toHaveCount(2);

    // Corriger : 1er passe en exposant.
    await supItems.first().locator('.typo-item-actions button').filter({ hasText: 'Corriger' }).click();
    await expect.poll(() => typoCount(page)).toBe(baseTotal + 1);
    await expect.poll(() => editor.innerHTML()).toContain('1<sup>er</sup>');
    expect(supCount(await editor.innerHTML())).toBe(2);

    // Tout corriger : XIXe passe en exposant, rien d autre ne change.
    await page.locator('.replace-run-btn').filter({ hasText: 'Tout corriger' }).first().click();
    await expect.poll(() => typoCount(page)).toBe(baseTotal);
    await expect.poll(async () => supCount(await editor.innerHTML())).toBe(3);
    const fixed = await editor.innerHTML();
    expect(fixed).toContain('XIX<sup>e</sup>');
    expect(fixed).toContain('2<sup>e</sup>');
    await expect
      .poll(() => supCount(chapterHtml(readConfig(launched.dataDir), PROJECT, CHAPTER)), { timeout: 20000 })
      .toBe(3);

    // Ctrl+Z annule Tout corriger, Ctrl+Y le refait.
    await page.locator('.replace-close-btn').first().click();
    await expect(page.locator('.autorep-tab')).toHaveCount(0);
    await editor.click();
    await page.keyboard.press('Control+z');
    await expect.poll(async () => supCount(await editor.innerHTML())).toBe(2);
    expect(await editor.innerHTML()).toContain('1<sup>er</sup>');
    await page.keyboard.press('Control+y');
    await expect.poll(async () => supCount(await editor.innerHTML())).toBe(3);
    await expect
      .poll(() => supCount(chapterHtml(readConfig(launched.dataDir), PROJECT, CHAPTER)), { timeout: 20000 })
      .toBe(3);

    closed = true;
    const config = await launched.closeAndRead();
    const saved = chapterHtml(config, PROJECT, CHAPTER);
    expect(supCount(saved)).toBe(3);
    expect(saved).toContain('XIX<sup>e</sup>');
    expect(saved).toContain('1<sup>er</sup>');
  } finally {
    if (!closed) await launched.close();
  }
});
