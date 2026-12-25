import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

test('Barre du bas : pourcentage de zoom et retour a 100 %', async () => {
  const launched = await launchApp(novelConfig('Projet zoom', 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const editor = await openProject(page, 'Projet zoom');
    const zoom = page.locator('#zoomStatus');
    await expect(zoom).toHaveText('100 %');
    await editor.click();
    await page.keyboard.press('Control++');
    await expect(zoom).not.toHaveText('100 %');
    await zoom.click();
    await expect(zoom).toHaveText('100 %');
  } finally {
    await launched.close();
  }
});
