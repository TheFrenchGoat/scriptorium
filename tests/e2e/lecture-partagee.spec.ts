// tests/e2e/lecture-partagee.spec.ts
// Lot T4b : lecture des fichiers importes sans Node.js (src/shared).
// - decodeTextBytes donne le meme texte que l ancienne lecture avec Buffer ;
// - readZipArchive lit les memes fichiers qu adm-zip et refuse les archives abimees ;
// - les importeurs acceptent les octets du fichier (meme resultat que par le chemin).

import { test, expect } from '@playwright/test';
import AdmZip from 'adm-zip';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeTextBytes, decodeUtf8 } from '../../src/shared/text-decode';
import { inflateRawWeb, readZipArchive, zipCrc32 } from '../../src/shared/zip-read';
import { importDocxBytes, importDocxProject } from '../../src/main/docx-importer';
import { importOdtBytes, importOdtProject } from '../../src/main/odt-importer';
import { importTextBytes, importTextProject } from '../../src/main/text-importer';
import { importFountainBytes } from '../../src/main/fountain-importer';
import { mainMessage } from '../../src/main/main-texts';

const REPLACEMENT = String.fromCharCode(0xfffd);
const E_ACUTE = String.fromCharCode(0xe9);

const OLD_WINDOWS_1252_HIGH = [
  0x20ac, 0x0081, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021,
  0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x008d, 0x017d, 0x008f,
  0x0090, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x009d, 0x017e, 0x0178
];

// Ancienne lecture (avant le lot T4b), recopiee pour comparaison.
function oldDecodeWindows1252(buffer: Buffer): string {
  const parts: string[] = [];
  let codes: number[] = [];

  for (let index = 0; index < buffer.length; index++) {
    const byte = buffer[index] ?? 0;
    codes.push(byte >= 0x80 && byte <= 0x9f ? OLD_WINDOWS_1252_HIGH[byte - 0x80] ?? byte : byte);

    if (codes.length >= 8192) {
      parts.push(String.fromCharCode(...codes));
      codes = [];
    }
  }

  parts.push(String.fromCharCode(...codes));
  return parts.join('');
}

function oldDecodeTextFile(buffer: Buffer): string {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.subarray(3).toString('utf8');
  }

  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return buffer.subarray(2).toString('utf16le');
  }

  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    const evenLength = (buffer.length - 2) - ((buffer.length - 2) % 2);
    return Buffer.from(buffer.subarray(2, 2 + evenLength)).swap16().toString('utf16le');
  }

  const utf8 = buffer.toString('utf8');

  if (!utf8.includes(REPLACEMENT) || Buffer.from(utf8, 'utf8').equals(buffer)) {
    return utf8;
  }

  return oldDecodeWindows1252(buffer);
}

function bytesOf(values: number[]): Buffer {
  return Buffer.from(values);
}

function samples(): Buffer[] {
  const bom = bytesOf([0xef, 0xbb, 0xbf]);
  const list: Buffer[] = [
    Buffer.alloc(0),
    Buffer.from('Chapitre 1', 'utf8'),
    Buffer.from('Caf' + E_ACUTE + ' au lait', 'utf8'),
    Buffer.concat([bom, Buffer.from('Caf' + E_ACUTE, 'utf8')]),
    Buffer.concat([bom, bom, Buffer.from('double', 'utf8')]),
    Buffer.concat([bom, bytesOf([0x61, 0xe9, 0x62])]),
    Buffer.concat([bytesOf([0xff, 0xfe]), Buffer.from('Caf' + E_ACUTE, 'utf16le')]),
    Buffer.concat([bytesOf([0xff, 0xfe]), Buffer.from('impair', 'utf16le'), bytesOf([0x41])]),
    bytesOf([0xff, 0xfe, 0x00, 0xd8, 0x41, 0x00]),
    Buffer.concat([bytesOf([0xfe, 0xff]), Buffer.from('Caf' + E_ACUTE, 'utf16le').swap16()]),
    bytesOf([0xfe, 0xff, 0x00, 0x41, 0x00]),
    bytesOf([0x63, 0x61, 0x66, 0xe9, 0x80, 0x9d, 0x81]),
    Buffer.from('a' + REPLACEMENT + 'b', 'utf8'),
    bytesOf([0xed, 0xa0, 0x80]),
    bytesOf([0xc0, 0xaf, 0x41]),
    bytesOf([0xe2, 0x82])
  ];

  // Gros fichiers : passage des paquets de 8192 caracteres.
  const big1252: number[] = [];

  for (let index = 0; index < 20000; index++) {
    big1252.push(index % 256 === 0 ? 0xe9 : (index % 200) + 32);
  }

  list.push(bytesOf(big1252));

  const bigUtf16: number[] = [0xff, 0xfe];

  for (let index = 0; index < 20001; index++) {
    bigUtf16.push(index % 251, (index * 7) % 256);
  }

  list.push(bytesOf(bigUtf16));
  return list;
}

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-t4b-'));
}

