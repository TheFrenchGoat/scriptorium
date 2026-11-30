// tests/e2e/theme-noel.spec.ts
// Lot G1 : theme Noel. Annonce unique dans l editeur et bouton Essayer,
// grand bouton Noel avec la case Neige dans les Parametres, neige affichee,
// theme et neige gardes apres un redemarrage, annonce non repetee.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createDataDir, launchApp, readConfig, removeDataDir } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet theme Noel';
const NOEL = 'No' + String.fromCharCode(235) + 'l';

// Ouvre les Parametres de l editeur et affiche l onglet qui contient les themes.
async function showThemeChoices(page: Page): Promise<void> {
  await page.locator('#btnSettingsToggle').click();
  const wide = page.locator('.settings-theme-wide');
  await page.waitForTimeout(300);
  if (!(await wide.isVisible())) {
    const tabs = page.locator('.settings-tabs button');
    const count = await tabs.count();
    for (let i = 0; i < count; i += 1) {
      await tabs.nth(i).click();
      await page.waitForTimeout(200);
      if (await wide.isVisible()) break;
    }
  }
  await expect(wide).toBeVisible({ timeout: 5000 });
}

function savedTheme(config: unknown): unknown {
  if (!config || typeof config !== 'object') return null;
  return Reflect.get(config, 'theme');
}

test('Theme Noel : annonce, choix, neige et redemarrage', async () => {
  const dataDir = createDataDir();
  try {
    const first = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']), {
      dataDir,
      showChristmasAnnounce: true
    });
    try {
      const page = first.page;
      await openProject(page, PROJECT);

      const announce = page.locator('.christmas-announce');
      await expect(announce).toBeVisible({ timeout: 10000 });
      await page.locator('.christmas-announce-try').click();
      await expect(announce).toHaveCount(0);
      await expect(page.locator('body')).toHaveClass(/christmas/);
      await expect(page.locator('.christmas-snow')).toHaveCount(0);

      await showThemeChoices(page);
      const wide = page.locator('.settings-theme-wide');
      const button = wide.locator('.settings-theme-btn');
      await expect(button).toHaveClass(/active/);
      await expect(button.locator('.settings-theme-name')).toHaveText(NOEL);
      const snowBox = wide.locator('input[type="checkbox"]');
      await expect(snowBox).not.toBeChecked();
      await snowBox.check();
      await expect(snowBox).toBeChecked();
      await expect(page.locator('.christmas-snow')).toHaveCount(1);
      expect(await page.locator('.christmas-flake').count()).toBeGreaterThan(10);
      await snowBox.uncheck();
      await expect(page.locator('.christmas-snow')).toHaveCount(0);
      await snowBox.check();
      await expect(page.locator('.christmas-snow')).toHaveCount(1);
      await page.waitForTimeout(1000);
    } finally {
      await first.close();
    }
    expect(savedTheme(readConfig(dataDir))).toBe('christmas');

    const second = await launchApp(undefined, { dataDir, showChristmasAnnounce: true });
    try {
      const page = second.page;
      await expect(page.locator('body')).toHaveClass(/christmas/, { timeout: 30000 });
      await expect(page.locator('.christmas-snow')).toHaveCount(1);
      await openProject(page, PROJECT);
      await page.waitForTimeout(1500);
      await expect(page.locator('.christmas-announce')).toHaveCount(0);
      await expect(page.locator('.christmas-snow')).toHaveCount(1);
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
