// tests/e2e/exposants-export.spec.ts
// Lot H2 : les exposants (balise sup) sont gardes a l export.
// Word : w:vertAlign superscript ; LibreOffice : text-position super ;
// ePub et Markdown : balise sup ; texte brut : texte garde, sans balise.
// Les fenetres systeme sont remplacees ; les fichiers sont crees dans un
// dossier temporaire, supprime a la fin du test.

import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as zlib from 'zlib';
import { launchApp } from './app';
import { openProject } from './projet';

type Launched = Awaited<ReturnType<typeof launchApp>>;
type AppPage = Launched['page'];

const PROJECT = 'Essai exposants';
const FIRST = 'Le XIX<sup>e</sup> siecle commence.';
const SECOND = 'Rendez-vous le 1<sup>er</sup> mai.';

// Position de chaque format dans la liste de la fenetre d export.
const FORMATS = {
  docx: { index: 1, label: 'Word (.docx)' },
  odt: { index: 2, label: 'OpenDocument (.odt)' },
  epub: { index: 3, label: 'ePub (.epub)' },
  txt: { index: 4, label: 'Texte brut (.txt)' },
  md: { index: 5, label: 'Markdown (.md)' }
};
type FormatKey = keyof typeof FORMATS;

// Roman d un chapitre avec deux exposants, reglages d export simples.
function supConfig(name: string): Record<string, unknown> {
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [name]: {
        projectType: 'novel',
        chapters: { 'Chapitre 1': '<p>' + FIRST + '</p><p>' + SECOND + '</p>' },
        world: {},
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [],
        wbTimeline: [],
        writingSessions: [],
        goals: [],
        exportSettings: {
          format: 'txt',
          template: 'manuscript',
          titlePage: { enabled: false },
          runningHeader: false,
          content: {
            tableOfContents: false,
            sceneSeparators: true,
            sceneSeparator: 'spaced-stars',
            fixTypography: false, dropCaps: false, dropCapStyle: 'classic'
          }
        }
      }
    },
    uiState: {
      [name]: {
        openTabs: [{ name: 'Chapitre 1', type: 'chapter' }],
        activeTab: 'Chapitre 1',
        activeType: 'chapter'
      }
    }
  };
}

