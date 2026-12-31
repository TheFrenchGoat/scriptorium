// tests/e2e/lettrines.spec.ts
// Lettrine au debut des chapitres : regle commune, fichiers exportes,
// affichage dans l'editeur et apercu. Le texte du chapitre reste intact.

import { test, expect, type Page } from '@playwright/test';
import AdmZip from 'adm-zip';
import { launchApp, readConfig } from './app';
import { caretAtEnd, chapterHtml, novelConfigChapters, openProject, switchToChapter } from './projet';
import { dropCapPrefix, splitDropCap } from '../../src/shared/drop-cap';
import { buildExportDocxBytes } from '../../src/shared/export-docx';
import { buildExportOdtBytes } from '../../src/shared/export-odt';
import { buildExportEpubBytes, normalizeEpubExportOptions } from '../../src/shared/export-epub';
import { normalizeExportSettings } from '../../src/shared/export-settings';
import type { ExportDocument } from '../../src/shared/export-document';

const NBSP = String.fromCharCode(160);
const LONG = 'il marchait depuis le matin sur la route blanche, sans croiser personne, et la mer brillait. '.repeat(8);

function romanDoc(dropCap: boolean): ExportDocument {
  return {
    title: 'Essai', subtitle: '', author: '', language: 'fr',
    titlePage: false, tableOfContents: false, runningHeader: false, chapterOnNewPage: true,
    labels: { tableOfContents: 'Table' },
    layout: normalizeExportSettings({}).layout,
    chapters: [{
      title: 'Un',
      blocks: [
 { kind: 'paragraph', runs: [{ text: 'Quand ' + LONG }], noIndent: true, ...(dropCap ? { dropCap: true } : {}) },
        { kind: 'paragraph', runs: [{ text: 'Suite.' }] }
      ]
    }]
  };
}

function entry(bytes: Uint8Array, name: string): string {
  return new AdmZip(Buffer.from(bytes)).getEntry(name)?.getData().toString('utf8') ?? '';
}

test('Lettrine : quels debuts de chapitre conviennent', () => {
  expect(dropCapPrefix('Quand')).toBe('Q');
  expect(dropCapPrefix('Élodie')).toBe('É');
  expect(dropCapPrefix('E\u0301lodie')).toBe('E\u0301');
  expect(dropCapPrefix('L’homme')).toBe('L’');
  expect(dropCapPrefix('“Yes')).toBe('“Y');
  for (const text of ['— Bonjour', '- Bonjour', '«' + NBSP + 'Oui', '1914', '***', '', ' ']) {
    expect(dropCapPrefix(text), JSON.stringify(text)).toBe('');
  }
  expect(splitDropCap({ kind: 'paragraph', runs: [{ text: 'A' }] })).toBeNull();
  expect(splitDropCap({ kind: 'paragraph', align: 'center', runs: [{ text: 'Fin' }] })).toBeNull();
  expect(splitDropCap({ kind: 'paragraph', runs: [{ text: 'A', bold: true }, { text: ' lui' }] }))
    .toEqual({ cap: { text: 'A', bold: true }, rest: [{ text: ' lui' }] });
});

test('Lettrine : Word, LibreOffice et ePub', async () => {
  const word = entry(await buildExportDocxBytes(romanDoc(true)), 'word/document.xml');
  const frame = /<w:framePr[^>]*>/.exec(word)?.[0] ?? '';
  expect(frame).toContain('w:dropCap="drop"');
  expect(frame).toContain('w:lines="3"');
  expect(frame).toContain('w:wrap="around"');
  expect(word).toMatch(/<w:position w:val="-\d+"/);
  expect(word).toMatch(/<w:t[^>]*>Q<\/w:t>/);
  expect(word).toMatch(/<w:t[^>]*>uand il/);

  const odt = entry(await buildExportOdtBytes(romanDoc(true)), 'content.xml');
  expect(odt).toContain('<style:drop-cap style:lines="3" style:length="1" style:distance="0.1cm"/></style:paragraph-properties>');
  expect(odt).toContain('Quand il');

  const options = normalizeEpubExportOptions({});
  const epub = await buildExportEpubBytes(romanDoc(true), options, null);
  expect(entry(epub, 'OEBPS/chapter-001.xhtml')).toContain('<span class="dropcap">Q</span>uand il');
  expect(entry(epub, 'OEBPS/style.css')).toContain('.dropcap {');

  // Reglage eteint : aucune trace.
  expect(entry(await buildExportDocxBytes(romanDoc(false)), 'word/document.xml')).not.toContain('framePr');
  expect(entry(await buildExportOdtBytes(romanDoc(false)), 'content.xml')).not.toContain('drop-cap');
  expect(entry(await buildExportEpubBytes(romanDoc(false), options, null), 'OEBPS/style.css')).not.toContain('dropcap');
});

