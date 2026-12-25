import { expect, test, type Locator } from "@playwright/test";
import AdmZip from "adm-zip";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { normalizeScreenplayExportDocument } from "../../src/shared/screenplay-export";
import { launchApp } from "./app";
async function openProject(page: import("@playwright/test").Page, name: string) { const card = page.locator("#projectsList [role=button][aria-label=\"" + name + "\"]"); await expect(card).toBeVisible({ timeout: 30000 }); await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0")); await page.reload(); await expect(card).toBeVisible({ timeout: 30000 }); await card.focus(); await expect(async () => { if ((await page.locator("body.editor-page").count()) === 0) await card.press("Enter", { timeout: 2000 }); await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 5000 }); }).toPass({ timeout: 40000 }); const editor = page.locator(".screenplay-editor"); try { await expect(editor).toBeVisible({ timeout: 10000 }); } catch { await page.locator("#chapterList .sidebar-item-label").first().click(); await expect(editor).toBeVisible({ timeout: 30000 }); } return editor; }

type Launched = Awaited<ReturnType<typeof launchApp>>;
type Format = "pdf" | "docx" | "odt" | "txt" | "md" | "fountain";

const PROJECT = "Essai export scenario";
const ORDER: Format[] = ["pdf", "docx", "odt", "txt", "md", "fountain"];
const LABELS: Record<Format, string> = {
  pdf: "PDF (.pdf)", docx: "Word (.docx)", odt: "OpenDocument (.odt)",
  txt: "Texte (.txt)", md: "Markdown (.md)", fountain: "Fountain (.fountain)"
};

test("export scenario: la page de bible reste marquee apres verification", () => {
  const doc = normalizeScreenplayExportDocument({
    scenes: [{ number: 1, heading: "BIBLE", elements: [{ type: "action", text: "Jeanne" }], appendix: "first" }]
  });
  expect(doc.scenes[0]?.appendix).toBe("first");
});

function scene(id: string, title: string, place: string, text: string) {
  return {
    id,
    workingTitle: title,
    heading: { id: "h_" + id, type: "scene-heading", mode: "structured", interiorExterior: "INT.", customInteriorExterior: "", location: place, timeOfDay: "JOUR" },
    elements: [{ id: "e_" + id, type: "action", html: text }]
  };
}

function config(mode: "none" | "appendix" | "only"): Record<string, unknown> {
  const stamp = "2024-01-01T00:00:00.000Z";
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "screenplay",
        chapters: {},
        wbFormat: 2,
        world: {
          item_jeanne: { id: "item_jeanne", name: "Jeanne", wbType: "character", content: { home: "Kerbriant" }, folderId: null, tags: [], aliases: [], createdAt: stamp, updatedAt: stamp }
        },
        wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: [],
        screenplay: {
          version: 1,
          settings: { conventionLanguage: "fr", pageFormat: "a4", showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
          titlePage: { enabled: false, title: "", authors: "", contact: "", version: "", date: "", sourceNote: "" },
          scenes: [
            scene("s1", "Scene jardin", "JARDIN", "Le portail grince."),
            scene("s2", "Scene cave", "CAVE", "Une lampe vacille.")
          ]
        },
        exportSettings: { format: "pdf", bible: { mode, excludedCategories: [], portraits: false, relations: true, timeline: true } }
      }
    },
    uiState: { [PROJECT]: { openTabs: [{ name: "s1", type: "scene" }], activeTab: "s1", activeType: "scene" } }
  };
}

async function openModal(launched: Launched): Promise<Locator> {
  await launched.page.locator("#btnExportMenu").click();
  await launched.page.locator(".dropdown-menu").getByText("Exporter le document").click();
  const panel = launched.page.locator(".screenplay-export");
  await expect(panel).toBeVisible();
  return panel;
}

