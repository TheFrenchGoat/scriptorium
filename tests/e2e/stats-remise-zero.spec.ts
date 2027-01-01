// Parametres, Sessions et minuteur : remise a zero des statistiques.
import { expect, test, type Page } from '@playwright/test';
import { getDateKey } from '../../src/renderer/lib/stats';
import { createDataDir, launchApp, readConfig, removeDataDir } from './app';
import { novelConfig, openProject } from './projet';

const A = 'Projet remise A';
const B = 'Projet remise B';
const TODAY = getDateKey(new Date());

interface Stored {
  projects: Record<string, { writingSessions?: unknown[]; goals?: unknown[]; chapters: Record<string, string> }>;
  writingStats: { projects: Record<string, { history: Record<string, number> }> };
}

function config(): Record<string, unknown> {
  const base = novelConfig(A, 'Chapitre 1', ['Bonjour tout le monde.']) as Record<string, unknown> & { projects: Record<string, Record<string, unknown>> };
  const source = base.projects[A];
  const now = new Date().toISOString();
  const make = (name: string) => ({
    ...structuredClone(source),
    writingSessions: [{ id: 's-' + name, projectName: name, source: 'manual', startedAt: now, endedAt: now, durationSeconds: 600, wordsWritten: 12 }],
    goals: [{ id: 'g-' + name, title: 'But ' + name, deadline: null, progressMode: 'words', targetWords: 100, createdAt: now, updatedAt: now }]
  });
  return {
    ...base,
    projects: { [A]: make(A), [B]: make(B) },
    writingStats: { projects: Object.fromEntries([A, B].map((name) => [name, { baselineDate: '2026-12-01', baselineWords: 0, history: { '2026-12-01': 4 }, dailyGoal: null }])) }
  };
}

async function reset(page: Page, button: string, answer: string): Promise<void> {
  await page.locator('#statsReset').getByRole('button', { name: button, exact: true }).click();
  await page.getByRole('button', { name: answer, exact: true }).last().click();
}

test('Remise a zero des statistiques : ce projet, puis tous', async () => {
  test.setTimeout(120000);
  const dataDir = createDataDir();
  const read = (): Stored => readConfig(dataDir) as Stored;
  const sessions = (): number[] => [A, B].map((name) => read().projects[name].writingSessions?.length ?? 0);
  try {
    const launched = await launchApp(config(), { dataDir });
    try {
      const page = launched.page;
      await openProject(page, A);
      await page.locator('#btnSettingsToggle').click();
      await page.locator('[data-tab="sessions"]').click();

      await reset(page, 'Remettre à zéro ce projet', 'Annuler');
      await page.waitForTimeout(500);
      expect(sessions()).toEqual([1, 1]);

      const ok = 'Confirmer';
      await reset(page, 'Remettre à zéro ce projet', ok);
      await expect(page.getByText('Les statistiques sont remises à zéro.')).toBeVisible();
      await expect.poll(sessions).toEqual([0, 1]);
      await expect.poll(() => read().writingStats.projects[A].history).toEqual({ [TODAY]: 0 });
      expect(read().writingStats.projects[B].history).toEqual({ '2026-12-01': 4 });
      await page.keyboard.press('Escape');

      await reset(page, 'Remettre à zéro tous les projets', ok);
      await expect.poll(sessions).toEqual([0, 0]);
      await expect.poll(() => read().writingStats.projects[B].history).toEqual({ [TODAY]: 0 });
      for (const name of [A, B]) {
        expect(read().projects[name].goals).toHaveLength(1);
        expect(JSON.stringify(read().projects[name].chapters)).toContain('Bonjour tout le monde.');
      }
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');

      // On repart de zero : seuls les nouveaux mots comptent.
      await page.locator('#editor p').first().click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type(' encore deux', { delay: 30 });
      await page.locator('#btnStats').click();
      await expect(page.locator('.stats-kpi-grid')).toContainText('+2');
    } finally {
      await launched.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
