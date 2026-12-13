// tests/e2e/bible-graphe-positions.spec.ts
// Lot W7 : les positions des fiches dans le graphe des relations sont
// enregistrees dans le projet (wbGraphPositions). Reorganiser puis Ctrl+Z
// remet les positions d origine ; elles sont relues apres un redemarrage.

import { expect, test, type Page } from "@playwright/test";
import { createDataDir, launchApp, readConfig, removeDataDir } from "./app";
import { openProject } from "./projet";

const PROJECT = "Essai graphe";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";
const KEPT = [ALICE + "=100,50", BOB + "=400,50"];

interface StoredPoint {
  x?: unknown;
  y?: unknown;
}

function character(id: string, name: string): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content: {},
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Roman d un chapitre, deux fiches reliees, positions enregistrees (et une fiche inconnue).
function graphConfig(): Record<string, unknown> {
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
        world: { [ALICE]: character(ALICE, "Alice"), [BOB]: character(BOB, "Bob") },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [{ id: "wbr_e2e_1", sourceId: ALICE, targetId: BOB, typeId: "rel-friend" }],
        wbTimeline: [],
        wbGraphPositions: {
          [ALICE]: { x: 100, y: 50 },
          [BOB]: { x: 400, y: 50 },
          item_e2e_fantome: { x: 1, y: 2 }
        },
        writingSessions: [],
        goals: []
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

// Positions enregistrees sur le disque ("id=x,y", triees), ou null.
function diskPositions(dataDir: string): string[] | null {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { wbGraphPositions?: Record<string, StoredPoint> }> } | null;
    const positions = root?.projects?.[PROJECT]?.wbGraphPositions;
    if (!positions || typeof positions !== "object") return null;
    return Object.keys(positions)
      .sort()
      .map((id) => id + "=" + String(positions[id]?.x) + "," + String(positions[id]?.y));
  } catch {
    return null;
  }
}

// Ouvre le projet (ecran d accueil, ou editeur deja ouvert apres un redemarrage).
async function openEditor(page: Page): Promise<void> {
  const card = page.locator("#projectsList [role=button][aria-label=" + JSON.stringify(PROJECT) + "]");
  const editorPage = page.locator("body.editor-page");
  await expect(card.or(editorPage)).toBeVisible({ timeout: 30000 });
  if (await card.isVisible()) {
    await openProject(page, PROJECT);
  }
  await expect(page.locator("#btnWbWorkspace")).toBeVisible({ timeout: 30000 });
}

// Atelier, onglet Relations : les deux ronds sont dessines.
async function openGraph(page: Page): Promise<void> {
  await page.locator("#btnWbWorkspace").click();
  await expect(page.locator(".wb-ws")).toBeVisible({ timeout: 15000 });
  await page.locator("#wb-ws-tab-relations").click();
  await expect(page.locator("#wb-ws-tab-relations")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#wb-ws-pane-relations .wb-rel-node-circle")).toHaveCount(2, { timeout: 15000 });
}

// Reorganiser : les positions enregistrees ne sont plus celles d origine.
async function resetLayout(page: Page, dataDir: string): Promise<void> {
  const reset = page.locator("#wb-ws-pane-relations button.wb-rel-btn").filter({ hasText: "organiser" }).first();
  await expect(reset).toBeVisible();
  await reset.click();
  await expect
    .poll(() => (diskPositions(dataDir) ?? []).includes(ALICE + "=100,50"), { timeout: 15000 })
    .toBe(false);
}

// Ctrl+Z dans l atelier : la reorganisation est annulee.
async function undoLayout(page: Page, dataDir: string): Promise<void> {
  await page.locator(".wb-ws-title").click();
  await page.keyboard.press("Control+z");
  await expect(page.locator(".wb-ws-toast")).toContainText("organisation du graphe", { timeout: 10000 });
  await expect.poll(() => diskPositions(dataDir), { timeout: 15000 }).toEqual(KEPT);
}

test("Graphe : positions dans le projet, Reorganiser, Ctrl+Z et redemarrage", async () => {
  test.setTimeout(240000);
  const dataDir = createDataDir();
  try {
    // 1. Premier lancement : Reorganiser puis Ctrl+Z (la fiche inconnue est retiree).
    const first = await launchApp(graphConfig(), { dataDir });
    try {
      await openEditor(first.page);
      await openGraph(first.page);
      await resetLayout(first.page, dataDir);
      await undoLayout(first.page, dataDir);
    } finally {
      await first.close();
    }
    expect(diskPositions(dataDir)).toEqual(KEPT);

    // 2. Redemarrage : les positions sont relues depuis le projet.
    const second = await launchApp(undefined, { dataDir });
    try {
      await openEditor(second.page);
      await openGraph(second.page);
      await resetLayout(second.page, dataDir);
      await undoLayout(second.page, dataDir);
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
