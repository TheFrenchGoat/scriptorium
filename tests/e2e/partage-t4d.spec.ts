// tests/e2e/partage-t4d.spec.ts
// Lot T4d: code partage sans Node.js dans src/shared (messages, nettoyage
// des projets, decoupage en chapitres, outils d import, identifiants).
import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import * as ancienSanitize from "../../src/main/sanitize";
import * as nouveauSanitize from "../../src/shared/sanitize";
import * as ancienTextes from "../../src/main/main-texts";
import * as nouveauTextes from "../../src/shared/main-texts";
import * as ancienChapitres from "../../src/main/import-chapters";
import * as nouveauChapitres from "../../src/shared/import-chapters";
import * as ancienHtml from "../../src/main/import-html";
import * as nouveauHtml from "../../src/shared/import-html";
import { randomUUID } from "../../src/shared/unique-id";

const DOSSIER_PARTAGE = path.resolve("src", "shared");
const NOUVEAUX = ["unique-id.ts", "main-texts.ts", "sanitize.ts", "import-chapters.ts", "import-html.ts"];

function formeUuid(id: string): boolean {
  const parts = id.split("-");
  const tailles = [8, 4, 4, 4, 12];
  if (parts.length !== 5) {
    return false;
  }
  for (let i = 0; i < 5; i++) {
    const part = parts[i] ?? "";
    if (part.length !== tailles[i]) {
      return false;
    }
    for (const c of part) {
      if (!"0123456789abcdef".includes(c)) {
        return false;
      }
    }
  }
  return (parts[2] ?? "").charAt(0) === "4" && "89ab".includes((parts[3] ?? "").charAt(0));
}

test("src/shared: aucun import de Node.js ni d Electron", () => {
  for (const nom of NOUVEAUX) {
    expect(fs.existsSync(path.join(DOSSIER_PARTAGE, nom))).toBe(true);
  }
  const fautes: string[] = [];
  for (const nom of fs.readdirSync(DOSSIER_PARTAGE)) {
    if (!nom.endsWith(".ts")) {
      continue;
    }
    const lignes = fs.readFileSync(path.join(DOSSIER_PARTAGE, nom), "utf8").split(String.fromCharCode(10));
    lignes.forEach((ligne, index) => {
      const t = ligne.trim();
      const estImport = t.startsWith("import ") || t.startsWith("} from ") || t.startsWith("export * from ");
      if (estImport && (t.includes("node:") || t.includes("electron"))) {
        fautes.push(nom + " ligne " + (index + 1) + ": " + t);
      }
    });
  }
  expect(fautes).toEqual([]);
});

test("anciens chemins de src/main: memes fonctions que src/shared", () => {
  expect(ancienSanitize.sanitizeProjectData).toBe(nouveauSanitize.sanitizeProjectData);
  expect(ancienSanitize.sanitizeChapterHtml).toBe(nouveauSanitize.sanitizeChapterHtml);
  expect(ancienSanitize.CHAPTER_HTML_SANITIZE_OPTIONS).toBe(nouveauSanitize.CHAPTER_HTML_SANITIZE_OPTIONS);
  expect(ancienTextes.mainMessage).toBe(nouveauTextes.mainMessage);
  expect(ancienTextes.setMainLanguageSource).toBe(nouveauTextes.setMainLanguageSource);
  expect(ancienChapitres.splitDocument).toBe(nouveauChapitres.splitDocument);
  expect(ancienHtml.projectNameFromFilePath).toBe(nouveauHtml.projectNameFromFilePath);
  expect(ancienHtml.escapeHtml).toBe(nouveauHtml.escapeHtml);
});

test("identifiants uniques sans node:crypto, doublons remplaces", () => {
  const vus = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const id = randomUUID();
    expect(formeUuid(id)).toBe(true);
    vus.add(id);
  }
  expect(vus.size).toBe(2000);
  const projet = nouveauSanitize.sanitizeProjectData({
    projectType: "screenplay",
    screenplay: {
      scenes: [
        { id: "double", elements: [{ id: "double", type: "action", html: "A" }] },
        { id: "double", elements: [{ type: "action", html: "B" }] }
      ]
    }
  });
  const scenes = projet.screenplay?.scenes ?? [];
  expect(scenes.length).toBe(2);
  const ids: string[] = [];
  for (const scene of scenes) {
    ids.push(scene.id, scene.heading.id);
    for (const element of scene.elements) {
      ids.push(element.id);
    }
  }
  expect(ids.length).toBe(6);
  expect(new Set(ids).size).toBe(6);
  expect(ids.filter((id) => id === "double").length).toBe(1);
});

test("nom de projet tire du fichier: identique a avant", () => {
  const bs = String.fromCharCode(92);
  const cas = [
    "C:/Users/moi/Documents/Mon roman.docx",
    "C:" + bs + "Users" + bs + "moi" + bs + "Mon roman.odt",
    "notes.txt",
    "archive.tar.gz",
    "sans extension",
    ".cache",
    "point.",
    "D:" + bs + "dossier.avec.points" + bs + "Le titre.md",
    "  Titre espace  .fountain"
  ];
  for (const fichier of cas) {
    const ancien = nouveauChapitres.normalizeVisibleText(path.win32.basename(fichier, path.win32.extname(fichier)));
    const attendu = ancien || nouveauTextes.mainMessage("importDefaultProjectName");
    expect(nouveauHtml.projectNameFromFilePath(fichier)).toBe(attendu);
  }
});
