// tests/e2e/bible-atelier.spec.ts
// Lot W1 : Atelier de la bible. Une relation creee dans l onglet Relations est
// enregistree puis annulee (Ctrl+Z) ; un evenement cree dans la Frise est
// enregistre, annule (Ctrl+Z) puis retabli (Ctrl+Y).

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { openProject } from "./projet";

const PROJECT = "Essai atelier";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";
const Q = String.fromCharCode(34);

interface StoredRelation {
  sourceId?: unknown;
  targetId?: unknown;
}

interface StoredEvent {
  title?: unknown;
  dateLabel?: unknown;
  itemIds?: unknown;
}

interface StoredProject {
  wbRelations?: StoredRelation[];
  wbTimeline?: StoredEvent[];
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

function workshopConfig(): Record<string, unknown> {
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
        wbRelations: [],
        wbTimeline: [],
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

function projectOnDisk(dataDir: string): StoredProject | null {
  const root = readConfig(dataDir) as { projects?: Record<string, StoredProject> } | null;
  return root?.projects?.[PROJECT] ?? null;
}

function relationsOnDisk(dataDir: string): string[] {
  const list = projectOnDisk(dataDir)?.wbRelations;
  return Array.isArray(list) ? list.map((r) => String(r.sourceId) + ">" + String(r.targetId)) : [];
}

function timelineOnDisk(dataDir: string): string[] {
  const list = projectOnDisk(dataDir)?.wbTimeline;
  if (!Array.isArray(list)) return [];
  return list.map((e) => String(e.title) + "|" + String(e.dateLabel) + "|" + (Array.isArray(e.itemIds) ? e.itemIds.join(",") : ""));
}

// Choisit une fiche dans une liste de la fenetre Relation.
async function pickInRelSelect(page: Page, labelStart: string, name: string): Promise<void> {
  const button = page.locator(".modal button.ui-select-btn[aria-label^=" + Q + labelStart + Q + "]");
  await expect(button).toBeVisible();
  await button.click();
  const option = page.locator(".ui-ss-panel .ui-select-option").filter({ hasText: name }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(button).toContainText(name);
}

// Ctrl+Z ou Ctrl+Y dans l atelier, puis attente du message.
async function historyKey(page: Page, keys: string, expected: string): Promise<void> {
  await page.locator(".wb-ws-title").click();
  await page.keyboard.press(keys);
  await expect(page.locator(".wb-ws-toast")).toContainText(expected, { timeout: 10000 });
}

test("Bible : atelier, relation et evenement de frise, annuler et retablir", async () => {
  test.setTimeout(150000);
  const launched = await launchApp(workshopConfig());
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    // 1. Ouverture de l atelier, onglet Relations.
    await page.locator("#btnWbWorkspace").click();
    await expect(page.locator(".wb-ws")).toBeVisible({ timeout: 15000 });
    await page.locator("#wb-ws-tab-relations").click();
    await expect(page.locator("#wb-ws-tab-relations")).toHaveAttribute("aria-selected", "true");

    // 2. Nouvelle relation Alice -> Bob.
    await page.locator("#wb-ws-pane-relations .wb-rel-add").first().click();
    const relModal = page.locator(".modal").filter({ has: page.locator(".wb-rel-form") });
    await expect(relModal).toBeVisible({ timeout: 10000 });
    await pickInRelSelect(page, "Fiche de d", "Alice");
    await pickInRelSelect(page, "Fiche li", "Bob");
    await relModal.locator(".wb-rel-modal-primary").click();
    await expect(relModal).toBeHidden({ timeout: 10000 });
    await expect.poll(() => relationsOnDisk(launched.dataDir), { timeout: 15000 }).toEqual([ALICE + ">" + BOB]);

    // 3. Ctrl+Z : la relation disparait.
    await historyKey(page, "Control+z", "nouvelle relation");
    await expect.poll(() => relationsOnDisk(launched.dataDir), { timeout: 15000 }).toEqual([]);

    // 4. Frise : nouvel evenement lie a Alice.
    await page.locator("#wb-ws-tab-timeline").click();
    await expect(page.locator("#wb-ws-tab-timeline")).toHaveAttribute("aria-selected", "true");
    await page.locator("#wb-ws-pane-timeline .wb-tl-btn-primary").first().click();
    const tlModal = page.locator(".modal").filter({ has: page.locator(".wb-tl-form") });
    await expect(tlModal).toBeVisible({ timeout: 10000 });
    await tlModal.locator(".wb-tl-form input[type=text]").first().fill("Bataille");
    await tlModal.getByPlaceholder("An 342").fill("An 342");
    await tlModal.locator(".wb-tl-add-item .ui-select-btn").click();
    const tlSearch = page.locator(".ui-ss-panel .ui-ss-input");
    await expect(tlSearch).toBeVisible({ timeout: 10000 });
    await tlSearch.fill("Alice");
    await page.locator(".ui-ss-panel .ui-select-option").filter({ hasText: "Alice" }).first().click();
    await expect(tlModal.locator(".wb-tl-chip").filter({ hasText: "Alice" })).toHaveCount(1);
    await tlModal.locator(".wb-tl-btn-primary").click();
    await expect(tlModal).toBeHidden({ timeout: 10000 });
    await expect(page.locator("#wb-ws-pane-timeline .wb-tl-event")).toHaveCount(1, { timeout: 10000 });
    await expect.poll(() => timelineOnDisk(launched.dataDir), { timeout: 15000 }).toEqual(["Bataille|An 342|" + ALICE]);

    // 5. Ctrl+Z puis Ctrl+Y : l evenement disparait puis revient.
    await historyKey(page, "Control+z", "nouvel");
    await expect(page.locator("#wb-ws-pane-timeline .wb-tl-event")).toHaveCount(0, { timeout: 10000 });
    await expect.poll(() => timelineOnDisk(launched.dataDir), { timeout: 15000 }).toEqual([]);
    await historyKey(page, "Control+y", "tabli");
    await expect(page.locator("#wb-ws-pane-timeline .wb-tl-event")).toHaveCount(1, { timeout: 10000 });
    await expect.poll(() => timelineOnDisk(launched.dataDir), { timeout: 15000 }).toEqual(["Bataille|An 342|" + ALICE]);
  } finally {
    await launched.close();
  }
});
