// tests/e2e/bible-panneau.spec.ts
// Lot I2 : panneau des fiches. Filtre par etiquette, copie d une fiche (champs
// et etiquettes gardes, alias retires, placee apres l originale), Ctrl+Z, puis
// etiquettes dans l export Markdown de la bible.

import { expect, test, type Locator, type Page } from "@playwright/test";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { launchApp, readConfig } from "./app";
import { openProject } from "./projet";

type Launched = Awaited<ReturnType<typeof launchApp>>;

const PROJECT = "Essai panneau";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";
const TAG_LABEL = String.fromCharCode(201) + "tiquette";
const COPY_NAME = "Alice (copie)";

interface StoredItem {
  name?: unknown;
  tags?: unknown;
  aliases?: unknown;
  content?: Record<string, unknown>;
}

function character(id: string, name: string, tags: string[], aliases: string[], firstname: string): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content: firstname ? { firstname } : {},
    folderId: null,
    tags,
    aliases,
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Roman d un chapitre, deux fiches etiquetees, bible en annexe a l export.
function panelConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: { [CH1]: "<p>Il etait une fois.</p>" },
        world: {
          [ALICE]: character(ALICE, "Alice", ["tome 1"], ["Ali"], "Alicia"),
          [BOB]: character(BOB, "Bob", ["tome 2"], [], "")
        },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [],
        wbTimeline: [],
        writingSessions: [],
        goals: [],
        exportSettings: {
          format: "txt",
          template: "manuscript",
          titlePage: { enabled: false },
          runningHeader: false,
          content: {
            tableOfContents: false,
            sceneSeparators: true,
            sceneSeparator: "spaced-stars",
            fixTypography: false, dropCaps: false, dropCapStyle: 'classic'
          },
          bible: { mode: "appendix", excludedCategories: [], portraits: false, relations: true, timeline: true }
        }
      }
    },
    uiState: {
      [PROJECT]: {
        openTabs: [{ name: CH1, type: "chapter" }],
        activeTab: CH1,
        activeType: "chapter"
      }
    }
  };
}

// Fiches enregistrees sur le disque, dans l ordre du projet.
function diskWorld(dataDir: string): StoredItem[] {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { world?: Record<string, StoredItem> }> } | null;
    const world = root?.projects?.[PROJECT]?.world;
    return world ? Object.values(world) : [];
  } catch {
    return [];
  }
}

function diskNames(dataDir: string): string[] {
  return diskWorld(dataDir).map((item) => String(item.name));
}

// Choisit une option du menu Etiquette au clavier (0 : toutes les etiquettes).
async function chooseTag(page: Page, button: Locator, steps: number): Promise<void> {
  await button.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Home");
  for (let i = 0; i < steps; i += 1) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
}

// Attend le message d information, le ferme (Echap) et renvoie son texte.
async function readInfo(page: Page): Promise<string> {
  const info = page.locator("#infoModalMessage");
  await expect(info).toBeVisible({ timeout: 120000 });
  const message = (await info.textContent()) || "";
  await page.keyboard.press("Escape");
  await expect(info).toBeHidden();
  return message;
}

// Exporte le projet en Markdown vers le fichier indique.
async function exportMarkdown(launched: Launched, target: string): Promise<void> {
  await launched.app.evaluate(({ dialog }, filePath) => {
    const replaced = dialog as unknown as Record<string, unknown>;
    replaced.showSaveDialog = async () => ({ canceled: false, filePath });
  }, target);
  const page = launched.page;
  await page.locator("#btnExportMenu").click();
  await page.locator(".dropdown-menu").getByText("Exporter le document").click();
  const panel = page.locator(".export-modal");
  await expect(panel).toBeVisible();
  const select = panel.locator("[aria-label=" + JSON.stringify("Format de fichier") + "]").first();
  await select.click();
  await page.keyboard.press("Home");
  for (let step = 0; step < 5; step++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(select).toContainText("Markdown (.md)");
  await page.locator(".export-confirm").click();
  const message = await readInfo(page);
  expect(message, "message apres export").not.toMatch(/rreur|rror|chec/i);
  expect(fs.existsSync(target), "fichier Markdown cree").toBe(true);
}

test("Panneau des fiches : filtre par etiquette, dupliquer, Ctrl+Z et etiquettes a l export", async () => {
  test.setTimeout(180000);
  const launched = await launchApp(panelConfig());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scriptorium-e2e-panneau-"));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    // 1. Filtre par etiquette dans le panneau des fiches.
    const rows = page.locator(".wb-section .wb-side-panel-row");
    await expect(rows).toHaveCount(2, { timeout: 15000 });
    const tagSelect = page.locator(".wb-side-panel-list-tools button.ui-select-btn[aria-label=" + JSON.stringify(TAG_LABEL) + "]");
    await page.locator(".wb-side-panel-filters-btn").click();
    await expect(tagSelect).toBeVisible();
    await chooseTag(page, tagSelect, 1);
    await expect(tagSelect).toContainText("tome 1");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Alice");
    await chooseTag(page, tagSelect, 0);
    await expect(rows).toHaveCount(2);

    // 2. Dupliquer Alice : copie placee apres elle, champs et etiquettes gardes, sans alias.
    await rows.filter({ hasText: "Alice" }).first().hover();
    await rows.filter({ hasText: "Alice" }).first().locator(".wb-side-panel-menu").click();
    await page.locator(".ui-popmenu .wb-side-panel-duplicate").click();
    await expect(page.locator("#wbNameInput_live_panel")).toHaveValue(COPY_NAME, { timeout: 15000 });
    await expect.poll(() => diskNames(launched.dataDir), { timeout: 15000 }).toEqual(["Alice", COPY_NAME, "Bob"]);
    const copy = diskWorld(launched.dataDir).find((item) => item.name === COPY_NAME);
    expect(copy?.tags).toEqual(["tome 1"]);
    expect(copy?.aliases).toEqual([]);
    expect(copy?.content?.firstname).toBe("Alicia");

    // 3. Ctrl+Z : la copie disparait.
    await page.locator("#wbMentionsSection_panel .wb-label").first().click();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".wb-ws-toast")).toContainText("fiche cr", { timeout: 10000 });
    await expect.poll(() => diskNames(launched.dataDir), { timeout: 15000 }).toEqual(["Alice", "Bob"]);

    // 4. Export Markdown : les etiquettes sont sous le nom des fiches.
    const mdFile = path.join(dir, "bible.md");
    await exportMarkdown(launched, mdFile);
    const markdown = fs.readFileSync(mdFile, "utf8");
    expect(markdown, "titre des etiquettes").toContain("tiquettes");
    expect(markdown, "etiquette d Alice").toContain("tome 1");
    expect(markdown, "etiquette de Bob").toContain("tome 2");
  } finally {
    await launched.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
