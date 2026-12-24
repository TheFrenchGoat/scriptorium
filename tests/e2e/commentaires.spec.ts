// tests/e2e/commentaires.spec.ts
// Panneau Notes (lot C, C2) : un commentaire supprime revient avec le bouton
// Annuler du message (texte du commentaire et marquage du passage), Retablir
// le retire de nouveau, et Ctrl+Z dans le texte ne remet pas un marquage seul.

import { expect, test, type Page } from '@playwright/test';
import { launchApp, readConfig } from './app';
import { caretAtEnd, chapterHtml, editorParagraphs } from './projet';

const WHATS_NEW_KEY = 'scriptorium.whatsNew.lastSeenVersion';
const NOTES_OPEN_KEY = 'scriptorium.notesPanelOpen';
const PROJECT = 'Essai commentaires';
const CHAPTER = 'Chapitre 1';
const COMMENT_ID = 'ce2etest1';
const MARK = '#editor [data-comment-id="' + COMMENT_ID + '"]';
const ITEM = '.notes-panel [data-comment-item="' + COMMENT_ID + '"]';
const TEXT = ['Il pleut.', 'Marie ouvre la porte du jardin.'];

interface DiskState {
  marked: boolean;
  comments: number;
}

// Reglages initiaux : un roman d'un chapitre dont un passage est commente, chapitre ouvert.
function commentConfig(): Record<string, unknown> {
  const html = '<p>Il pleut.</p><p>Marie <span data-comment-id="' + COMMENT_ID + '">ouvre la porte</span> du jardin.</p>';
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: 'novel',
        chapters: { [CHAPTER]: html },
        chapterComments: {
          [CHAPTER]: [
            { id: COMMENT_ID, text: 'Verifier la porte', excerpt: 'ouvre la porte', created: 1700000000000 }
          ]
        },
        world: {},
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
        openTabs: [{ name: CHAPTER, type: 'chapter' }],
        activeTab: CHAPTER,
        activeType: 'chapter'
      }
    }
  };
}

// Ouvre le projet depuis l'ecran d'accueil, panneau Notes affiche.
async function openWithNotes(page: Page): Promise<void> {
  const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
  await expect(card).toBeVisible({ timeout: 30000 });
  await page.evaluate(
    (keys) => {
      window.localStorage.setItem(keys[0], '999.0.0');
      window.localStorage.setItem(keys[1], '1');
    },
    [WHATS_NEW_KEY, NOTES_OPEN_KEY]
  );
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
  await expect(page.locator('#editor')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.notes-panel')).toBeVisible({ timeout: 30000 });
}

async function markCount(page: Page): Promise<number> {
  return page.locator(MARK).count();
}

async function itemCount(page: Page): Promise<number> {
  return page.locator(ITEM).count();
}

// Etat enregistre sur le disque : passage marque, nombre de commentaires portant l'identifiant.
function diskState(dataDir: string): DiskState | null {
  try {
    const config = readConfig(dataDir);
    const html = chapterHtml(config, PROJECT, CHAPTER);
    if (html === null) return null;
    const root = config as { projects?: Record<string, { chapterComments?: Record<string, unknown> }> } | null;
    const list = root?.projects?.[PROJECT]?.chapterComments?.[CHAPTER];
    const comments = Array.isArray(list)
      ? list.filter((item) => (item as { id?: unknown } | null)?.id === COMMENT_ID).length
      : 0;
    return { marked: html.includes(COMMENT_ID), comments };
  } catch {
    return null;
  }
}

test('Commentaire supprime : Annuler et Retablir depuis le message', async () => {
  const launched = await launchApp(commentConfig());
  try {
    const page = launched.page;
    await openWithNotes(page);
    const toast = page.locator('.project-history-toast');
    const action = toast.locator('.project-history-toast-action');
    await expect.poll(() => editorParagraphs(page)).toEqual(TEXT);
    await expect.poll(() => markCount(page)).toBe(1);
    await expect.poll(() => itemCount(page)).toBe(1);

    // 1. Suppression en deux clics (le second confirme) : le texte ne change pas.
    const remove = page.locator(ITEM).getByRole('button', { name: 'Supprimer le commentaire' });
    await remove.click();
    await expect(remove).toContainText('Supprimer');
    await remove.click();
    await expect.poll(() => itemCount(page)).toBe(0);
    await expect.poll(() => markCount(page)).toBe(0);
    await expect.poll(() => editorParagraphs(page)).toEqual(TEXT);
    await expect(toast).toContainText('Commentaire supprim');
    await expect(action).toContainText('Annuler');
    await expect.poll(() => diskState(launched.dataDir), { timeout: 8000 }).toEqual({ marked: false, comments: 0 });

    // 2. Annuler : le commentaire et le marquage de son passage reviennent.
    await action.click();
    await expect.poll(() => itemCount(page)).toBe(1);
    await expect.poll(() => markCount(page)).toBe(1);
    await expect.poll(() => editorParagraphs(page)).toEqual(TEXT);
    await expect(toast).toContainText('Suppression du commentaire');
    await expect.poll(() => diskState(launched.dataDir), { timeout: 8000 }).toEqual({ marked: true, comments: 1 });

    // 3. Retablir : de nouveau supprime.
    await expect(action).toContainText('tablir');
    await action.click();
    await expect.poll(() => itemCount(page)).toBe(0);
    await expect.poll(() => markCount(page)).toBe(0);
    await expect.poll(() => editorParagraphs(page)).toEqual(TEXT);
    await expect.poll(() => diskState(launched.dataDir), { timeout: 8000 }).toEqual({ marked: false, comments: 0 });

    // 4. Ctrl+Z dans le texte : la suppression n'est pas une etape du texte.
    await caretAtEnd(page);
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(1500);
    expect(await markCount(page)).toBe(0);
    expect(await itemCount(page)).toBe(0);
    expect(await editorParagraphs(page)).toEqual(TEXT);
  } finally {
    await launched.close();
  }
});
