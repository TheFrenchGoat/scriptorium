import { test, expect } from '@playwright/test';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

/* Verifie le module de compression ZIP (EPUB, ODT) construit dans dist/main :
   chaque fichier doit se relire a l identique, avec des CRC corrects. */

interface EntreeZip {
  name: string;
  data: Buffer | string;
  store?: boolean;
}

interface ModuleZip {
  buildZip: (entries: readonly EntreeZip[], date?: Date) => Promise<Buffer>;
}

interface EntreeLue {
  nom: string;
  methode: number;
  drapeaux: number;
  crc: number;
  crcLocal: number;
  tailleCompressee: number;
  tailleOriginale: number;
  donnees: Buffer;
}

function chargerModuleZip(): ModuleZip {
  const charger = createRequire(path.resolve(process.cwd(), 'package.json'));
  return charger('./dist/main/zip-writer.js') as ModuleZip;
}

function donneesBinaires(taille: number): Buffer {
  const resultat = Buffer.alloc(taille);
  let graine = 12345;
  for (let i = 0; i < taille; i += 1) {
    graine = (Math.imul(graine, 1103515245) + 12345) >>> 0;
    resultat[i] = graine >>> 24;
  }
  return resultat;
}

function lireArchive(archive: Buffer): EntreeLue[] {
  let fin = -1;
  for (let i = archive.length - 22; i >= 0; i -= 1) {
    if (archive.readUInt32LE(i) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  expect(fin, 'fin du repertoire central').toBeGreaterThanOrEqual(0);
  const nombre = archive.readUInt16LE(fin + 10);
  const tailleRepertoire = archive.readUInt32LE(fin + 12);
  const debutRepertoire = archive.readUInt32LE(fin + 16);
  expect(debutRepertoire + tailleRepertoire).toBe(fin);
  const entrees: EntreeLue[] = [];
  let position = debutRepertoire;
  for (let n = 0; n < nombre; n += 1) {
    expect(archive.readUInt32LE(position)).toBe(0x02014b50);
    const drapeaux = archive.readUInt16LE(position + 8);
    const methode = archive.readUInt16LE(position + 10);
    const crc = archive.readUInt32LE(position + 16);
    const tailleCompressee = archive.readUInt32LE(position + 20);
    const tailleOriginale = archive.readUInt32LE(position + 24);
    const longueurNom = archive.readUInt16LE(position + 28);
    const longueurExtra = archive.readUInt16LE(position + 30);
    const longueurCommentaire = archive.readUInt16LE(position + 32);
    const debutLocal = archive.readUInt32LE(position + 42);
    const nom = archive.toString('utf8', position + 46, position + 46 + longueurNom);
    expect(archive.readUInt32LE(debutLocal)).toBe(0x04034b50);
    const crcLocal = archive.readUInt32LE(debutLocal + 14);
    const longueurNomLocal = archive.readUInt16LE(debutLocal + 26);
    const longueurExtraLocal = archive.readUInt16LE(debutLocal + 28);
    const debutDonnees = debutLocal + 30 + longueurNomLocal + longueurExtraLocal;
    const brut = archive.subarray(debutDonnees, debutDonnees + tailleCompressee);
    expect(brut.length).toBe(tailleCompressee);
    const donnees = methode === 8 ? zlib.inflateRawSync(brut) : Buffer.from(brut);
    entrees.push({ nom, methode, drapeaux, crc, crcLocal, tailleCompressee, tailleOriginale, donnees });
    position += 46 + longueurNom + longueurExtra + longueurCommentaire;
  }
  return entrees;
}

test('archive ZIP : contenu, CRC et compression', async () => {
  const { buildZip } = chargerModuleZip();
  const e = String.fromCharCode(233);
  const oe = String.fromCharCode(339);
  const tiret = String.fromCharCode(8212);
  const nomAccentue = 'Text/chapitre-' + e + 't' + e + '.xhtml';
  const texteAccentue = 'Caf' + e + ' ' + tiret + ' c' + oe + 'ur ' + String.fromCodePoint(0x1f600);
  const grosTexte = 'Il etait une fois un long chapitre. '.repeat(40000);
  const date = new Date(2026, 10, 24, 12, 30, 0);
  const sources: EntreeZip[] = [
    { name: 'mimetype', data: 'application/epub+zip', store: true },
    { name: 'vide.txt', data: '' },
    { name: nomAccentue, data: texteAccentue },
    { name: 'gros.txt', data: grosTexte },
    { name: 'image.bin', data: donneesBinaires(70000) },
    { name: 'stocke.bin', data: Buffer.from([0, 1, 2, 255]), store: true },
  ];

  const archive = await buildZip(sources, date);
  const entrees = lireArchive(archive);
  expect(entrees.map((x) => x.nom)).toEqual(sources.map((x) => x.name));
  expect(entrees[0].methode).toBe(0);

  for (let i = 0; i < sources.length; i += 1) {
    const source = sources[i];
    const lue = entrees[i];
    const attendu = typeof source.data === 'string' ? Buffer.from(source.data, 'utf8') : source.data;
    expect(lue.donnees.equals(attendu), source.name).toBe(true);
    expect(lue.tailleOriginale, source.name).toBe(attendu.length);
    expect(lue.crc, source.name).toBe(zlib.crc32(attendu) >>> 0);
    if ((lue.drapeaux & 0x0008) === 0) {
      expect(lue.crcLocal, source.name).toBe(lue.crc);
    }
    expect(lue.methode, source.name).toBe(source.store === true ? 0 : 8);
    const nonAscii = /[^ -~]/.test(source.name);
    expect((lue.drapeaux & 0x0800) !== 0, source.name).toBe(nonAscii);
  }
  expect(entrees[3].tailleCompressee).toBeLessThan(grosTexte.length / 10);

  const archives = await Promise.all([1, 2, 3, 4].map(() => buildZip(sources, date)));
  for (const autre of archives) {
    expect(autre.equals(archive)).toBe(true);
  }

  const archiveVide = await buildZip([], date);
  expect(lireArchive(archiveVide)).toEqual([]);
});
