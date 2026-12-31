// tests/e2e/lettrines.spec.ts
// Lettrine au debut des chapitres : regle commune, fichiers exportes,
// affichage dans l'editeur et apercu. Le texte du chapitre reste intact.

import { test, expect, type Page } from '@playwright/test';
import AdmZip from 'adm-zip';
import { launchApp, readConfig } from './app';
import { caretAtEnd, chapterHtml, novelConfigChapters, openProject, switchToChapter } from './projet';
import { DROP_CAP_LOOKS, DROP_CAP_STYLES, dropCapPrefix, splitDropCap } from '../../src/shared/drop-cap';
import { buildExportDocxBytes } from '../../src/shared/export-docx';
import { buildExportOdtBytes } from '../../src/shared/export-odt';
import { buildExportEpubBytes, normalizeEpubExportOptions } from '../../src/shared/export-epub';
import { normalizeExportSettings } from '../../src/shared/export-settings';
import type { ExportDocument } from '../../src/shared/export-document';
import type { ExportDropCapStyle } from '../../src/shared/types';

const NBSP = String.fromCharCode(160);
const LONG = 'il marchait depuis le matin sur la route blanche, sans croiser personne, et la mer brillait. '.repeat(8);

function romanDoc(dropCap: ExportDropCapStyle | null): ExportDocument {
  return {
    title: 'Essai', subtitle: '', author: '', language: 'fr',
    titlePage: false, tableOfContents: false, runningHeader: false, chapterOnNewPage: true,
    labels: { tableOfContents: 'Table' },
    layout: normalizeExportSettings({}).layout,
    chapters: [{
      title: 'Un',
      blocks: [
 { kind: 'paragraph', runs: [{ text: 'Quand ' + LONG }], noIndent: true, ...(dropCap ? { dropCap } : {}) },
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
    .toEqual({ cap: { text: 'A', bold: true }, rest: [{ text: ' lui' }], look: { lines: 3 } });
});

test('Lettrine : Word, LibreOffice et ePub', async () => {
  const word = entry(await buildExportDocxBytes(romanDoc('classic')), 'word/document.xml');
  const frame = /<w:framePr[^>]*>/.exec(word)?.[0] ?? '';
  expect(frame).toContain('w:dropCap="drop"');
  expect(frame).toContain('w:lines="3"');
  expect(frame).toContain('w:wrap="around"');
  expect(word).toMatch(/<w:position w:val="-\d+"/);
  expect(word).toMatch(/<w:t[^>]*>Q<\/w:t>/);
  expect(word).toMatch(/<w:t[^>]*>uand il/);

  const odt = entry(await buildExportOdtBytes(romanDoc('classic')), 'content.xml');
  expect(odt).toContain('<style:drop-cap style:lines="3" style:length="1" style:distance="0.1cm"/></style:paragraph-properties>');
  expect(odt).toContain('Quand il');

  const options = normalizeEpubExportOptions({});
  const epub = await buildExportEpubBytes(romanDoc('classic'), options, null);
  expect(entry(epub, 'OEBPS/chapter-001.xhtml')).toContain('<span class="dropcap">Q</span>uand il');
  expect(entry(epub, 'OEBPS/style.css')).toContain('.dropcap {');

  // Reglage eteint : aucune trace.
  expect(entry(await buildExportDocxBytes(romanDoc(null)), 'word/document.xml')).not.toContain('framePr');
  expect(entry(await buildExportOdtBytes(romanDoc(null)), 'content.xml')).not.toContain('drop-cap');
  expect(entry(await buildExportEpubBytes(romanDoc(null), options, null), 'OEBPS/style.css')).not.toContain('dropcap');
});

test('Lettrine : chaque style dans Word, LibreOffice et ePub', async () => {
  for (const style of DROP_CAP_STYLES) {
    const look = DROP_CAP_LOOKS[style];
    const word = entry(await buildExportDocxBytes(romanDoc(style)), 'word/document.xml');
    const cap = /<w:p>(?:(?!<\/w:p>).)*w:dropCap="drop".*?<\/w:p>/s.exec(word)?.[0] ?? '';
    expect(cap, style).toContain('w:lines="' + look.lines + '"');
    expect(cap.includes('<w:pBdr>'), style + ' cadre').toBe(look.box !== undefined);
    expect(cap.includes('w:fill="000000"'), style + ' fond').toBe(look.box === 'fill');
    if (look.color) expect(cap, style).toContain('w:color w:val="' + look.color + '"');

    const odt = entry(await buildExportOdtBytes(romanDoc(style)), 'content.xml');
    expect(odt, style).toContain('style:lines="' + look.lines + '"');
    expect(odt.includes('fo:border='), style).toBe(look.box === 'frame');
    expect(odt.includes('fo:background-color="#000000"'), style).toBe(look.box === 'fill');
    if (look.color) expect(odt, style).toContain('fo:color="#' + look.color + '"');
    expect(odt.replace(/<[^>]+>/g, ''), style).toContain('Quand il');

    const css = entry(await buildExportEpubBytes(romanDoc(style), normalizeEpubExportOptions({}), null), 'OEBPS/style.css');
    expect(css, style).toContain('.dropcap {');
    expect(css.includes('solid currentColor'), style).toBe(look.box === 'frame');
  }
  expect(normalizeExportSettings({ content: { dropCapStyle: 'inconnu' } }).content.dropCapStyle).toBe('classic');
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
    const readLayout = () => cap.evaluate((el) => {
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
    const LABELS: Record<ExportDropCapStyle, string> = {
      classic: 'Classique (3 lignes)', small: 'Discrète (2 lignes)', large: 'Grande (4 lignes)', bold: 'Grasse',
      italic: 'Italique', color: 'Bordeaux', framed: 'Encadrée', filled: 'Blanche sur fond noir'
    };
    const select = page.locator('.export-modal').getByLabel('Style de lettrine');
    // Un defilement referme la liste : il doit etre fini avant le clic.
    await select.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    for (const style of [...DROP_CAP_STYLES].reverse()) {
      await select.click();
      await page.getByRole('option', { name: LABELS[style], exact: true }).click();
      await expect(select).toContainText(LABELS[style]);
      await page.waitForTimeout(500);
      const layout = await readLayout();
      const count = DROP_CAP_LOOKS[style].lines;
      expect(layout.lines.length, style).toBeGreaterThan(count);
      for (let i = 0; i < count; i++) {
        expect(layout.lines[i].left - layout.left, style + ' ligne ' + (i + 1)).toBeGreaterThan(layout.shift * 0.9);
      }
      expect(Math.abs(layout.lines[count].left - layout.left), style + ' ligne suivante').toBeLessThan(2);
    }
    await box.uncheck();
    await expect(cap).toHaveCount(0);
    await page.keyboard.press('Escape');

    await toggleFromToolbar(page);
    await expect.poll(() => firstLetterWidth(page)).toBeLessThan(20);
  } finally {
    await launched.close();
  }
});

/** Limites, en pixels, de ce qui est dessine d'une couleur dans une zone de l'ecran. */
async function inkBounds(page: Page, clip: { x: number; y: number; width: number; height: number }, blue: boolean) {
  const shot = (await page.screenshot({ clip, scale: 'css' })).toString('base64');
  return page.evaluate(async ({ shot, blue }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + shot;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let top = Infinity, bottom = -1;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4;
 const ink = blue ? data[i + 2] > 170 && data[i] < 90 : data[i] > 150 && data[i + 1] > 150;
        if (ink) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
      }
    }
    return { top, bottom };
  }, { shot, blue });
}

test('Lettrine : nom de fiche souligne, texte agrandi et menu stable', async () => {
  test.setTimeout(120000);
  const project = 'Essai lettrine fiche';
  const config = novelConfigChapters(project, [['Un', ['x']]], { exportSettings: { content: { dropCaps: true } } });
  const text = 'HHH '.repeat(200);
  (config.projects as Record<string, { chapters: Record<string, string> }>)[project].chapters.Un =
    '<p><span style="font-size: 19px"><span style="border-bottom: 2px solid #0040ff; color: #0040ff" id="nom">Hthos</span> ' + text + '</span></p>';
  const { page, close } = await launchApp(config);
  try {
    await openProject(page, project);
    await expect.poll(() => firstLetterWidth(page)).toBeGreaterThan(28);
    await page.waitForTimeout(400);
    const box = await page.evaluate(() => {
      const paragraph = document.querySelector('#editor p')!;
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      const first = walker.nextNode() as Text;
      const body = walker.nextNode() as Text;
      const rect = (node: Text, from: number, to: number) => {
        const range = document.createRange();
        range.setStart(node, from);
        range.setEnd(node, to);
        return range;
      };
      const cap = rect(first, 0, 1).getBoundingClientRect();
      const rest = rect(first, 1, 5).getBoundingClientRect();
      const lines: { y: number; x: number; h: number }[] = [];
      for (const r of Array.from(rect(body, 0, body.length).getClientRects())) {
        if (r.width > 100 && !lines.some((line) => Math.abs(line.y - r.top) < 4)) lines.push({ y: r.top, x: r.left, h: r.height });
      }
      return { cap: { x: cap.left, y: cap.top, right: cap.right }, rest: { x: rest.left }, lines };
    });
    // Le texte est ecarte de la lettre.
    expect(box.rest.x - box.cap.right).toBeGreaterThan(2);

    const width = Math.floor(box.cap.right - box.cap.x);
    const area = { x: box.cap.x, y: box.lines[0].y - 12, width, height: box.lines[2].y + box.lines[2].h - box.lines[0].y + 20 };
    const cap = await inkBounds(page, area, true);
    const strip = (line: number) => ({ x: box.lines[2].x + 60, y: area.y, width: 200, height: box.lines[line].y + box.lines[line].h - area.y });
    const text3 = await inkBounds(page, strip(2), false);
    // Haut et pied alignes sur le texte ; aucun trait sous la lettre.
    expect(Math.abs(cap.top - text3.top), JSON.stringify({ cap, text3 })).toBeLessThanOrEqual(2);
    expect(Math.abs(cap.bottom - text3.bottom), JSON.stringify({ cap, text3 })).toBeLessThanOrEqual(2);
    // Le trait de la premiere ligne ne coupe pas le H entre ses deux jambes.
    const gap = await inkBounds(page, { x: box.cap.x + width * 0.4, y: area.y, width: width * 0.2, height: area.height }, true);
    expect(gap.bottom - gap.top, 'barre du H seulement').toBeLessThan(14);

    // Survol de l'interrupteur : ni deplacement ni changement de taille.
    await page.locator('.toolbar').getByText('Caractères ▾').click();
    const toggle = page.locator('.dropcap-toggle');
    const label = toggle.locator('.dropcap-toggle-box');
    await page.waitForTimeout(600); // ouverture animee du menu
    const before = [await toggle.boundingBox(), await label.boundingBox()];
    await toggle.hover();
    await page.waitForTimeout(300);
    expect([await toggle.boundingBox(), await label.boundingBox()]).toEqual(before);
  } finally {
    await close();
  }
});
