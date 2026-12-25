// La barre d outils d un roman tient sans defilement sur 1536 px de large.
import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet largeur barre';

test('Barre d outils sans defilement a 1536 px', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await page.setViewportSize({ width: 1536, height: 750 });
    await expect(page.locator('.toolbar-session-slot button')).toBeVisible();
    const mesure = () => page.locator('.toolbar').evaluate((bar) => bar.scrollWidth - bar.clientWidth);
    await expect.poll(mesure).toBeLessThanOrEqual(0);
  } finally {
    await launched.close();
  }
});
