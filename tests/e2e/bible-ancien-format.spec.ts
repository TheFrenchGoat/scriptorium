// tests/e2e/bible-ancien-format.spec.ts
// Lot W1 : un projet dont la bible est au format 1 (fiches rangees par nom)
// passe au format 2 a l ouverture, sans rien perdre : fiches, champs, couleur,
// et mentions du texte reliees au nouvel identifiant.

import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { chapterHtml, openProject } from "./projet";

const PROJECT = "Essai ancien format";
const CH1 = "Chapitre 1";
const Q = String.fromCharCode(34);

interface StoredWorldItem {
  id?: unknown;
  name?: unknown;
  wbType?: unknown;
  content?: Record<string, unknown>;
  color?: unknown;
}

interface StoredProject {
  wbFormat?: unknown;
  world?: Record<string, StoredWorldItem>;
}

// Mention au format 1 : la cle est le nom de la fiche.
function legacyMention(name: string): string {
  return "<span class=" + Q + "wb-mention" + Q + " data-wb-key=" + Q + name + Q + ">" + name + "</span>";
}

function legacyConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        chapters: { [CH1]: "<p>Ce matin, " + legacyMention("Alice") + " part pour Brest.</p>" },
        world: {
          Alice: { wbType: "character", content: { firstname: "Alice", age: "30" }, color: "#ff0000" },
          Brest: { wbType: "place", content: { location: "Bretagne" } }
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

// Resume de la bible enregistree, comparable quel que soit l identifiant cree.
function diskSummary(dataDir: string): Record<string, unknown> | null {
  const config = readConfig(dataDir);
  const root = config as { projects?: Record<string, StoredProject> } | null;
  const project = root?.projects?.[PROJECT];
  if (!project || !project.world) return null;
  const entries = Object.entries(project.world);
  const alice = entries.find((entry) => entry[1].name === "Alice");
  const brest = entries.find((entry) => entry[1].name === "Brest");
  if (!alice || !brest) return { format: project.wbFormat ?? null, count: entries.length };
  const html = chapterHtml(config, PROJECT, CH1) ?? "";
  return {
    format: project.wbFormat,
    count: entries.length,
    aliceType: alice[1].wbType,
    aliceFirstname: alice[1].content?.firstname,
    aliceAge: alice[1].content?.age,
    aliceColor: alice[1].color,
    aliceIdIsName: alice[0] === "Alice",
    aliceIdMatches: alice[1].id === alice[0],
    brestType: brest[1].wbType,
    brestLocation: brest[1].content?.location,
    mentionUsesId: html.includes("data-wb-key=" + Q + alice[0] + Q),
    mentionUsesName: html.includes("data-wb-key=" + Q + "Alice" + Q)
  };
}

test("Bible : un projet au format 1 passe au format 2 sans perte", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(legacyConfig());
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    // 1. Fichier enregistre : format 2, fiches et champs gardes, mention reliee a l identifiant.
    await expect
      .poll(() => diskSummary(launched.dataDir), { timeout: 30000 })
      .toEqual({
        format: 2,
        count: 2,
        aliceType: "character",
        aliceFirstname: "Alice",
        aliceAge: "30",
        aliceColor: "#ff0000",
        aliceIdIsName: false,
        aliceIdMatches: true,
        brestType: "place",
        brestLocation: "Bretagne",
        mentionUsesId: true,
        mentionUsesName: false
      });

    // 2. Zone d ecriture : la mention d Alice utilise le nouvel identifiant.
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Array.from(document.querySelectorAll("#editor .wb-mention")).some(
              (el) => el.textContent === "Alice" && Boolean(el.getAttribute("data-wb-key")) && el.getAttribute("data-wb-key") !== "Alice"
            )
          ),
        { timeout: 15000 }
      )
      .toBe(true);
  } finally {
    await launched.close();
  }
});
