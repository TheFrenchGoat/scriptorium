// tests/e2e/fiches-1-11.spec.ts
// Fiches 1.11 : volet de gauche en arborescence, recherche dans le contenu,
// relation modifiee avec sa note, evenement ajoute depuis la fiche, actions
// sur plusieurs fiches, reglages gardes et personnage pose sur la carte.
import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai 1.11";
const STAMP = "2026-01-01T00:00:00.000Z";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

interface StoredItem { name: string; wbType: string; folderId: string | null; tags: string[]; color?: string }
interface Stored {
  world: Record<string, StoredItem>;
  wbFolders: { id: string; parentId: string | null }[];
  wbRelations: { note?: string }[];
  wbTimeline: { title: string; itemIds: string[] }[];
  wbMapPins?: Record<string, unknown>;
}

function sheet(id: string, name: string, extra: Record<string, unknown> = {}) {
  return { id, name, wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP, ...extra };
}

function config(): Record<string, unknown> {
  const base = novelConfig(NAME, "Chapitre 1", ["Alice marche."]);
  Object.assign((base.projects as Record<string, Record<string, unknown>>)[NAME], {
    wbFormat: 2,
    world: {
      i_a: sheet("i_a", "Alice", { content: { goals: "Reprendre la forge" } }),
      i_b: sheet("i_b", "Bob", { folderId: "f_2" }),
      i_c: sheet("i_c", "Chloe"),
      i_p: sheet("i_p", "Port", { wbType: "place" })
    },
    wbFolders: [
      { id: "f_1", name: "Famille", category: "character", parentId: null },
      { id: "f_2", name: "Cousins", category: "character", parentId: "f_1" }
    ],
    wbRelations: [{ id: "r_1", sourceId: "i_a", targetId: "i_b", typeId: "rel-friend" }],
    wbMapImage: PNG
  });
  return base;
}

const stored = (dataDir: string): Stored => (readConfig(dataDir) as { projects: Record<string, Stored> }).projects[NAME];