/**
 * Largeur de la premiere lettre, en pixels (moins de 20 sans lettrine).
 * La hauteur ne convient pas : le navigateur donne celle de la ligne.
 */
async function firstLetterWidth(page: Page): Promise<number> {
  return page.evaluate(() => {
    const editor = document.getElementById('editor')!;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text;
    while (node && node.data.trim() === '') node = walker.nextNode() as Text;
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, 1);
    return range.getBoundingClientRect().width;
  });
}

async function caretAtStart(page: Page): Promise<void> {
  await page.evaluate(() => {
    const editor = document.getElementById('editor')!;
    editor.focus();
    const node = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT).nextNode()!;
    window.getSelection()!.collapse(node, 0);
  });
}

async function toggleFromToolbar(page: Page): Promise<void> {
  await page.locator('.toolbar').getByText('Caractères ▾').click();
  await page.locator('.dropcap-toggle').click();
  await page.keyboard.press('Escape');
}

test('Lettrine : editeur, frappe, texte enregistre et apercu', async () => {
  test.setTimeout(180000);
  const project = 'Essai lettrines';
  const launched = await launchApp(novelConfigChapters(project, [
    ['Un', ['Quand ' + LONG, 'Deuxieme paragraphe.']],
    ['Deux', ['— Bonjour, dit-elle en entrant dans la piece.']]
  ]));
  const { page } = launched;
  try {
    await openProject(page, project);
    expect(await firstLetterWidth(page)).toBeLessThan(20);

    await toggleFromToolbar(page);
    await expect.poll(() => firstLetterWidth(page)).toBeGreaterThan(28);

    // Un dialogue n'a pas de lettrine ; le retour au chapitre la retrouve.
    await switchToChapter(page, 'Deux');
    await expect.poll(() => firstLetterWidth(page)).toBeLessThan(20);
    await switchToChapter(page, 'Un');
    await expect.poll(() => firstLetterWidth(page)).toBeGreaterThan(28);

    // Frappe avant, puis effacement de la lettrine.
    await caretAtStart(page);
    await page.keyboard.type('Et ');
    await expect(page.locator('#editor p').first()).toContainText(/^Et Quand il/);
    await expect.poll(() => firstLetterWidth(page)).toBeGreaterThan(28);
    for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
    await expect(page.locator('#editor p').first()).toContainText(/^Quand il/);

    // Une ligne vide au-dessus : la lettrine suit le texte.
    await caretAtStart(page);
    await page.keyboard.press('Enter');
    await expect.poll(() => firstLetterWidth(page)).toBeGreaterThan(28);
    await page.keyboard.press('Backspace');

    await caretAtEnd(page);
    await page.keyboard.type(' Fin.');
    await expect
      .poll(() => chapterHtml(readConfig(launched.dataDir), project, 'Un') ?? '', { timeout: 20000 })
      .toContain('Fin.');
    const saved = chapterHtml(readConfig(launched.dataDir), project, 'Un') ?? '';
    // Le navigateur ajoute un span nu en fusionnant deux lignes, avec ou sans lettrine.
    expect(saved.replace(/<\/?span>/g, '')).toBe('<p>Quand ' + LONG + '</p><p>Deuxieme paragraphe. Fin.</p>');

    // Apercu de l'export : lettrine sur trois lignes exactement.
    await page.locator('#btnExportMenu').click();
    await page.locator('.dropdown-menu').getByText('Exporter le document').click();
    const box = page.locator('.export-modal').getByLabel('Lettrine au début des chapitres');
    await expect(box).toBeChecked();
    const cap = page.locator('.export-preview .dropcap');
    await expect(cap).toHaveCount(1);
    await expect(cap).toHaveText('Q');
    const layout = await cap.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.nextSibling!);
      const paragraph = el.parentElement!.getBoundingClientRect();
      const lines: { top: number; left: number }[] = [];
      for (const rect of Array.from(range.getClientRects())) {
        const last = lines[lines.length - 1];
 if (!last || rect.top - last.top > 3) lines.push({ top: rect.top, left: rect.left });
      }
      return { left: paragraph.left, lines, shift: el.getBoundingClientRect().width };
    });
    expect(layout.lines.length).toBeGreaterThan(3);
    for (let i = 0; i < 3; i++) {
      expect(layout.lines[i].left - layout.left, 'ligne ' + (i + 1)).toBeGreaterThan(layout.shift * 0.9);
    }
    expect(Math.abs(layout.lines[3].left - layout.left), 'ligne 4').toBeLessThan(2);
    await box.uncheck();
    await expect(cap).toHaveCount(0);
    await page.keyboard.press('Escape');

    await toggleFromToolbar(page);
    await expect.poll(() => firstLetterWidth(page)).toBeLessThan(20);
  } finally {
    await launched.close();
  }
});
