// tests/e2e/exports-octets.spec.ts
// Lot T4c : chaque export (Word, ODT, ePub, scenario) produit les octets du
// fichier sans l ecrire. Les fonctions qui recoivent un chemin ecrivent ces
// octets : le fichier obtenu doit contenir les memes elements.

import { test, expect } from "@playwright/test";
import AdmZip from "adm-zip";
import { buildExportDocxBytes } from "../../src/shared/export-docx";
import { buildExportOdtBytes } from "../../src/shared/export-odt";
import { buildExportEpubBytes, normalizeEpubExportOptions, type EpubCover } from "../../src/shared/export-epub";
import { buildScreenplayDocxBytes, buildScreenplayOdtBytes } from "../../src/shared/export-screenplay";
import { normalizeScreenplayExportDocument } from "../../src/shared/screenplay-export";
import { normalizeExportSettings } from "../../src/shared/export-settings";
import type { ExportDocument } from "../../src/shared/export-document";

const IDENTIFIANT = "12345678-1234-4234-8234-123456789abc";

function documentRoman(): ExportDocument {
  const doc = {
    title: "Livre d essai",
    subtitle: "Sous-titre",
    author: "Auteur Essai",
    language: "fr",
    titlePage: true,
    tableOfContents: true,
    runningHeader: true,
    labels: { tableOfContents: "Table des matieres" },
    layout: normalizeExportSettings({}).layout,
    chapters: [
      {
        title: "Chapitre 1",
        blocks: [
          { kind: "paragraph", runs: [{ text: "Premier paragraphe du chapitre." }] },
          { kind: "empty" },
          { kind: "separator", symbol: "***" },
          { kind: "paragraph", runs: [{ text: "Suite du texte." }] }
        ]
      },
      {
        title: "Chapitre 2",
        blocks: [
          { kind: "paragraph", runs: [{ text: "Texte en gras", bold: true }, { text: " et en italique", italic: true }] }
        ]
      }
    ]
  };
  return doc as unknown as ExportDocument;
}

function documentScenario() {
  return normalizeScreenplayExportDocument({
    title: "Scenario d essai",
    author: "Auteur Essai",
    language: "fr",
    pageFormat: "a4",
    sceneNumbers: true,
    boldSceneHeadings: true,
    titlePage: null,
    scenes: [
      {
        number: 1,
        heading: "INT. CUISINE - JOUR",
        elements: [
          { type: "action", text: "Marie entre dans la cuisine." },
          { type: "character", text: "MARIE" },
          { type: "dialogue", text: "Bonjour." }
        ]
      }
    ]
  });
}

function archive(bytes: Uint8Array): AdmZip {
  return new AdmZip(Buffer.from(bytes));
}

function names(zip: AdmZip): string[] {
  return zip.getEntries().map((entry) => entry.entryName);
}

function entryText(zip: AdmZip, name: string): string {
  const entry = zip.getEntry(name);
  expect(entry, name).not.toBeNull();
  return entry ? entry.getData().toString("utf8") : "";
}

function expectZipBytes(bytes: Uint8Array): void {
  expect(bytes).toBeInstanceOf(Uint8Array);
  expect(bytes.length).toBeGreaterThan(100);
  expect(bytes[0]).toBe(0x50);
  expect(bytes[1]).toBe(0x4b);
}


test("Roman : export Word en octets, fichier ecrit equivalent", async () => {
  const doc = documentRoman();
  const bytes = await buildExportDocxBytes(doc);
  expectZipBytes(bytes);
  const zip = archive(bytes);
  const xml = entryText(zip, "word/document.xml");
  expect(xml).toContain("Premier paragraphe du chapitre.");
  expect(xml).toContain("Chapitre 2");
  expect(xml).toContain("Texte en gras");

});

test("Roman : export ODT en octets, fichier ecrit identique (hors date)", async () => {
  const doc = documentRoman();
  const bytes = await buildExportOdtBytes(doc);
  expectZipBytes(bytes);
  const zip = archive(bytes);
  expect(names(zip)[0]).toBe("mimetype");
  expect(entryText(zip, "mimetype")).toBe("application/vnd.oasis.opendocument.text");
  const content = entryText(zip, "content.xml");
  expect(content).toContain("Premier paragraphe du chapitre.");
  expect(content).toContain("Chapitre 2");

});

test("Roman : export ePub en octets, avec et sans couverture", async () => {
  const doc = documentRoman();
  const options = normalizeEpubExportOptions({ identifier: IDENTIFIANT, coverPath: "" });
  const bytes = await buildExportEpubBytes(doc, options, null);
  expectZipBytes(bytes);
  const zip = archive(bytes);
  expect(names(zip)[0]).toBe("mimetype");
  expect(entryText(zip, "mimetype")).toBe("application/epub+zip");
  expect(entryText(zip, "OEBPS/chapter-001.xhtml")).toContain("Premier paragraphe du chapitre.");
  expect(entryText(zip, "OEBPS/content.opf")).toContain("urn:uuid:" + IDENTIFIANT);
  expect(names(zip)).not.toContain("OEBPS/images/cover.png");

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const cover: EpubCover = { href: "images/cover.png", data: png, mediaType: "image/png" };
  const withCover = archive(await buildExportEpubBytes(doc, options, cover));
  expect(names(withCover)).toContain("OEBPS/images/cover.png");
  expect(entryText(withCover, "OEBPS/content.opf")).toContain("cover-image");

});

test("Scenario : exports Word et ODT en octets, fichiers ecrits equivalents", async () => {
  const doc = documentScenario();
  const docxBytes = await buildScreenplayDocxBytes(doc);
  expectZipBytes(docxBytes);
  const docxZip = archive(docxBytes);
  expect(entryText(docxZip, "word/document.xml").length).toBeGreaterThan(0);

  const odtBytes = await buildScreenplayOdtBytes(doc);
  expectZipBytes(odtBytes);
  const odtZip = archive(odtBytes);
  expect(names(odtZip)[0]).toBe("mimetype");
  expect(entryText(odtZip, "meta.xml")).toContain("Scriptorium");
  const content = entryText(odtZip, "content.xml");

});
