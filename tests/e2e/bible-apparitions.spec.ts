// tests/e2e/bible-apparitions.spec.ts
// Lot W5 : apparitions d une fiche. La section Mentionne dans affiche le
// nombre de mentions de chaque chapitre, le total, la premiere et la derniere
// apparition ; un clic ouvre le chapitre et selectionne la premiere mention.

import { expect, test, type Page } from "@playwright/test";
import { launchApp } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai apparitions";
const CH1 = "Chapitre 1";
const CH2 = "Chapitre 2";
const CH3 = "Chapitre 3";
const ALICE = "item_e2e_alice";
const STAMP = "2024-01-01T00:00:00.000Z";

// Roman de trois chapitres : Alice est citee deux fois au chapitre 1, jamais au 2, une fois au 3.
function appearancesConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: {
          [CH1]: "<p>Alice ouvre la porte.</p><p>Plus tard, Alice dort.</p>",
          [CH2]: "<p>Il pleut sur la ville.</p>",
          [CH3]: "<p>Le soir, Alice rentre.</p>"
        },
        world: {
          [ALICE]: {
            id: ALICE,
            name: "Alice",
            wbType: "character",
            content: {},
            folderId: null,
            tags: [],
            aliases: [],
            createdAt: STAMP,
            updatedAt: STAMP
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
  await expect(page.locator("#wbNameInput_live")).toBeVisible({ timeout: 30000 });
}

// Texte selectionne, s il s agit d une mention d Alice dans la zone d ecriture.
async function selectedMention(page: Page): Promise<string> {
  return page.evaluate((id) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return "";
    const node = selection.getRangeAt(0).startContainer;
    const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    const mention = element ? element.closest(".wb-mention") : null;
    const editorEl = document.getElementById("editor");
    if (!mention || !editorEl || !editorEl.contains(mention)) return "";
    if (mention.getAttribute("data-wb-key") !== id) return "";
    return selection.toString();
  }, ALICE);
}

test("Apparitions : nombre de mentions, resume et clic vers la premiere mention", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(appearancesConfig());
  try {
    const page = launched.page;
    await openSheet(page);

    // 1. Chapitres 1 et 3, avec 2 et 1 mentions ; le chapitre 2 est absent.
    const section = page.locator("#wbMentionsSection");
    const buttons = section.locator(".wb-mentioned-chapter-btn");
    await expect(buttons).toHaveText([CH1, CH3], { timeout: 15000 });
    await expect(section.locator(".wb-mention-count")).toHaveText(["2", "1"]);
    expect(await section.textContent()).not.toContain(CH2);

    // 2. Resume : total, premiere et derniere apparition.
    const summary = section.locator(".wb-mentions-summary");
    await expect(summary).toContainText("3 mention");
    await expect(summary).toContainText(CH1);
    await expect(summary).toContainText(CH3);

    // 3. Clic sur le chapitre 3 : il souvre et la mention d Alice est selectionnee.
    await buttons.nth(1).click();
    const activeTab = page.locator("#tabs [role=tab][aria-selected=true]");
    await expect(activeTab).toContainText(CH3, { timeout: 15000 });
    await expect.poll(() => selectedMention(page), { timeout: 15000 }).toBe("Alice");
  } finally {
    await launched.close();
  }
});
