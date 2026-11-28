// tests/e2e/exposant-bouton.spec.ts
// Lot F2b1 : bouton Exposant de la barre d outils (roman). Un clic met la
// selection en exposant (balise sup), un second clic l enleve. Le bouton est
// allume quand la selection est en exposant, et l exposant est enregistre.

import { test, expect, type Page } from '@playwright/test';
import { launchApp } from './app';
import { chapterHtml, editorParagraphs, novelConfig, openProject } from './projet';

const PROJECT = 'Essai exposant';
const CHAPTER = 'Chapitre 1';
const TEXT = 'Le XIXe siecle commence.';

// Selectionne les caracteres from (inclus) a to (exclu) du premier paragraphe.
async function selectChars(page: Page, from: number, to: number): Promise<void> {
  await page.evaluate(
    (arg) => {
      const editorEl = document.getElementById('editor');
      if (!editorEl) throw new Error('zone d ecriture absente');
      const paragraph = editorEl.querySelector('p');
      if (!paragraph) throw new Error('paragraphe absent');
      editorEl.focus();
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let seen = 0;
      let startSet = false;
      let endSet = false;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const length = (node.textContent || '').length;
        if (!startSet && arg.from < seen + length) {
          range.setStart(node, arg.from - seen);
          startSet = true;
        }
        if (startSet && arg.to <= seen + length) {
          range.setEnd(node, arg.to - seen);
          endSet = true;
          break;
        }
        seen += length;
      }
      if (!endSet) throw new Error('selection impossible');
      const selection = window.getSelection();
      if (!selection) throw new Error('selection indisponible');
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    },
    { from, to }
  );
  await page.waitForTimeout(300);
}

// Texte de chaque exposant non vide de la zone d ecriture.
async function supTexts(page: Page): Promise<string[]> {
  const texts = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#editor sup')).map((el) => el.textContent || '')
  );
  return texts.filter((text) => text !== '');
}

test('bouton Exposant : mise en exposant, retrait, enregistrement', async () => {
  const launched = await launchApp(novelConfig(PROJECT, CHAPTER, [TEXT]));
  let closed = false;
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    const button = page.locator('button[title="Exposant"]');
    await expect(button).toHaveCount(1);

    // 1. Le e de XIXe passe en exposant ; le bouton s allume.
    await selectChars(page, 6, 7);
    await button.click();
    await expect.poll(() => supTexts(page)).toEqual(['e']);
    await expect(button).toHaveClass(/active/);

    // 2. Second clic : l exposant est retire, le texte reste.
    await selectChars(page, 6, 7);
    await button.click();
    await expect.poll(() => supTexts(page)).toEqual([]);
    await expect(button).not.toHaveClass(/active/);
    expect(await editorParagraphs(page)).toEqual([TEXT]);

    // 3. Remis en exposant, puis enregistre.
    await selectChars(page, 6, 7);
    await button.click();
    await expect.poll(() => supTexts(page)).toEqual(['e']);
    expect(await editorParagraphs(page)).toEqual([TEXT]);
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(1500);

    const config = await launched.closeAndRead();
    closed = true;
    expect(chapterHtml(config, PROJECT, CHAPTER) || '').toContain('XIX<sup>e</sup>');
  } finally {
    if (!closed) await launched.close();
  }
});
