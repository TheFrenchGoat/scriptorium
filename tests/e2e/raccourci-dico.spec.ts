import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

test('Raccourci du dictionnaire : Ctrl+D ouvre et ferme le panneau', async () => {
  const launched = await launchApp(novelConfig('Projet raccourci dico', 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const editor = await openProject(page, 'Projet raccourci dico');
    await editor.click();
    await page.keyboard.press('Control+d');
    await expect(page.locator('.dico-panel')).toBeVisible();
    await page.keyboard.press('Control+d');
    await expect(page.locator('.dico-panel')).toHaveCount(0);
  } finally {
    await launched.close();
  }
});
