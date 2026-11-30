// tests/e2e/icones-boutons.spec.ts
// Lot G2e3b : icones SVG a cote des textes des boutons principaux
// (Importer, Exporter, Parametres, Atelier et ses onglets, Notes).

import { expect, test } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Projet icones boutons';

test('Boutons principaux : icones SVG presentes', async () => {
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Bonjour.']));
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });

    // Accueil : lecture seule, sans clic (la fenetre Nouveautes peut etre ouverte).
    const importButton = page.locator('#btnImportProject');
    await expect(importButton.locator('svg.ui-icon')).toHaveCount(1);
    expect(((await importButton.textContent()) || '').trim()).toBe('Importer');

    // openProject ferme la fenetre Nouveautes puis ouvre le projet.
    await openProject(page, PROJECT);

    const settingsButton = page.locator('#btnSettingsToggle');
    await expect(settingsButton).toBeVisible({ timeout: 30000 });
    await expect(settingsButton.locator('svg.ui-icon')).toHaveCount(1);
    await expect(page.locator('#btnExportMenu svg.ui-icon')).toHaveCount(1);

    const notesButton = page.locator('.toolbar-notes-btn');
    await expect(notesButton.locator('svg.ui-icon')).toHaveCount(1);
    const notesText = (await notesButton.textContent()) || '';
    expect(notesText.includes(String.fromCodePoint(0x1F5D2))).toBe(false);

    const workshopButton = page.locator('#btnWbWorkspace');
    await expect(workshopButton.locator('svg.ui-icon')).toHaveCount(1);
    await workshopButton.dispatchEvent('click');
    const tabs = page.locator('.wb-ws-tab');
    await expect.poll(() => tabs.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    const tabCount = await tabs.count();
    await expect(page.locator('.wb-ws-tab svg.ui-icon')).toHaveCount(tabCount);
  } finally {
    await launched.close();
  }
});
