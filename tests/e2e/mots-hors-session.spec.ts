// Statistiques : les mots ecrits sans session comptent aussi, une seule fois.
import { expect, test } from '@playwright/test';
import { wordsOutsideSessions } from '../../src/renderer/lib/outside-words';
import { getDateKey } from '../../src/renderer/lib/stats';
import type { WritingSession } from '../../src/shared/types';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const session = (start: string, end: string, words: number): WritingSession =>
  ({ id: start, projectName: 'A', startedAt: new Date(start).toISOString(), endedAt: new Date(end).toISOString(), durationSeconds: 600, wordsWritten: words }) as WritingSession;

test('Mots hors session : jour par jour, sans compter deux fois', () => {
  const result = wordsOutsideSessions('A', {
    '2026-12-01': 100, // 60 en session
    '2026-12-02': 30, // tout en session
    '2026-12-03': -20, // surtout efface
    '2026-12-04': 10, // session de 50 mots qui passe minuit
    '2026-12-05': 45, // 40 de cette session, 5 ensuite
    '2026-12-06': 7
  }, [
    session('2026-12-01T10:00', '2026-12-01T10:30', 60),
    session('2026-12-02T10:00', '2026-12-02T10:30', 30),
    session('2026-12-04T23:50', '2026-12-05T00:20', 50)
  ]);
  expect(result.map((entry) => getDateKey(new Date(entry.startedAt)) + ' ' + entry.wordsWritten))
    .toEqual(['2026-12-01 40', '2026-12-05 5', '2026-12-06 7']);
  expect(wordsOutsideSessions('A', undefined, [])).toEqual([]);
});

test('Mots ecrits sans session : visibles dans les deux vues', async () => {
  test.setTimeout(120000);
  const PROJECT = 'Projet hors session';
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const editor = await openProject(page, PROJECT);
    await expect(editor).toContainText('Bonjour');
    await page.waitForTimeout(2500);
    await editor.locator('p').first().click();
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(1000);
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' un deux trois quatre', { delay: 30 });

    await page.locator('#btnStats').click();
    const card = page.locator('.stats-kpi-grid');
    await expect(card).toContainText('+4');
    await expect(card).toContainText('Dont hors session');
    await expect(page.locator('.stats-words-by-day')).toContainText('4 mots');
    await page.locator('.stats-tabs button').filter({ hasText: 'Calendrier' }).click();
    await expect(page.locator('.stats-day-words')).toHaveText(['+4']);
    await page.locator('.stats-tabs button').first().click();

    await page.getByRole('button', { name: 'Tous les projets', exact: true }).click();
    await expect(card).toContainText('+4');
    await expect(page.locator('.stats-bar-label', { hasText: PROJECT })).toHaveCount(1);
  } finally {
    await launched.close();
  }
});
