// tests/e2e/comparaison-fenetre.spec.ts
// Lot H2 : fenetre de comparaison d une version avec le texte actuel.
// Une version nommee est placee dans le dossier de donnees temporaire du
// test (jamais dans les vraies donnees). Le test ouvre Parametres, onglet
// Sauvegardes, Apercu de la version, puis Comparer sur le chapitre : les mots
// ajoutes sont soulignes (ins), les mots supprimes barres (del).

import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { createDataDir, launchApp, removeDataDir } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Essai comparaison';
const VERSION = 'Version test';
const APERCU = 'Aper' + String.fromCharCode(231) + 'u';

// Version nommee d il y a une heure : nom 2026-12-01T09-00-00-000Z-version.json.
function writeVersion(dataDir: string): void {
  const savedAt = new Date(Date.now() - 3600000).toISOString();
  const stamp = savedAt.split(':').join('-').split('.').join('-');
  const dir = path.join(dataDir, 'backups', PROJECT);
  fs.mkdirSync(dir, { recursive: true });
  const projectData = {
    projectType: 'novel',
    chapters: { 'Chapitre 1': '<p>Il pleut fort.</p>' },
    world: {},
    wbFolders: [],
    wbRelationTypes: [],
    wbRelations: [],
    wbTimeline: [],
    writingSessions: [],
    goals: []
  };
  const content = JSON.stringify({ savedAt, label: VERSION, projectData });
  fs.writeFileSync(path.join(dir, stamp + '-version.json'), content, 'utf8');
}

test('Comparaison : fenetre de l apercu, mots ajoutes et supprimes', async () => {
  test.setTimeout(120000);
  const dataDir = createDataDir();
  writeVersion(dataDir);
  const launched = await launchApp(novelConfig(PROJECT, 'Chapitre 1', ['Il neige vraiment fort.']), { dataDir });
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    await page.locator('#btnSettingsToggle').click();
    await page.locator('[data-tab="backups"]').click();

    const version = page.locator('li.backup-item').filter({ hasText: VERSION });
    await expect(version).toHaveCount(1, { timeout: 30000 });
    await version.getByRole('button', { name: APERCU }).click();

    const row = page.locator('li.backup-item').filter({ hasText: 'Chapitre 1' });
    await expect(row).toHaveCount(1, { timeout: 30000 });
    await row.getByRole('button', { name: 'Comparer' }).click();

    const added = page.locator('ins.backup-compare-added');
    const removed = page.locator('del.backup-compare-removed');
    await expect(added.first()).toBeVisible({ timeout: 30000 });
    await expect(removed.first()).toBeVisible({ timeout: 30000 });
    const addedText = (await added.allTextContents()).join(' ');
    const removedText = (await removed.allTextContents()).join(' ');
    expect(addedText).toContain('neige');
    expect(addedText).toContain('vraiment');
    expect(removedText).toContain('pleut');
    expect(addedText.includes('fort')).toBe(false);
    expect(removedText.includes('fort')).toBe(false);
    await expect(page.locator('.backup-compare-text')).toContainText('fort.');
  } finally {
    await launched.close();
    removeDataDir(dataDir);
  }
});
