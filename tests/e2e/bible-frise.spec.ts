// tests/e2e/bible-frise.spec.ts
// Lot W6 : frise. La fiche liste ses evenements dans l ordre ; un chapitre
// renomme reste lie a ses evenements ; le bouton de la fiche ouvre la frise ;
// la fenetre d evenement ajoute une fiche par le menu avec recherche et un
// chapitre par une pastille (plus de cases a cocher).

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai frise";
const CH1 = "Chapitre 1";
const CH2 = "Chapitre 2";
const NEW_CH2 = "Le retour";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";

interface StoredEvent {
  id?: unknown;
  title?: unknown;
  itemIds?: unknown;
  chapterNames?: unknown;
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

// Roman de deux chapitres ; deux evenements d Alice, enregistres dans le desordre.
function friseConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: { [CH1]: "<p>Debut.</p>", [CH2]: "<p>Suite.</p>" },
        world: { [ALICE]: character(ALICE, "Alice"), [BOB]: character(BOB, "Bob") },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [],
        wbTimeline: [
          { id: "tl-e2e-1", title: "Apres", dateLabel: "An 2", sortKey: 20, description: "", itemIds: [ALICE], chapterNames: [CH2] },
          { id: "tl-e2e-2", title: "Avant", dateLabel: "An 1", sortKey: 10, description: "", itemIds: [ALICE], chapterNames: [] }
        ],
        writingSessions: [],
        goals: []
      }
    },
    uiState: {
      [PROJECT]: {
        openTabs: [
          { name: CH1, type: "chapter" },
          { name: ALICE, type: "world" }
        ],
        activeTab: ALICE,
        activeType: "world"
      }
    }
  };
}

function eventsOnDisk(dataDir: string): StoredEvent[] {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { wbTimeline?: unknown }> } | null;
    const list = root?.projects?.[PROJECT]?.wbTimeline;
    return Array.isArray(list) ? (list as StoredEvent[]) : [];
  } catch {
    return [];
  }
}

function chaptersOf(dataDir: string, id: string): string[] {
  const event = eventsOnDisk(dataDir).find((entry) => entry.id === id);
  return event && Array.isArray(event.chapterNames) ? event.chapterNames.map((name) => String(name)) : [];
}

function createdOnDisk(dataDir: string): string {
  const created = eventsOnDisk(dataDir).find((entry) => entry.title === "Bataille");
  return created ? JSON.stringify([created.itemIds, created.chapterNames]) : "";
}

// Ouvre le projet depuis l ecran d accueil : la fiche d Alice est affichee.
async function openSheet(page: Page): Promise<void> {
  const card = page.locator("#projectsList [role=button][aria-label=" + JSON.stringify(PROJECT) + "]");
  await expect(card).toBeVisible({ timeout: 30000 });
  await page.evaluate((key) => window.localStorage.setItem(key, "999.0.0"), WHATS_NEW_KEY);
  await page.reload();
  await expect(card).toBeVisible({ timeout: 30000 });
  await card.focus();
  await expect(async () => {
    if ((await card.page().locator("body.editor-page").count()) === 0) {
      await card.press("Enter", { timeout: 2000 });
    }
    await expect(card.page().locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
  }).toPass({ timeout: 40000 });
  await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 30000 });
  await expect(page.locator("#wbTimelineSection")).toBeVisible({ timeout: 30000 });
}

test("Frise : evenements dans la fiche, chapitre renomme, bouton de la fiche, fenetre d evenement", async () => {
  test.setTimeout(150000);
  const launched = await launchApp(friseConfig());
  try {
    const page = launched.page;
    const dataDir = launched.dataDir;
    await openSheet(page);

    // 1. Evenements de la fiche, du plus ancien au plus recent.
    const rows = page.locator("#wbTimelineSection .wb-sheet-tl-row");
    await expect(rows).toHaveCount(2, { timeout: 15000 });
    await expect(rows.locator(".wb-sheet-tl-title")).toHaveText(["Avant", "Apres"]);
    await expect(page.locator("#wbTimelineSection .wb-sheet-section-count")).toHaveText("2");

    // 2. Chapitre 2 renomme depuis la barre laterale : l evenement le suit.
    const chapterRow = page.getByRole("button", { name: "Chapitre : " + CH2, exact: true });
    await expect(chapterRow).toBeVisible({ timeout: 15000 });
    await chapterRow.hover();
    await chapterRow.getByRole("button", { name: "Renommer", exact: true }).click();
    const renameInput = page.locator(".modal-content input[type=text]:visible").first();
    await expect(renameInput).toBeVisible({ timeout: 10000 });
    await renameInput.fill(NEW_CH2);
    await renameInput.press("Enter");
    await expect.poll(() => chaptersOf(dataDir, "tl-e2e-1"), { timeout: 15000 }).toEqual([NEW_CH2]);

    // 3. Bouton de la fiche : l atelier s ouvre sur la frise ; la carte montre le nouveau nom.
    await page.locator("#wbTimelineSection .wb-sheet-tl-open").click();
    await expect(page.locator("#wb-ws-tab-timeline")).toHaveAttribute("aria-selected", "true", { timeout: 10000 });
    const pane = page.locator("#wb-ws-pane-timeline");
    await expect(pane.locator(".wb-tl-event")).toHaveCount(2, { timeout: 10000 });
    await expect(pane.locator(".wb-tl-chapters")).toHaveText([NEW_CH2]);

    // 4. Nouvel evenement : Bob par le menu avec recherche, chapitre 1 par sa pastille.
    await pane.locator(".wb-tl-toolbar .wb-tl-btn-primary").click();
    const modal = page.locator(".modal").filter({ has: page.locator(".wb-tl-form") });
    await expect(modal).toBeVisible({ timeout: 10000 });
    await modal.locator(".wb-tl-form input[type=text]").first().fill("Bataille");
    await expect(modal.locator(".wb-tl-form input[type=checkbox]")).toHaveCount(0);
    await modal.locator(".wb-tl-add-item .ui-select-btn").click();
    const search = page.locator(".ui-ss-panel .ui-ss-input");
    await expect(search).toBeVisible({ timeout: 10000 });
    await search.fill("Bob");
    await page.locator(".ui-ss-panel .ui-select-option").filter({ hasText: "Bob" }).first().click();
    await expect(search).toBeHidden({ timeout: 10000 });
    // La frise, ouverte depuis la fiche d Alice, est filtree sur elle : Alice est deja reliee.
    await expect(modal.locator(".wb-tl-chip")).toHaveCount(2);
    await expect(modal.locator(".wb-tl-chip").filter({ hasText: "Bob" })).toHaveCount(1);
    const pill = modal.locator(".wb-tl-pill").filter({ hasText: CH1 });
    await pill.click();
    await expect(pill).toHaveAttribute("aria-pressed", "true");
    await modal.locator(".wb-tl-btn-primary").click();
    await expect(modal).toBeHidden({ timeout: 10000 });
    await expect(pane.locator(".wb-tl-event")).toHaveCount(3, { timeout: 10000 });
    await expect.poll(() => createdOnDisk(dataDir), { timeout: 15000 }).toBe(JSON.stringify([[ALICE, BOB], [CH1]]));
  } finally {
    await launched.close();
  }
});
