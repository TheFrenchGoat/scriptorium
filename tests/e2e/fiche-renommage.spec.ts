// tests/e2e/fiche-renommage.spec.ts
// World Building (lot C, C4) : une fiche renommee depuis son onglet revient
// a son ancien nom avec un seul Ctrl+Z, partout : nom de la fiche, mentions
// dans tous les chapitres, fichier enregistre. Un Ctrl+Z dans le texte, ensuite,
// ne remet pas le nouveau nom.

import { expect, test, type Page } from '@playwright/test';
import { launchApp, readConfig } from './app';
import { caretAtEnd, chapterHtml, editorParagraphs } from './projet';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const PROJECT = 'Essai fiche';
const CH1 = 'Chapitre 1';
const CH2 = 'Chapitre 2';
const ITEM_ID = 'item_e2e_alice';
const OLD_NAME = 'Alice';
const NEW_NAME = 'Alicia';
const WB_FORMAT = 2;
const NAME_INPUT = '#wbNameInput_live';
const STAMP = '2024-01-01T00:00:00.000Z';
const CH1_TEXT = ['Ce matin, Alice ouvre la porte.'];

interface DiskState {
  name: string;
  ch1: string[];
  ch2: string[];
}

function mention(name: string): string {
  return '<span class="wb-mention" data-wb-key="' + ITEM_ID + '">' + name + '</span>';
}

// Reglages initiaux : un roman de deux chapitres qui mentionnent la fiche, fiche ouverte en onglet.
function sheetConfig(): Record<string, unknown> {
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: 'novel',
        wbFormat: WB_FORMAT,
        chapters: {
          [CH1]: '<p>Ce matin, ' + mention(OLD_NAME) + ' ouvre la porte.</p>',
          [CH2]: '<p>Le soir, ' + mention(OLD_NAME) + ' dort.</p>'
        },
        world: {
          [ITEM_ID]: {
            id: ITEM_ID,
            name: OLD_NAME,
            wbType: 'character',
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
          { name: CH1, type: 'chapter' },
          { name: ITEM_ID, type: 'world' }
        ],
        activeTab: ITEM_ID,
        activeType: 'world'
      }
    }
  };
}

// Texte des mentions de la fiche dans un HTML enregistre (sans expression reguliere).
function mentionTexts(html: string): string[] {
  const parts = html.split('data-wb-key="' + ITEM_ID + '"');
  const texts: string[] = [];
  for (let i = 1; i < parts.length; i += 1) {
    const part = parts[i];
    const start = part.indexOf('>');
    if (start < 0) continue;
    const end = part.indexOf('<', start + 1);
    texts.push(end < 0 ? part.slice(start + 1) : part.slice(start + 1, end));
  }
  return texts;
}

// Etat enregistre sur le disque : nom de la fiche, mentions de chaque chapitre.
function diskState(dataDir: string): DiskState | null {
  try {
    const config = readConfig(dataDir);
    const root = config as { projects?: Record<string, { world?: Record<string, { name?: unknown }> }> } | null;
    const item = root?.projects?.[PROJECT]?.world?.[ITEM_ID];
    const html1 = chapterHtml(config, PROJECT, CH1);
    const html2 = chapterHtml(config, PROJECT, CH2);
    if (!item || html1 === null || html2 === null) return null;
    return {
      name: typeof item.name === 'string' ? item.name : '',
      ch1: mentionTexts(html1),
      ch2: mentionTexts(html2)
    };
  } catch {
    return null;
  }
}

// Ouvre le projet depuis l'ecran d'accueil : l'onglet de la fiche est affiche.
async function openSheet(page: Page): Promise<void> {
  const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
  await expect(card).toBeVisible({ timeout: 30000 });
  await page.evaluate((key) => window.localStorage.setItem(key, '999.0.0'), WHATS_NEW_KEY);
  await page.reload();
  await expect(card).toBeVisible({ timeout: 30000 });
  await card.focus();
  await expect(async () => {
    if ((await card.page().locator("body.editor-page").count()) === 0) {
      await card.press("Enter", { timeout: 2000 });
    }
    await expect(card.page().locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
  }).toPass({ timeout: 40000 });
  await expect(page.locator('body')).toHaveClass(/editor-page/, { timeout: 30000 });
  await expect(page.locator(NAME_INPUT)).toBeVisible({ timeout: 30000 });
}

// Texte des mentions de la fiche dans la zone d'ecriture.
async function editorMentions(page: Page): Promise<string[]> {
  return page.evaluate(
    (id) =>
      Array.from(document.querySelectorAll('#editor .wb-mention'))
        .filter((el) => el.getAttribute('data-wb-key') === id)
        .map((el) => el.textContent || ''),
    ITEM_ID
  );
}

test('Fiche renommee : un seul Ctrl+Z remet l ancien nom partout', async () => {
  test.setTimeout(120000);
  const launched = await launchApp(sheetConfig());
  try {
    const page = launched.page;
    await openSheet(page);
    const nameInput = page.locator(NAME_INPUT);
    await expect(nameInput).toHaveValue(OLD_NAME);
    await expect(page.locator('#wbMentionsSection .wb-mentioned-chapter-btn')).toHaveCount(2, { timeout: 15000 });

    // 1. Renommage (Entree) ; la fiche est mentionnee : confirmation demandee.
    await nameInput.click();
    await nameInput.fill(NEW_NAME);
    await nameInput.press('Enter');
    const confirmButton = page.getByRole('button', { name: 'Confirmer', exact: true });
    await expect(confirmButton).toBeVisible({ timeout: 15000 });
    await confirmButton.click();
    await expect(confirmButton).toBeHidden({ timeout: 15000 });
    await expect(nameInput).toHaveValue(NEW_NAME);
    await expect
      .poll(() => diskState(launched.dataDir), { timeout: 15000 })
      .toEqual({ name: NEW_NAME, ch1: [NEW_NAME], ch2: [NEW_NAME] });

    // 2. Un seul Ctrl+Z, hors de la case du nom (clic dans la fiche).
    await page.locator('#wbMentionsSection .wb-label').first().click();
    await expect(nameInput).not.toBeFocused();
    await page.keyboard.press('Control+z');
    await expect(page.locator('.wb-ws-toast')).toContainText('fiche renomm', { timeout: 10000 });
    await expect(nameInput).toHaveValue(OLD_NAME);
    await expect
      .poll(() => diskState(launched.dataDir), { timeout: 15000 })
      .toEqual({ name: OLD_NAME, ch1: [OLD_NAME], ch2: [OLD_NAME] });

    // 3. Chapitre 1 affiche : l'ancien nom est dans le texte.
    await page.locator('#tabs .tab').filter({ hasText: CH1 }).first().click();
    await expect(page.locator('#editor')).toBeVisible({ timeout: 30000 });
    await expect.poll(() => editorMentions(page)).toEqual([OLD_NAME]);
    await expect.poll(() => editorParagraphs(page)).toEqual(CH1_TEXT);

    // 4. Ctrl+Z dans le texte : le nouveau nom ne revient pas.
    await caretAtEnd(page);
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(1500);
    expect(await editorMentions(page)).toEqual([OLD_NAME]);
    expect(await editorParagraphs(page)).toEqual(CH1_TEXT);
    await expect
      .poll(() => diskState(launched.dataDir), { timeout: 8000 })
      .toEqual({ name: OLD_NAME, ch1: [OLD_NAME], ch2: [OLD_NAME] });
  } finally {
    await launched.close();
  }
});
