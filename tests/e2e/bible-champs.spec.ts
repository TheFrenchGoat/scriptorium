// tests/e2e/bible-champs.spec.ts
// Lot W3 : nouveaux types de champs d une fiche. Date, case a cocher (Ctrl+Z),
// liste de choix et reference avec recherche, plusieurs fiches (ajout, croix,
// ouverture). Les types sont gardes a la lecture et a l enregistrement du projet.

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai champs";
const CH1 = "Chapitre 1";
const TYPE = "custom_heros";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const CARL = "item_e2e_carl";
const STAMP = "2024-01-01T00:00:00.000Z";

interface StoredProject {
  world?: Record<string, { content?: Record<string, unknown> }>;
  wbCategories?: Record<string, { fields?: Array<{ type?: unknown }> }>;
}

function sheet(id: string, name: string): Record<string, unknown> {
  return {
    id,
    name,
    wbType: TYPE,
    content: {},
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Roman d un chapitre ; type personnalise avec les nouveaux champs ; fiche d Alice ouverte.
function fieldsConfig(): Record<string, unknown> {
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
          [ALICE]: sheet(ALICE, "Alice"),
          [BOB]: sheet(BOB, "Bob"),
          [CARL]: sheet(CARL, "Carl")
        },
        wbCategories: {
          [TYPE]: {
            label: "Heros",
            icon: "H",
            color: "#ef4444",
            fields: [
              { key: "naissance", label: "Naissance", type: "date" },
              { key: "vivant", label: "Vivant", type: "checkbox" },
              { key: "camp", label: "Camp", type: "select", options: ["Nord", "Sud"] },
              { key: "mentor", label: "Mentor", type: "reference" },
              { key: "allies", label: "Allies", type: "references" }
            ]
          }
        },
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

function projectOnDisk(dataDir: string): StoredProject | null {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, StoredProject> } | null;
    return root?.projects?.[PROJECT] ?? null;
  } catch {
    return null;
  }
}

// Valeur enregistree d un champ de la fiche d Alice (vide si absente).
function diskValue(dataDir: string, key: string): string {
  const value = projectOnDisk(dataDir)?.world?.[ALICE]?.content?.[key];
  return typeof value === "string" ? value : "";
}

// Types des champs enregistres pour le type personnalise.
function diskTypes(dataDir: string): string[] {
  const fields = projectOnDisk(dataDir)?.wbCategories?.[TYPE]?.fields;
  return Array.isArray(fields) ? fields.map((field) => String(field.type)) : [];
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
  await expect(page.locator("#wbField_naissance")).toBeVisible({ timeout: 30000 });
}

// Ouvre un menu avec recherche, tape le texte et valide avec Entree.
async function pick(page: Page, buttonId: string, search: string): Promise<void> {
  await page.locator("#" + buttonId).click();
  const searchBox = page.locator(".ui-ss-panel .ui-ss-input");
  await expect(searchBox).toBeVisible({ timeout: 10000 });
  await searchBox.fill(search);
  await searchBox.press("Enter");
  await expect(searchBox).toBeHidden({ timeout: 10000 });
}

test("Champs de fiche : date, case a cocher, liste, reference et plusieurs fiches", async () => {
  test.setTimeout(150000);
  const launched = await launchApp(fieldsConfig());
  try {
    const page = launched.page;
    const dataDir = launched.dataDir;
    await openSheet(page);

    // 1. Date ; les types des champs sont gardes a la lecture et a l enregistrement.
    const birth = page.locator("#wbField_naissance");
    await expect(birth).toHaveAttribute("type", "date");
    await birth.fill("2027-01-15");
    await expect.poll(() => diskValue(dataDir, "naissance"), { timeout: 15000 }).toBe("2027-01-15");
    await expect.poll(() => diskTypes(dataDir), { timeout: 15000 }).toEqual(["date", "checkbox", "select", "reference", "references"]);

    // 2. Case a cocher, Ctrl+Z, puis nouvelle coche.
    const alive = page.locator("#wbField_vivant");
    await alive.check();
    await expect(page.locator("#wbFormFields .wb-field-check")).toContainText("Oui");
    await expect.poll(() => diskValue(dataDir, "vivant"), { timeout: 15000 }).toBe("1");
    await page.locator("#wbMentionsSection .wb-label").first().click();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".wb-ws-toast")).toContainText("fiche modifi", { timeout: 10000 });
    await expect(alive).not.toBeChecked();
    await expect.poll(() => diskValue(dataDir, "vivant"), { timeout: 15000 }).toBe("");
    await alive.check();
    await expect.poll(() => diskValue(dataDir, "vivant"), { timeout: 15000 }).toBe("1");

    // 3. Liste de choix avec recherche.
    await pick(page, "wbField_camp", "Sud");
    await expect(page.locator("#wbField_camp")).toContainText("Sud");
    await expect.poll(() => diskValue(dataDir, "camp"), { timeout: 15000 }).toBe("Sud");

    // 4. Reference a une fiche avec recherche.
    await pick(page, "wbField_mentor", "Bob");
    await expect(page.locator("#wbField_mentor")).toContainText("Bob");
    await expect.poll(() => diskValue(dataDir, "mentor"), { timeout: 15000 }).toBe(BOB);

    // 5. Plusieurs fiches : deux ajouts, puis la croix retire Carl.
    const chips = page.locator("#wbField_allies_list .wb-field-ref-chip");
    await pick(page, "wbField_allies", "Carl");
    await expect(chips).toHaveCount(1);
    await pick(page, "wbField_allies", "Bob");
    await expect(chips).toHaveCount(2);
    await expect.poll(() => diskValue(dataDir, "allies"), { timeout: 15000 }).toBe(CARL + "," + BOB);
    await expect(page.locator("#wbField_allies")).toHaveCount(0);
    await chips.filter({ hasText: "Carl" }).locator(".wb-tag-remove").click();
    await expect(chips).toHaveCount(1);
    await expect(chips.first()).toContainText("Bob");
    await expect.poll(() => diskValue(dataDir, "allies"), { timeout: 15000 }).toBe(BOB);
    await expect(page.locator("#wbField_allies")).toBeVisible();

    // 6. Clic sur Bob : sa fiche s affiche dans le panneau.
    await chips.first().locator(".wb-field-ref-open").click();
    await expect(page.locator("#wbNameInput_live_panel")).toHaveValue("Bob", { timeout: 15000 });
  } finally {
    await launched.close();
  }
});