async function exportAs(launched: Launched, dir: string, format: Format, uncheck?: string): Promise<Buffer> {
  const target = path.join(dir, Date.now() + "." + format);
  await launched.app.evaluate(({ dialog }, filePath) => {
    const replaced = dialog as unknown as Record<string, unknown>;
    replaced.showSaveDialog = async () => ({ canceled: false, filePath });
  }, target);
  const page = launched.page;
  const panel = await openModal(launched);
  if (uncheck) await panel.locator(".export-check", { hasText: uncheck }).locator("input").uncheck();
  const select = panel.locator("[aria-label=" + JSON.stringify("Format de fichier") + "]").first();
  await select.click();
  await page.keyboard.press("Home");
  for (let step = 0; step < ORDER.indexOf(format); step++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(select).toContainText(LABELS[format]);
  await page.locator(".export-confirm").click();
  const info = page.locator("#infoModalMessage");
  await expect(info).toBeVisible({ timeout: 120000 });
  const message = (await info.textContent()) || "";
  await page.keyboard.press("Escape");
  await expect(info).toBeHidden();
  expect(message, "message apres export " + format).not.toMatch(/rreur|rror|chec/i);
  expect(fs.existsSync(target), "fichier " + format).toBe(true);
  return fs.readFileSync(target);
}

// Texte du fichier en majuscules (contenu XML pour Word et ODT).
function textOf(bytes: Buffer, format: Format): string {
  if (format !== "docx" && format !== "odt") return bytes.toString("utf8").toUpperCase();
  const entry = new AdmZip(bytes).getEntry(format === "docx" ? "word/document.xml" : "content.xml");
  expect(entry, "contenu " + format).not.toBeNull();
  return (entry ? entry.getData().toString("utf8") : "").toUpperCase();
}

function pdfPages(bytes: Buffer): number {
  const raw = bytes.toString("latin1");
  expect(raw.startsWith("%PDF"), "entete PDF").toBe(true);
  return (raw.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
}

async function withApp(mode: "none" | "appendix" | "only", run: (launched: Launched, dir: string) => Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scriptorium-e2e-scenario-"));
  const launched = await launchApp(config(mode));
  try {
    await openProject(launched.page, PROJECT);
    await run(launched, dir);
  } finally {
    await launched.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("export scenario: six formats, une scene decochee et la bible en annexe", async () => {
  test.setTimeout(300000);
  await withApp("appendix", async (launched, dir) => {
    // Fountain en premier : le choix de la bible doit rester pour les exports suivants.
    const fountain = textOf(await exportAs(launched, dir, "fountain", "Scene cave"), "fountain");
    expect(fountain).toContain("PORTAIL");
    expect(fountain).not.toContain("LAMPE");
    expect(fountain).not.toContain("KERBRIANT");
    for (const format of ["txt", "md", "docx", "odt"] as const) {
      const text = textOf(await exportAs(launched, dir, format), format);
      expect(text, "scene cochee " + format).toContain("PORTAIL");
      expect(text, "scene decochee " + format).not.toContain("LAMPE");
      expect(text, "titre de la bible " + format).toContain("UNIVERS");
      expect(text, "fiche " + format).toContain("JEANNE");
      expect(text, "champ " + format).toContain("KERBRIANT");
      expect(text.indexOf("PORTAIL"), "scenario avant la bible " + format).toBeLessThan(text.indexOf("KERBRIANT"));
    }
    expect(pdfPages(await exportAs(launched, dir, "pdf")), "pages PDF").toBeGreaterThanOrEqual(2);
  });
});

test("export scenario: bible seule", async () => {
  test.setTimeout(240000);
  await withApp("only", async (launched, dir) => {
    for (const format of ["txt", "md", "docx", "odt"] as const) {
      const text = textOf(await exportAs(launched, dir, format), format);
      expect(text, "fiche " + format).toContain("KERBRIANT");
      expect(text, "sans scene " + format).not.toContain("PORTAIL");
      expect(text, "sans scene " + format).not.toContain("LAMPE");
    }
    expect(pdfPages(await exportAs(launched, dir, "pdf"))).toBeGreaterThanOrEqual(1);
  });
});

test("export scenario: sans bible, et rien de coche", async () => {
  test.setTimeout(240000);
  await withApp("none", async (launched, dir) => {
    const text = textOf(await exportAs(launched, dir, "txt"), "txt");
    expect(text).toContain("PORTAIL");
    expect(text).toContain("LAMPE");
    expect(text).not.toContain("KERBRIANT");
    expect(pdfPages(await exportAs(launched, dir, "pdf"))).toBe(1);
    const panel = await openModal(launched);
    await panel.locator(".export-chapter-tools button").nth(1).click();
    await expect(launched.page.locator(".export-confirm")).toBeDisabled();
  });
});

test("export scenario: l'apercu suit les reglages", async () => {
  await withApp("appendix", async (launched) => {
    const panel = await openModal(launched);
    const preview = launched.page.locator(".screenplay-preview");
    await expect(preview.locator(".sheet").first()).toContainText("Le portail grince.");
    await expect(preview.locator(".sheet").last()).toContainText("Kerbriant");
    await panel.locator(".export-check", { hasText: "Scene cave" }).locator("input").uncheck();
    await expect(preview.locator(".sheet").first()).not.toContainText("Une lampe vacille.");
  });
});
