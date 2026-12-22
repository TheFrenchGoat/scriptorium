// tests/e2e/partage-t4e.spec.ts
// Lot T4e : importeurs et exporteurs utilisables sans Node.js.
import { test, expect } from "@playwright/test";
import { buildZipWeb } from "../../src/shared/zip-web";
import { readZipArchive } from "../../src/shared/zip-read";
import { decodeUtf8 } from "../../src/shared/text-decode";
import { importTextBytes } from "../../src/shared/text-importer";
import { importDocxBytes } from "../../src/shared/docx-importer";
import { importDocxBytes as ancienDocx } from "../../src/main/docx-importer";
import { buildExportOdtBytes } from "../../src/shared/export-odt";
import { buildExportOdtBytes as odtElectron } from "../../src/main/export-odt";
import { normalizeExportSettings } from "../../src/shared/export-settings";
import type { ExportDocument } from "../../src/shared/export-document";
import { mainMessage } from "../../src/shared/main-texts";

const NL = String.fromCharCode(10);

test("ZIP du navigateur relu a l identique", async () => {
  const texte = "bonjour ".repeat(500);
  const archive = readZipArchive(await buildZipWeb([{ name: "a.txt", data: texte }]));
  expect(decodeUtf8(await archive.read("a.txt"))).toBe(texte);
});

test("import texte partage : extension et nom du projet", async () => {
  const octets = new TextEncoder().encode("Une ligne." + NL);
  const resultat = await importTextBytes(octets, "C:/dossier.v2/NOTES.TXT");
  expect(resultat.projectName).toBe("NOTES");
  expect(resultat.format).toBe("txt");
  await expect(importTextBytes(octets, "C:/dossier.md/notes")).rejects.toThrow(mainMessage("importNotTextFile"));
});

test("import Word partage : meme fonction et meme resultat", async () => {
  expect(ancienDocx).toBe(importDocxBytes);
  const xml = "<w:document><w:body><w:p><w:r><w:t>Salut</w:t></w:r></w:p></w:body></w:document>";
  const octets = await buildZipWeb([{ name: "word/document.xml", data: xml }]);
  const resultat = await importDocxBytes(octets, "essai.docx");
  expect(resultat.projectName).toBe("essai");
  expect(resultat.projectData.chapters["Chapitre 1"]).toContain("Salut");
});

test("export ODT : meme contenu avec et sans Node.js", async () => {
  const doc = {
    title: "Titre", subtitle: "", author: "Auteur", language: "fr",
    titlePage: true, runningHeader: false,
    labels: { tableOfContents: "Table" },
    layout: normalizeExportSettings({}).layout,
    chapters: [{ title: "Un", blocks: [{ kind: "empty" }, { kind: "separator", symbol: "*" }] }]
  } as unknown as ExportDocument;
  const web = readZipArchive(await buildExportOdtBytes(doc));
  const electron = readZipArchive(await odtElectron(doc));
  for (const nom of ["mimetype", "content.xml", "styles.xml"]) {
    expect(decodeUtf8(await web.read(nom))).toBe(decodeUtf8(await electron.read(nom)));
  }
});