// Lit une archive ZIP (docx, odt, epub) : nom -> contenu decompresse.
function readZip(file: string): Map<string, Buffer> {
  const data = fs.readFileSync(file);
  const entries = new Map<string, Buffer>();
  let end = -1;
  for (let i = data.length - 22; i >= 0; i--) {
    if (data.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('Archive ZIP illisible : ' + file);
  const count = data.readUInt16LE(end + 10);
  let offset = data.readUInt32LE(end + 16);
  for (let n = 0; n < count; n++) {
    if (data.readUInt32LE(offset) !== 0x02014b50) throw new Error('Repertoire ZIP invalide : ' + file);
    const method = data.readUInt16LE(offset + 10);
    const size = data.readUInt32LE(offset + 20);
    const nameLength = data.readUInt16LE(offset + 28);
    const extraLength = data.readUInt16LE(offset + 30);
    const commentLength = data.readUInt16LE(offset + 32);
    const local = data.readUInt32LE(offset + 42);
    const name = data.toString('utf8', offset + 46, offset + 46 + nameLength);
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const raw = data.subarray(start, start + size);
    entries.set(name, method === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function entryText(entries: Map<string, Buffer>, name: string): string {
  const content = entries.get(name);
  if (!content) {
    throw new Error('Fichier ' + name + ' absent de l archive (contenu : ' + Array.from(entries.keys()).join(', ') + ')');
  }
  return content.toString('utf8');
}

function countOf(text: string, piece: string): number {
  return text.split(piece).length - 1;
}

// Attend le message d information, le ferme (Echap) et renvoie son texte.
async function readInfo(page: AppPage): Promise<string> {
  const info = page.locator('#infoModalMessage');
  await expect(info).toBeVisible({ timeout: 120000 });
  const message = (await info.textContent()) || '';
  await page.keyboard.press('Escape');
  await expect(info).toBeHidden();
  return message;
}

// Exporte le projet ouvert par la fenetre d export, vers le fichier indique.
async function exportTo(launched: Launched, format: FormatKey, target: string): Promise<void> {
  await launched.app.evaluate(({ dialog }, filePath) => {
    const replaced = dialog as unknown as Record<string, unknown>;
    replaced.showSaveDialog = async () => ({ canceled: false, filePath });
  }, target);
  const page = launched.page;
  await page.locator('#btnExportMenu').click();
  await page.locator('.dropdown-menu').getByText('Exporter le document').click();
  const panel = page.locator('.export-modal');
  await expect(panel).toBeVisible();
  const choice = FORMATS[format];
  const select = panel.locator('[aria-label="Format de fichier"]').first();
  await select.click();
  await page.keyboard.press('Home');
  for (let step = 0; step < choice.index; step++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toContainText(choice.label);
  await page.locator('.export-confirm').click();
  const message = await readInfo(page);
  expect(message, 'message apres export ' + format).not.toMatch(/rreur|rror|chec/i);
  expect(fs.existsSync(target), 'fichier ' + format + ' cree').toBe(true);
  expect(fs.statSync(target).size, 'fichier ' + format + ' non vide').toBeGreaterThan(0);
}

test('exposants gardes a l export : Word, LibreOffice, ePub, Markdown et texte', async () => {
  test.setTimeout(300000);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-e2e-sup-'));
  const launched = await launchApp(supConfig(PROJECT));
  try {
    await openProject(launched.page, PROJECT);

    const docxFile = path.join(dir, 'essai.docx');
    await exportTo(launched, 'docx', docxFile);
    const documentXml = entryText(readZip(docxFile), 'word/document.xml');
    expect(documentXml, 'texte Word').toContain('Le XIX');
    expect(documentXml, 'texte Word').toContain('Rendez-vous le 1');
    expect(countOf(documentXml, 'w:val="superscript"'), 'exposants Word').toBeGreaterThanOrEqual(2);

    const odtFile = path.join(dir, 'essai.odt');
    await exportTo(launched, 'odt', odtFile);
    const odtEntries = readZip(odtFile);
    const contentXml = entryText(odtEntries, 'content.xml');
    const stylesXml = odtEntries.has('styles.xml') ? entryText(odtEntries, 'styles.xml') : '';
    expect(contentXml, 'texte ODT').toContain('Le XIX');
    expect(contentXml + stylesXml, 'style exposant ODT').toContain('text-position="super');

    const epubFile = path.join(dir, 'essai.epub');
    await exportTo(launched, 'epub', epubFile);
    let pages = '';
    for (const [name, content] of readZip(epubFile)) {
      if (name.endsWith('.xhtml') || name.endsWith('.html')) pages += content.toString('utf8');
    }
    expect(pages, 'exposant ePub').toContain('XIX<sup>e</sup>');
    expect(pages, 'exposant ePub').toContain('1<sup>er</sup>');

    const mdFile = path.join(dir, 'essai.md');
    await exportTo(launched, 'md', mdFile);
    const markdown = fs.readFileSync(mdFile, 'utf8');
    expect(markdown, 'exposant Markdown').toContain('XIX<sup>e</sup>');
    expect(markdown, 'exposant Markdown').toContain('1<sup>er</sup>');

    const txtFile = path.join(dir, 'essai.txt');
    await exportTo(launched, 'txt', txtFile);
    const raw = fs.readFileSync(txtFile, 'utf8');
    expect(raw, 'texte brut').toContain('Le XIXe siecle commence.');
    expect(raw, 'texte brut').toContain('Rendez-vous le 1er mai.');
    expect(raw.includes('<sup>'), 'pas de balise en texte brut').toBe(false);
  } finally {
    await launched.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