function wordParagraph(text: string): string {
  return '<w:p><w:r><w:t>' + text + '</w:t></w:r></w:p>';
}

function odtParagraph(text: string): string {
  return '<text:p>' + text + '</text:p>';
}

const PARAGRAPHS = ['Chapitre 1', 'Texte un.', 'Chapitre 2', 'Texte deux.'];

const WORD_XML =
  '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
  PARAGRAPHS.map(wordParagraph).join('') +
  '</w:body></w:document>';

const ODT_XML =
  '<office:document-content><office:body><office:text>' +
  PARAGRAPHS.map(odtParagraph).join('') +
  '</office:text></office:body></office:document-content>';

test('Lecture des textes : meme resultat que l ancienne lecture avec Buffer', () => {
  samples().forEach((sample, index) => {
    expect(decodeTextBytes(new Uint8Array(sample)), 'exemple ' + index).toBe(oldDecodeTextFile(sample));
  });

  const withBom = Buffer.concat([bytesOf([0xef, 0xbb, 0xbf]), Buffer.from('<a/>', 'utf8')]);
  expect(decodeUtf8(new Uint8Array(withBom))).toBe(withBom.toString('utf-8'));
});

test('Lecture des archives ZIP : memes fichiers qu adm-zip, archives abimees refusees', async () => {
  const long = 'Il etait une fois. '.repeat(5000);
  const random: number[] = [];
  let seed = 7;

  for (let index = 0; index < 5000; index++) {
    seed = (seed * 75 + 74) % 65537;
    random.push(seed % 256);
  }

  const zip = new AdmZip();
  zip.addFile('content.xml', Buffer.from('<office:document-content/>', 'utf8'));
  zip.addFile('word/document.xml', Buffer.from(long, 'utf8'));
  zip.addFile('Pictures/vide.txt', Buffer.alloc(0));
  zip.addFile('alea.bin', Buffer.from(random));

  const bytes = new Uint8Array(zip.toBuffer());
  const archive = readZipArchive(bytes);
  const expectedNames = zip.getEntries().map((entry) => entry.entryName);

  expect([...archive.names].sort()).toEqual([...expectedNames].sort());

  for (const entry of zip.getEntries()) {
    const data = await archive.read(entry.entryName);
    expect(Buffer.from(data).equals(entry.getData()), entry.entryName).toBe(true);
  }

  expect(archive.has('content.xml')).toBe(true);
  expect(archive.has('absent.xml')).toBe(false);
  await expect(archive.read('absent.xml')).rejects.toThrow();

  // Somme de controle de reference et decompression du navigateur.
  expect(zipCrc32(Buffer.from('123456789', 'utf8'))).toBe(0xcbf43926);
  const packed = zlib.deflateRawSync(Buffer.from(long, 'utf8'));
  expect(Buffer.from(await inflateRawWeb(new Uint8Array(packed))).toString('utf8')).toBe(long);

  // Archives abimees.
  expect(() => readZipArchive(new Uint8Array([1, 2, 3]))).toThrow();
  expect(() => readZipArchive(bytes.subarray(0, bytes.length - 10))).toThrow();

  const damaged = bytes.slice();
  const view = new DataView(damaged.buffer);
  const directory = view.getUint32(damaged.length - 22 + 16, true);
  damaged[directory + 16] = (damaged[directory + 16] ?? 0) ^ 0xff;
  const damagedArchive = readZipArchive(damaged);
  await expect(damagedArchive.read(damagedArchive.names[0] ?? '')).rejects.toThrow();
});

