// tests/e2e-tauri/exports-tauri.spec.ts
// Lot T7a : chaque export Tauri produit un fichier lisible.
import { expect, test } from "@playwright/test";
import AdmZip from "adm-zip";
import fs from "node:fs";
import path from "node:path";
import { launchTauri } from "./app-tauri";

type Fonctions = Record<string, (...args: unknown[]) => Promise<unknown>>;
type Fenetre = { api?: Fonctions };

test("Tauri : exports Texte, Word, ODT, ePub, scenario et projet", async () => {
  test.setTimeout(200000);
  const app = await launchTauri({ language: "fr" });
  try {
    const page = app.page;
    await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
    const sortie = path.join(app.dataDir, "sortie");
    fs.mkdirSync(sortie);
    const choix = path.join(app.dataDir, "test-dialog.txt");

    const appel = (nom: string, args: unknown[]): Promise<unknown> =>
      page.evaluate((input) => (window as unknown as Fenetre).api![input.nom](...input.args), { nom, args });

    const exporter = async (fichier: string, nom: string, args: unknown[]): Promise<string> => {
      const cible = path.join(sortie, fichier);
      fs.writeFileSync(choix, cible, "utf8");
      const choisi = (await appel("showSaveDialog", [{ defaultPath: fichier }])) as { filePath: string };
      await appel(nom, [choisi.filePath, ...args]);
      return cible;
    };
    const lire = (fichier: string, entree: string): string => new AdmZip(fichier).readAsText(entree);

    fs.writeFileSync(choix, "", "utf8");
    expect(await appel("showSaveDialog", [{}])).toEqual({ canceled: true });

    const texte = "Ete " + String.fromCharCode(233, 8217) + " fin";
    const txt = await exporter("a.txt", "exportTxt", [texte]);
    expect(fs.readFileSync(txt, "utf8")).toBe(texte);
    await expect(appel("exportTxt", [path.join(sortie, "interdit.txt"), "x"])).rejects.toThrow();
    expect(fs.existsSync(path.join(sortie, "interdit.txt"))).toBe(false);

    const doc = {
      title: "Titre", subtitle: "", author: "Auteur", language: "fr",
      titlePage: true, runningHeader: false, labels: { tableOfContents: "Table" }, layout: {},
      chapters: [{ title: "Un", blocks: [{ kind: "paragraph", runs: [{ text: "Bonjour roman" }] }] }]
    };
    const docx = await exporter("a.docx", "exportDocumentDocx", [doc]);
    expect(lire(docx, "word/document.xml")).toContain("Bonjour roman");
    const odt = await exporter("a.odt", "exportDocumentOdt", [doc]);
    expect(lire(odt, "content.xml")).toContain("Bonjour roman");

    const image = path.join(sortie, "couverture.png");
    fs.writeFileSync(image, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));
    const epub = await exporter("a.epub", "exportDocumentEpub", [doc, { identifier: "", coverPath: image }]);
    expect(lire(epub, "OEBPS/chapter-001.xhtml")).toContain("Bonjour roman");
    expect(new AdmZip(epub).getEntry("OEBPS/images/cover.png")).not.toBeNull();
    expect(await appel("readEpubCover", [image])).toContain("data:image/png;base64,");
    expect(await appel("readEpubCover", [txt])).toBeNull();

    const scene = {
      title: "Film", author: "Auteur", language: "fr", pageFormat: "a4",
      sceneNumbers: false, boldSceneHeadings: false, titlePage: null,
      scenes: [{ number: 1, heading: "INT. CAVE", elements: [{ type: "action", text: "Bonjour scene" }] }]
    };
    const sdocx = await exporter("s.docx", "exportScreenplayDocx", [scene]);
    expect(lire(sdocx, "word/document.xml")).toContain("Bonjour scene");
    const sodt = await exporter("s.odt", "exportScreenplayOdt", [scene]);
    expect(lire(sodt, "content.xml")).toContain("Bonjour scene");

    const projet = { projectType: "novel", chapters: { Un: "<p>Texte projet</p>" } };
    const fichier = await exporter("p.scriptorium", "exportProject", ["Mon roman", projet]);
    const lu = JSON.parse(fs.readFileSync(fichier, "utf8")) as { projectName: string; projectData: { chapters: Record<string, string> } };
    expect(lu.projectName).toBe("Mon roman");
    expect(lu.projectData.chapters.Un).toContain("Texte projet");
    expect(fs.readdirSync(sortie).some((nom) => nom.endsWith(".tmp"))).toBe(false);
  } finally {
    await app.close();
  }
});
