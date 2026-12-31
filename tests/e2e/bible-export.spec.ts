// tests/e2e/bible-export.spec.ts
// Lot W1 : la bible exportee en annexe (Markdown) contient les categories,
// les fiches, leurs champs, leurs relations et la chronologie.
// La fenetre systeme est remplacee ; le fichier est cree dans un dossier
// temporaire, supprime a la fin du test.

import { expect, test } from "@playwright/test";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { launchApp } from "./app";
import { openProject } from "./projet";

type Launched = Awaited<ReturnType<typeof launchApp>>;

const PROJECT = "Essai bible export";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";

function character(id: string, name: string, content: Record<string, string>): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content,
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

function bibleConfig(): Record<string, unknown> {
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
          [ALICE]: character(ALICE, "Alice", { firstname: "Alicia", age: "31" }),
          [BOB]: character(BOB, "Bob", { home: "Kerbriant" })
        },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [{ id: "wbr_e2e_1", sourceId: ALICE, targetId: BOB, typeId: "rel-friend" }],
        wbTimeline: [
          {
            id: "wbe_e2e_1",
            title: "Bataille de Kerlouan",
            dateLabel: "An 342",
            sortKey: 10,
            description: "",
            itemIds: [ALICE],
            chapterNames: []
          }
        ],
        writingSessions: [],
        goals: [],
        exportSettings: {
          format: "md",
          template: "manuscript",
          titlePage: { enabled: false },
          runningHeader: false,
          content: {
            tableOfContents: false,
            sceneSeparators: true,
            sceneSeparator: "spaced-stars",
            fixTypography: false, dropCaps: false, dropCapStyle: 'classic'
          },
          bible: {
            mode: "appendix",
            excludedCategories: [],
            portraits: false,
            relations: true,
            timeline: true
          }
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

// Exporte le projet ouvert en Markdown, vers le fichier indique.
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
  const info = page.locator("#infoModalMessage");
  await expect(info).toBeVisible({ timeout: 120000 });
  const message = (await info.textContent()) || "";
  await page.keyboard.press("Escape");
  await expect(info).toBeHidden();
  expect(message, "message apres export").not.toMatch(/rreur|rror|chec/i);
  expect(fs.existsSync(target), "fichier cree").toBe(true);
}

test("Bible : export Markdown en annexe avec fiches, relations et chronologie", async () => {
  test.setTimeout(180000);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scriptorium-e2e-bible-"));
  const launched = await launchApp(bibleConfig());
  try {
    await openProject(launched.page, PROJECT);
    const mdFile = path.join(dir, "bible.md");
    await exportMarkdown(launched, mdFile);
    const markdown = fs.readFileSync(mdFile, "utf8");
    expect(markdown, "texte du roman").toContain("Il etait une fois.");
    expect(markdown, "categorie").toContain("Personnage");
    expect(markdown, "fiche Alice").toContain("Alice");
    expect(markdown, "fiche Bob").toContain("Bob");
    expect(markdown, "champ prenom").toContain("Alicia");
    expect(markdown, "champ age").toContain("31");
    expect(markdown, "champ habitation").toContain("Kerbriant");
    expect(markdown, "titre des relations").toContain("Relations");
    expect(markdown, "relation").toContain("Ami");
    expect(markdown, "titre de la chronologie").toContain("Chronologie");
    expect(markdown, "evenement").toContain("Bataille de Kerlouan");
    expect(markdown, "date").toContain("An 342");
    expect(markdown.indexOf("Il etait une fois."), "roman avant la bible").toBeLessThan(markdown.indexOf("Kerbriant"));
  } finally {
    await launched.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