async function workshop(page: Page, tab: string): Promise<void> {
  await expect(async () => {
    await page.evaluate((name) => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "open", tab: name } })), tab);
    await expect(page.locator("#wb-ws-pane-" + tab)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("volet : arborescence, recherche, relation et evenement depuis la fiche", async () => {
  const app = await launchApp(config());
  try {
    const page = app.page;
    await openProject(page, NAME);
    const row = (name: string) => page.locator(".wb-side-panel-row").filter({ hasText: name });
    const head = (name: string) => page.locator(".wb-folder-head").filter({ hasText: name });

    // Compteur avec les sous-dossiers, puis rangement a la souris.
    await expect(head("Famille")).toContainText("1");
    const transfer = await page.evaluateHandle(() => new DataTransfer());
    await row("Chloe").dispatchEvent("dragstart", { dataTransfer: transfer });
    await expect(row("Chloe")).toHaveClass(/dragging/);
    await head("Famille").dispatchEvent("dragover", { dataTransfer: transfer });
    await head("Famille").dispatchEvent("drop", { dataTransfer: transfer });
    await expect(head("Famille")).toContainText("2");
    await row("Chloe").dispatchEvent("dragstart", { dataTransfer: transfer });
    await page.locator(".wb-folder-out").dispatchEvent("dragover", { dataTransfer: transfer });
    await page.locator(".wb-folder-out").dispatchEvent("drop", { dataTransfer: transfer });
    await expect(head("Famille")).toContainText("1");

    // Recherche dans le contenu des fiches.
    await page.locator(".wb-side-panel-search").fill("forge");
    await expect(page.locator(".wb-side-panel-row")).toHaveCount(1);
    await expect(row("Alice")).toContainText("Reprendre la forge");
    await expect(page.locator(".wb-side-panel-total")).toHaveText("1 / 4");
    await page.locator(".wb-side-panel-search").fill("");
    await expect(page.locator(".wb-side-panel-row")).toHaveCount(4);

    // Relation existante modifiee, avec une note.
    await row("Alice").locator(".wb-side-panel-item").click();
    const panel = page.locator("#sectionWorld");
    await panel.locator('[data-sheet-tab="relations"]').click();
    await panel.locator(".wb-sheet-rel-row").hover();
    await panel.locator(".wb-sheet-rel-edit").click();
    await panel.locator(".wb-sheet-rel-field-note input, .wb-sheet-rel-field-note textarea").fill("Depuis l enfance");
    await panel.locator(".wb-sheet-rel-add-btn").click();
    await expect.poll(() => stored(app.dataDir).wbRelations.map((relation) => relation.note)).toEqual(["Depuis l enfance"]);

    // Evenement ajoute depuis la fiche : la fiche y est deja liee.
    await panel.locator('[data-sheet-tab="history"]').click();
    await panel.locator(".wb-sheet-tl-add").click();
    await page.locator(".wb-tl-form input[type=text]").first().fill("Mariage");
    await page.locator(".modal .wb-tl-btn-primary").click();
    await expect.poll(() => stored(app.dataDir).wbTimeline.map((event) => event.title + event.itemIds.join())).toEqual(["Mariagei_a"]);
  } finally {
    await app.close();
  }
});

test("atelier : type, etiquettes, couleur, suppression groupee, reglages et carte", async () => {
  const app = await launchApp(config());
  try {
    const page = app.page;
    await openProject(page, NAME);
    await workshop(page, "cards");
    const view = page.locator(".wb-cards-overlay");
    const card = (id: string) => view.locator("[data-card=" + id + "] .wb-card");
    const menu = (label: string) => view.locator(".wb-explorer-menu button").filter({ hasText: label });

    // Renommer avec F2, puis changer le type.
    await card("i_c").click();
    await page.keyboard.press("F2");
    await page.locator("#wbCardsDialogName").fill("Alice");
    await page.keyboard.press("Enter");
    await expect(page.locator(".modal")).toHaveCount(1);
    await page.locator("#wbCardsDialogName").fill("Clara");
    await page.locator(".wb-cards-dialog-ok").click();
    await expect(card("i_c")).toContainText("Clara");
    await card("i_c").click({ button: "right" });
    await menu("Changer le type").click();
    await page.locator(".modal .ui-select-btn").click();
    await page.locator(".ui-select-option").filter({ hasText: "Objet" }).click();
    await page.locator(".wb-cards-dialog-ok").click();
    await expect.poll(() => stored(app.dataDir).world.i_c.wbType).toBe("object");

    // Etiquette et couleur sur deux fiches a la fois.
    await card("i_a").click();
    await card("i_c").click({ modifiers: ["Control"] });
    await card("i_c").click({ button: "right" });
    await menu("tiquettes").click();
    await page.locator(".wb-cards-new-tag").fill("tome 1");
    await page.locator(".wb-cards-dialog-ok").click();
    await expect(page.locator(".wb-cards-tag-choices [aria-pressed=true]")).toHaveCount(1);
    await page.locator(".wb-cards-dialog-ok").click();
    await card("i_c").click({ button: "right" });
    await menu("Couleur").click();
    await page.locator(".wb-cards-color").fill("#112233");
    await page.locator(".wb-cards-dialog-ok").click();
    await expect.poll(() => ["i_a", "i_c"].map((id) => stored(app.dataDir).world[id].tags.join() + stored(app.dataDir).world[id].color)).toEqual(["tome 1#112233", "tome 1#112233"]);

    // Suppression groupee : une seule question, un seul Ctrl+Z.
    await view.locator(".wb-ws-title, .wb-cards-title").first().click();
    await card("i_a").click();
    await card("i_c").click({ modifiers: ["Control"] });
    await page.keyboard.press("Delete");
    await page.getByRole("button", { name: "Confirmer" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(view.locator(".wb-card")).toHaveCount(1);
    await page.keyboard.press("Control+z");
    await expect(view.locator(".wb-card")).toHaveCount(3);

    // Filtre par type : sous-dossiers compris, compteur juste, choix garde.
    await view.locator('.ui-select-btn[aria-label="Type"]').click();
    await page.locator(".ui-select-option").filter({ hasText: "Personnage" }).click();
    await expect(view.locator(".wb-card")).toHaveCount(2);
    await expect(view.locator(".wb-cards-count")).toContainText("2 sur 4");
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "close" } })));
    await expect(view).toHaveCount(0);
    await workshop(page, "cards");
    await expect(view.locator(".wb-card")).toHaveCount(2);

    // Un personnage pose sur la carte.
    await workshop(page, "map");
    const map = page.locator("#wb-ws-pane-map");
    // Le defilement de la colonne referme les listes : il est fait avant.
    await map.locator(".wb-map-type").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await map.locator(".wb-map-type .ui-select-btn").click();
    await page.locator(".ui-select-option").filter({ hasText: "Personnage" }).click();
    await map.locator("[data-place=i_a]").click();
    await map.locator(".wb-map-stage").click({ position: { x: 40, y: 40 } });
    await expect(map.locator("[data-pin=i_a]")).toHaveCount(1);
    await expect.poll(() => Object.keys(stored(app.dataDir).wbMapPins ?? {})).toEqual(["i_a"]);
  } finally {
    await app.close();
  }
});
