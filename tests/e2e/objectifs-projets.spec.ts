// tests/e2e/objectifs-projets.spec.ts
// Objectifs, sessions et mots par jour : chaque projet garde les siens, et tous
// fonctionnent (deux romans et un scenario), meme apres un redemarrage.
import { expect, test, type Page } from '@playwright/test';
import { createDataDir, launchApp, readConfig, removeDataDir } from './app';

const A = 'Roman alpha';
const B = 'Roman beta';
const C = 'Scenario gamma';
const TARGETS: Record<string, string> = { [A]: '100', [B]: '200', [C]: '400' };
const START: Record<string, number> = { [A]: 10, [B]: 20, [C]: 40 };
const ADDED: Record<string, number> = { [A]: 1, [B]: 2, [C]: 3 };

const words = (n: number): string => Array.from({ length: n }, () => 'mot').join(' ');

function config(): Record<string, unknown> {
  const novel = (n: number) => ({
    projectType: 'novel', chapters: { 'Chapitre 1': '<p>' + words(n) + '</p>' }, world: {},
    wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: []
  });
  const chapter = { openTabs: [{ name: 'Chapitre 1', type: 'chapter' }], activeTab: 'Chapitre 1', activeType: 'chapter' };
  return {
    language: 'fr', theme: 'dark', currentProject: null, nativeSpellcheckEnabled: false,
    projects: {
      [A]: novel(START[A]),
      [B]: novel(START[B]),
      [C]: {
        projectType: 'screenplay', chapters: {}, world: {}, wbFormat: 2,
        wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: [],
 screenplay: {
          version: 1,
          settings: { conventionLanguage: 'fr', pageFormat: 'a4', showSceneNumbersInExport: true, boldSceneHeadings: true, enableShotElement: false },
          titlePage: { enabled: false, title: '', authors: '', contact: '', version: '', date: '', sourceNote: '' },
   scenes: [{
            id: 's1', workingTitle: '',
     heading: { id: 'h1', type: 'scene-heading', mode: 'structured', interiorExterior: 'INT.', customInteriorExterior: '', location: 'LIEU', timeOfDay: 'JOUR' },
     elements: [{ id: 'e1', type: 'action', html: words(START[C]) }]
          }]
        }
      }
    },
    uiState: { [A]: chapter, [B]: chapter, [C]: { openTabs: [{ name: 's1', type: 'scene' }], activeTab: 's1', activeType: 'scene' } }
  };
}

async function open(page: Page, name: string): Promise<void> {
  const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
  await expect(card).toBeVisible({ timeout: 30000 });
  await card.focus();
  await expect(async () => {
    if ((await page.locator('body.editor-page').count()) === 0) await card.press('Enter', { timeout: 2000 });
    await expect(page.locator('body')).toHaveClass(/editor-page/, { timeout: 5000 });
  }).toPass({ timeout: 40000 });
}

async function back(page: Page): Promise<void> {
  await page.locator('#btnBack').click();
  await expect(page.locator('body')).toHaveClass(/menu-page/, { timeout: 20000 });
}

async function goals(page: Page): Promise<void> {
  await page.locator('#btnStats').click();
  await page.locator('.stats-tabs button').filter({ hasText: 'Objectifs' }).click();
}

interface Stored {
  goals?: { title: string }[];
  writingSessions?: { projectName?: string; wordsWritten: number }[];
}

test('Objectifs et statistiques : chaque projet a les siens', async () => {
  test.setTimeout(240000);
  const dataDir = createDataDir();
  try {
    const first = await launchApp(config(), { dataDir });
    try {
      const page = first.page;
      await page.evaluate(() => window.localStorage.setItem('scriptorium.whatsNew.lastSeenVersion', '999.0.0'));
      await page.reload();
      for (const name of [A, B, C]) {
        await open(page, name);
        // Aucun objectif venu d'un autre projet.
        await goals(page);
        await expect(page.locator('.stats-goal')).toHaveCount(0);
        await page.getByRole('button', { name: 'Nouvel objectif' }).click();
        await page.getByPlaceholder('ex : Premier jet').fill('But ' + name);
        await page.getByRole('button', { name: 'Nombre de mots', exact: true }).click();
        await page.getByPlaceholder('ex : 80000').fill(TARGETS[name]);
        await page.getByRole('button', { name: 'Enregistrer l’objectif' }).click();
 await expect(page.locator('.stats-goal')).toHaveCount(1);
        await expect(page.locator('.stats-goal-percent')).toHaveText('10%');
        await page.keyboard.press('Escape');

        // Une session d'ecriture avec quelques mots.
        await page.locator('#btnSession').click();
        await page.locator('.session-pop .btn-primary').click();
        await page.locator(name === C ? '[data-screenplay-element-id="e1"]' : '#editor p').first().click();
 await page.keyboard.press('Control+End');
        await page.keyboard.type(' plus'.repeat(ADDED[name]), { delay: 30 });
        await page.waitForTimeout(1500);
        await page.locator('#btnSession').click();
 await page.locator('.session-pop .btn-primary').click();
        await page.getByRole('button', { name: 'Passer', exact: true }).click();
        await back(page);
      }
    } finally {
      await first.close();
    }

    // Sur le disque : un objectif, une session et un compte du jour par projet.
    const saved = readConfig(dataDir) as { projects: Record<string, Stored>; writingStats: { projects: Record<string, { history: Record<string, number> }> } };
    for (const name of [A, B, C]) {
      expect(saved.projects[name].goals?.map((goal) => goal.title), name).toEqual(['But ' + name]);
      expect(saved.projects[name].writingSessions?.map((session) => session.wordsWritten), name).toEqual([ADDED[name]]);
      expect(Object.values(saved.writingStats.projects[name].history), name).toEqual([ADDED[name]]);
    }

    // Apres redemarrage, chaque projet retrouve les siens.
    const second = await launchApp(undefined, { dataDir });
    try {
      const page = second.page;
      for (const name of [C, A, B]) {
 await open(page, name);
        await goals(page);
        await expect(page.locator('.stats-goal-title')).toHaveText(['But ' + name]);
 await expect(page.locator('.stats-goal-foot')).toContainText(String(START[name] + ADDED[name]));
        await page.locator('.stats-tabs button').filter({ hasText: 'Historique' }).click();
        await expect(page.locator('.stats-session-row')).toHaveCount(1);
 await page.keyboard.press('Escape');
        await back(page);
      }
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
