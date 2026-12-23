import { expect, test } from '@playwright/test';
import { launchApp, readConfig } from './app';
import { novelConfig, openProject } from './projet';

test('fiche: onglets et nouvelles dates', async () => {
  const config = novelConfig('Essai onglets', 'Chapitre 1', ['Texte.']);
  const projects = config['projects'] as Record<string, Record<string, unknown>>;
  const project = projects['Essai onglets'] as Record<string, unknown>;
  const stamp = '2026-12-23T10:00:00.000Z';
  project['wbFormat'] = 2;
  project['wbCategories'] = {
    character: { label: '', icon: 'A', color: '#ef4444', builtin: 'character', fields: [{ key: 'firstname', label: '', type: 'text' }] }
  };
  project['world'] = {
    item_e2e_a: { id: 'item_e2e_a', name: 'Alice', wbType: 'character', content: {}, folderId: null, tags: [], aliases: [], createdAt: stamp, updatedAt: stamp }
  };
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, 'Essai onglets');
    await page.locator('.wb-side-panel-item').filter({ hasText: 'Alice' }).click();
    const bar = page.locator('#sectionWorld .wb-sheet-tabs');
    await bar.locator('[data-sheet-tab="profile"]').click();
    await expect(page.locator('#wbPortraitSection_panel')).toBeVisible();
    await expect(page.locator('#wbRelationsSection_panel')).toBeHidden();
    await expect(page.locator('#wbField_deathdate_panel')).toBeVisible();
    await page.locator('#wbField_birthdate_panel').fill('An 342');
    await bar.locator('[data-sheet-tab="relations"]').click();
    await expect(page.locator('#wbRelationsSection_panel')).toBeVisible();
    await expect(page.locator('#wbPortraitSection_panel')).toBeHidden();
    await expect(page.locator('#wbField_birthdate_panel')).toBeHidden();
    await bar.locator('[data-sheet-tab="history"]').click();
    await expect(page.locator('#wbTimelineSection_panel')).toBeVisible();
    await bar.locator('[data-sheet-tab="mentions"]').click();
    await expect(page.locator('#wbMentionsSection_panel')).toBeVisible();
    await expect.poll(() => JSON.stringify(readConfig(app.dataDir)), { timeout: 20000 }).toContain('An 342');
  } finally {
    await app.close();
  }
});
