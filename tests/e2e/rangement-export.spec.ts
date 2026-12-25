// tests/e2e/rangement-export.spec.ts
// Menu Exporter du scenario : range en groupes.

import { expect, test } from '@playwright/test';
import { launchApp } from './app';

const PROJECT = 'Scenario rangement';

test('menu Exporter du scenario : export rapide et copie de secours', async () => {
  const launched = await launchApp({
    language: 'fr',
    currentProject: null,
    projects: {
      [PROJECT]: {
 projectType: 'screenplay', chapters: {}, world: {}, writingSessions: [], goals: [],
        screenplay: {
   version: 1,
   settings: { conventionLanguage: 'fr', pageFormat: 'a4', showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
   titlePage: { enabled: false, title: '', authors: '', contact: '', version: '', date: '', sourceNote: '' },
   scenes: []
        }
      }
    }
  });
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await page.evaluate(() => window.localStorage.setItem('scriptorium.whatsNew.lastSeenVersion', '999.0.0'));
    await page.reload();
    await card.focus();
    await expect(async () => {
      if ((await page.locator('body.editor-page').count()) === 0) await card.press('Enter', { timeout: 2000 });
      await expect(page.locator('body')).toHaveClass(/editor-page/, { timeout: 5000 });
    }).toPass({ timeout: 40000 });

    await page.locator('#btnExportMenu').click();
    await expect(page.locator('.dropdown-group-title')).toHaveText(['Export rapide', 'Copie de secours']);
  } finally {
    await launched.close();
  }
});
