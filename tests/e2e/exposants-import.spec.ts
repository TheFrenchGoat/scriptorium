// tests/e2e/exposants-import.spec.ts
// Lot F2b2 : les exposants des fichiers Word (w:vertAlign) et LibreOffice
// (style:text-position) deviennent de vraies balises sup a l import.
// Fonctions pures : l application n est pas lancee, aucun vrai projet touche.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { test, expect } from '@playwright/test';
import { importDocxBytes } from '../../src/shared/docx-importer';
import { importOdtBytes } from '../../src/shared/odt-importer';

const INTRO = 'Ceci est un texte ordinaire pour le test des exposants, sans aucun titre.';

function makeTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-exposants-'));
}

function writeZip(dir: string, fileName: string, entryName: string, content: string): string {
  const zip = new AdmZip();
  zip.addFile(entryName, Buffer.from(content, 'utf-8'));
  const filePath = path.join(dir, fileName);
  zip.writeZip(filePath);
  return filePath;
}

// Projet importe en texte, sans les span de mise en forme.
function flatten(value: unknown): string {
  return JSON.stringify(value).replace(new RegExp('</?span[^>]*>', 'g'), '');
}

function countSup(flat: string): number {
  return flat.split('<sup>').length - 1;
}

function docxRun(text: string, vertAlign?: string): string {
  const props = vertAlign ? '<w:rPr><w:vertAlign w:val="' + vertAlign + '"/></w:rPr>' : '';
  return '<w:r>' + props + '<w:t xml:space="preserve">' + text + '</w:t></w:r>';
}

function odtSpan(styleName: string, text: string): string {
  return '<text:span text:style-name="' + styleName + '">' + text + '</text:span>';
}

function odtTextStyle(styleName: string, position: string): string {
  return '<style:style style:name="' + styleName + '" style:family="text">' +
    '<style:text-properties style:text-position="' + position + '"/></style:style>';
}

test('exposants importes depuis un fichier Word', async () => {
  const dir = makeTempDir();
  try {
    const documentXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      '<w:p>' + docxRun(INTRO) + '</w:p>' +
      '<w:p>' + docxRun('Le XIX') + docxRun('e', 'superscript') + docxRun(' siecle commence.') + '</w:p>' +
      '<w:p>' + docxRun('Le 1') + docxRun('e', 'superscript') + docxRun('r', 'superscript') + docxRun(' mai.') + '</w:p>' +
      '<w:p>' + docxRun('H') + docxRun('2', 'subscript') + docxRun('O et 3') + docxRun('4', 'baseline') + '</w:p>' +
      '</w:body></w:document>';
    const filePath = writeZip(dir, 'exposants.docx', 'word/document.xml', documentXml);
    const flat = flatten(await importDocxBytes(new Uint8Array(fs.readFileSync(filePath)), filePath));
    expect(flat).toContain('Le XIX<sup>e</sup> siecle commence.');
    expect(flat).toContain('Le 1<sup>er</sup> mai.');
    expect(flat).toContain('H2O et 34');
    expect(countSup(flat)).toBe(2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('exposants importes depuis un fichier LibreOffice', async () => {
  const dir = makeTempDir();
  try {
    const contentXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<office:document-content' +
      ' xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"' +
      ' xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"' +
      ' xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"' +
      ' office:version="1.3">' +
      '<office:automatic-styles>' +
      odtTextStyle('T1', 'super 58%') +
      odtTextStyle('T2', '33% 58%') +
      odtTextStyle('T3', 'sub 58%') +
      odtTextStyle('T4', '0% 100%') +
      '</office:automatic-styles>' +
      '<office:body><office:text>' +
      '<text:p>' + INTRO + '</text:p>' +
      '<text:p>Le XIX' + odtSpan('T1', 'e') + ' siecle commence.</text:p>' +
      '<text:p>Le 1' + odtSpan('T2', 'er') + ' mai.</text:p>' +
      '<text:p>H' + odtSpan('T3', '2') + 'O et 3' + odtSpan('T4', '4') + '</text:p>' +
      '</office:text></office:body></office:document-content>';
    const filePath = writeZip(dir, 'exposants.odt', 'content.xml', contentXml);
    const flat = flatten(await importOdtBytes(new Uint8Array(fs.readFileSync(filePath)), filePath));
    expect(flat).toContain('Le XIX<sup>e</sup> siecle commence.');
    expect(flat).toContain('Le 1<sup>er</sup> mai.');
    expect(flat).toContain('H2O et 34');
    expect(countSup(flat)).toBe(2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
