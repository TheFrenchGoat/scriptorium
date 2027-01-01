// Barre d outils personnalisable : masquer, deplacer, clic droit, et choix gardes au redemarrage.
import { expect, test, type Page } from '@playwright/test';
import { TOOLBAR_ITEMS, toolbarOrder } from '../../src/renderer/lib/toolbar-layout';
import { createDataDir, launchApp, removeDataDir } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet barre perso';
const TOP = '.toolbar > ';

test('Ordre : blocs inconnus ignores, blocs manquants a leur place d origine', () => {
  const ids = (saved: unknown): string[] => toolbarOrder(saved).map((item) => item.id);
  const origin = TOOLBAR_ITEMS.map((item) => item.id);
  expect(ids(undefined)).toEqual(origin);
  expect(ids(['inconnu', 'history', 'history'])).toEqual(origin);
  expect(ids(origin.filter((id) => id !== 'drafts'))).toEqual(origin);
  expect([...ids(['focus', 'notes'])].sort()).toEqual([...origin].sort());
});

const marks = (page: Page): Promise<string[]> =>
  page.locator('.toolbar > i[data-item]').evaluateAll((list) => list.map((item) => (item as HTMLElement).dataset.item ?? ''));

test('Barre d outils : masquer, deplacer et retrouver ses choix', async () => {
  test.setTimeout(180000);
  const dataDir = createDataDir();
  try {
    const first = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']), { dataDir });
    try {
      const page = first.page;
      await openProject(page, PROJECT);
      await page.setViewportSize({ width: 1536, height: 800 });
      const origin = await marks(page);
      expect(origin).toEqual(TOOLBAR_ITEMS.filter((item) => item.only !== 'screenplay').map((item) => item.id));

      // Clic droit : masquer le bouton vise, puis ouvrir la personnalisation.
      await page.locator('#btnDrafts').click({ button: 'right' });
      await page.locator('.toolbar-menu button').first().click();
      await expect(page.locator('#btnDrafts')).toHaveCount(0);
      await page.locator('#btnRepetitions').click({ button: 'right' });
      await page.locator('.toolbar-menu button').last().click();
      await expect(page.locator('[data-tab="toolbar"]')).toHaveAttribute('aria-selected', 'true');

      const row = (id: string) => page.locator('.toolbar-choice-zone li[data-item="' + id + '"]');
      await expect(row('drafts').locator('input')).not.toBeChecked();
      await row('drafts').locator('input').check();
      await expect(page.locator('#btnDrafts')).toHaveCount(1);

      // Fleche, puis poignee a la souris.
      await row('notes').locator('button').first().click();
      expect((await marks(page)).slice(-6)).toEqual(['dictionary', 'repetitions', 'notes', 'drafts', 'session', 'focus']);
      await row('size').locator('.toolbar-choice-grip').dragTo(row('history'));
      await expect.poll(async () => (await marks(page))[0]).toBe('size');

      // Session masquee : son bouton disparait ; barre simple ; retour a l origine.
      await row('session').locator('input').uncheck();
      await expect(page.locator('#btnSession')).toBeHidden();
      await page.getByRole('button', { name: 'Barre simple', exact: true }).click();
      await expect(page.locator(TOP + '.toolbar-font-size-control')).toHaveCount(0);
      await expect(page.locator('#btnSession')).toBeVisible();
      await page.getByRole('button', { name: 'Rétablir l’origine', exact: true }).click();
      expect(await marks(page)).toEqual(origin);

      await row('superscript').locator('input').uncheck();
      await row('align').locator('input').uncheck();
      await row('replace').locator('button').first().click();
      await page.waitForTimeout(800);
    } finally {
      await first.close();
    }

    const second = await launchApp(undefined, { dataDir });
    try {
      const page = second.page;
      await openProject(page, PROJECT);
      const kept = await marks(page);
      expect(kept).not.toContain('superscript');
      expect(kept).not.toContain('align');
      expect(kept.indexOf('replace')).toBe(kept.indexOf('search') - 1);
      // La barre masquee en partie met toujours le texte en forme.
      await page.locator('#editor p').first().click({ clickCount: 3 });
      await page.locator('.toolbar button strong').click();
      await expect(page.locator('#editor :is(b, strong)')).toHaveCount(1);
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