test('Imports DOCX et ODT a partir des octets du fichier', async () => {
  const folder = tempDir();

  try {
    const docx = new AdmZip();
    docx.addFile('word/document.xml', Buffer.from(WORD_XML, 'utf8'));
    const docxBytes = docx.toBuffer();
    const docxPath = path.join(folder, 'Mon livre.docx');
    fs.writeFileSync(docxPath, docxBytes);

    const docxResult = await importDocxBytes(new Uint8Array(docxBytes), docxPath);
    const docxChapters = (docxResult.projectData.chapters ?? {}) as Record<string, string>;
    expect(Object.keys(docxChapters)).toEqual(['Chapitre 1', 'Chapitre 2']);
    expect(docxChapters['Chapitre 1'] ?? '').toContain('Texte un.');
    expect(docxResult.projectName).toBe('Mon livre');
    expect(await importDocxProject(docxPath)).toEqual(docxResult);

    const odt = new AdmZip();
    odt.addFile('content.xml', Buffer.from(ODT_XML, 'utf8'));
    const odtBytes = odt.toBuffer();
    const odtPath = path.join(folder, 'Mon livre.odt');
    fs.writeFileSync(odtPath, odtBytes);

    const odtResult = await importOdtBytes(new Uint8Array(odtBytes), odtPath);
    const odtChapters = (odtResult.projectData.chapters ?? {}) as Record<string, string>;
    expect(Object.keys(odtChapters)).toEqual(['Chapitre 1', 'Chapitre 2']);
    expect(odtChapters['Chapitre 2'] ?? '').toContain('Texte deux.');
    expect(odtResult.projectName).toBe('Mon livre');
    expect(await importOdtProject(odtPath)).toEqual(odtResult);

    // Erreurs : memes messages qu avant.
    const other = new AdmZip();
    other.addFile('autre.xml', Buffer.from('<a/>', 'utf8'));
    const otherBytes = new Uint8Array(other.toBuffer());

    await expect(importDocxBytes(new Uint8Array([1, 2, 3]), 'x.docx')).rejects.toThrow(mainMessage('importDocxOpenFailed'));
    await expect(importDocxBytes(otherBytes, 'x.docx')).rejects.toThrow(mainMessage('importDocxMissingDocument'));
    await expect(importOdtBytes(new Uint8Array([1, 2, 3]), 'x.odt')).rejects.toThrow(mainMessage('importOdtOpenFailed'));
    await expect(importOdtBytes(otherBytes, 'x.odt')).rejects.toThrow(mainMessage('importOdtMissingContent'));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('Imports texte, Markdown et Fountain a partir des octets du fichier', async () => {
  const folder = tempDir();

  try {
    const crlf = String.fromCharCode(13, 10);
    const lf = String.fromCharCode(10);

    // Texte en Windows-1252 (latin1 pour ces caracteres).
    const text = ['Chapitre 1', '', 'Caf' + E_ACUTE + '.', '', 'Chapitre 2', '', 'Fin.'].join(crlf);
    const textBytes = Buffer.from(text, 'latin1');
    const textPath = path.join(folder, 'essai.txt');
    fs.writeFileSync(textPath, textBytes);

    const textResult = await importTextBytes(new Uint8Array(textBytes), textPath);
    const textChapters = (textResult.projectData.chapters ?? {}) as Record<string, string>;
    expect(Object.keys(textChapters)).toEqual(['Chapitre 1', 'Chapitre 2']);
    expect(textChapters['Chapitre 1'] ?? '').toContain('Caf' + E_ACUTE);
    expect(textResult.format).toBe('txt');
    expect(await importTextProject(textPath)).toEqual(textResult);

    const markdown = ['# Chapitre 1', '', 'Un **mot**.', '', '# Chapitre 2', '', 'Fin.'].join(lf);
    const markdownResult = await importTextBytes(new Uint8Array(Buffer.from(markdown, 'utf8')), 'essai.md');
    const markdownChapters = (markdownResult.projectData.chapters ?? {}) as Record<string, string>;
    expect(markdownResult.format).toBe('md');
    expect(Object.keys(markdownChapters)).toEqual(['Chapitre 1', 'Chapitre 2']);

    await expect(importTextBytes(new Uint8Array(0), 'vide.txt')).rejects.toThrow(mainMessage('importFileEmpty'));
    await expect(importTextBytes(new Uint8Array([65]), 'image.png')).rejects.toThrow(mainMessage('importNotTextFile'));

    // Scenario Fountain.
    const fountain = ['INT. MAISON - JOUR', '', 'Marie entre.', ''].join(lf);
    const screenplay = await importFountainBytes(
      new Uint8Array(Buffer.from(fountain, 'utf8')),
      path.join(folder, 'essai.fountain')
    );
    expect(screenplay.projectName).toBe('essai');
    const data = screenplay.projectData.screenplay as { scenes: unknown[] };
    expect(data.scenes.length).toBeGreaterThan(0);
    expect(JSON.stringify(data)).toContain('Marie entre.');
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});
