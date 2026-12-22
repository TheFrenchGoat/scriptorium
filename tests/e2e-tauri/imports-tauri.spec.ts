// tests/e2e-tauri/imports-tauri.spec.ts
// Lot T7b : imports Tauri et nettoyage du texte colle.
import { expect, test } from "@playwright/test";
import AdmZip from "adm-zip";
import fs from "node:fs";
import path from "node:path";
import { launchTauri } from "./app-tauri";

type Fonctions = Record<string, (...args: unknown[]) => Promise<unknown>>;
type Fenetre = { api?: Fonctions };
type Importe = {
  projectName: string;
  format?: string;
  projectData: { projectType?: string; chapters: Record<string, string>; screenplay?: unknown };
};

const NL = String.fromCharCode(10);

test("Tauri : imports Texte, Markdown, Word, ODT, Fountain et projet, texte colle nettoye", async () => {
  test.setTimeout(200000);
  const app = await launchTauri({ language: "fr" });
  try {
    const page = app.page;
    await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
    const entree = path.join(app.dataDir, "entree");
    fs.mkdirSync(entree);
    const choix = path.join(app.dataDir, "test-dialog.txt");
    const appel = (nom: string, args: unknown[]): Promise<unknown> =>
      page.evaluate((input) => (window as unknown as Fenetre).api![input.nom](...input.args), { nom, args });

    const creer = (fichier: string, contenu: string): string => {
      const cible = path.join(entree, fichier);
      fs.writeFileSync(cible, contenu, "utf8");
      return cible;
    };
    const archive = (fichier: string, nom: string, xml: string): string => {
      const cible = path.join(entree, fichier);
      const zip = new AdmZip();
      zip.addFile(nom, Buffer.from(xml, "utf8"));
      zip.writeZip(cible);
      return cible;
    };
    const choisir = async (cible: string): Promise<void> => {
      fs.writeFileSync(choix, cible, "utf8");
      await appel("showOpenDialog", [{}]);
    };
    const importer = async (cible: string): Promise<Importe> => {
      await choisir(cible);
      return (await appel("importProject", [cible])) as Importe;
    };

    const secret = creer("secret.txt", "Jamais choisi");
    await expect(appel("importProject", [secret])).rejects.toThrow();
    const inconnu = creer("a.xyz", "x");
    await choisir(inconnu);
    await expect(appel("importProject", [inconnu])).rejects.toThrow("non pris en charge");

    const txt = await importer(creer("notes.txt", "Bonjour texte" + NL));
    expect(txt.projectName).toBe("notes");
    expect(txt.format).toBe("txt");
    expect(JSON.stringify(txt.projectData.chapters)).toContain("Bonjour texte");

    const md = await importer(creer("livre.md", ["# Un", "", "Texte A", "", "# Deux", "", "Texte B"].join(NL)));
    expect(Object.keys(md.projectData.chapters)).toEqual(["Un", "Deux"]);

    const mot = "<w:document><w:body><w:p><w:r><w:t>Salut Word</w:t></w:r></w:p></w:body></w:document>";
    const docx = await importer(archive("essai.docx", "word/document.xml", mot));
    expect(docx.format).toBe("docx");
    expect(JSON.stringify(docx.projectData.chapters)).toContain("Salut Word");

    const libre = "<office:document-content><office:body><office:text><text:p>Salut ODT</text:p></office:text></office:body></office:document-content>";
    const odt = await importer(archive("essai.odt", "content.xml", libre));
    expect(odt.format).toBe("odt");
    expect(JSON.stringify(odt.projectData.chapters)).toContain("Salut ODT");

    const film = await importer(creer("film.fountain", ["INT. CAVE - JOUR", "", "Bonjour scene."].join(NL)));
    expect(film.format).toBe("fountain");
    expect(film.projectData.projectType).toBe("screenplay");
    expect(JSON.stringify(film.projectData.screenplay)).toContain("Bonjour scene");

    const contenu = { schemaVersion: 1, projectName: "Mon roman", projectData: { chapters: { Un: "<p>Texte projet</p>" } } };
    const projet = await importer(creer("p.scriptorium", JSON.stringify(contenu)));
    expect(projet.projectName).toBe("Mon roman");
    expect(projet.projectData.chapters.Un).toContain("Texte projet");

    const colle = "<p>ok<img src=x onerror=alert(1)><script>mauvais()</script></p>";
    const propre = (await appel("sanitizeHtml", [colle])) as string;
    expect(propre).toContain("ok");
    expect(propre).not.toContain("script");
    expect(propre).not.toContain("onerror");
    expect(propre).not.toContain("mauvais");
  } finally {
    await app.close();
  }
});
