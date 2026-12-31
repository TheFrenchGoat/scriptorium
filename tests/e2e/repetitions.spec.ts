// tests/e2e/repetitions.spec.ts
// Detecteur de repetitions : calcul, surlignage, liste, ecart, mots ignores,
// roman et scenario. Le texte n'est jamais modifie.

import { expect, test, type Page } from '@playwright/test';
import { findRepetitions, repetitionKey } from '../../src/renderer/lib/repetitions';
import { launchApp, readConfig } from './app';
import { chapterHtml, novelConfigChapters, openProject, switchToChapter } from './projet';

const PROJECT = 'Projet repetitions';
const STAMP = '2026-01-01T00:00:00.000Z';
const FAR = Array.from({ length: 60 }, (_, i) => 'w' + 'abcdefghij'[i % 10] + 'klmnop'[Math.floor(i / 10)] + 'z').join(' ');
const TEXTS = [
  'La maison dormait. Il regarde la maison, puis Alice regardait les maisons.',
  'Alice ouvre la lanterne. ' + FAR + ' La lanterne brille.'
];

const words = (texts: string[], distance: number, more = {}): string[] =>
  findRepetitions(texts, { distance, ...more }).map((group) => group.label + ':' + group.spots.length);

test('Calcul : ecart, pluriels, petits mots, noms et mots ignores', () => {
  expect(words(['Le chat voit le chat et les chats.'], 25)).toEqual(['chat:3']);
  expect(words(['Une porte. ' + FAR, 'Une porte.'], 50)).toEqual([]);
  expect(words(['Une porte. ' + FAR, 'Une porte.'], 100)).toEqual(['porte:2']);
  expect(words(['Alice voit Alice. La forêt. La forêt.'], 25, { names: ['Alice', 'La Forêt noire'] })).toEqual(['forêt:2']);
  expect(words(['La Forêt. La Forêt.'], 25, { names: ['La Forêt noire'] })).toEqual([]);
  expect(words(['Un chat, un chat.'], 25, { ignored: new Set(['chat']) })).toEqual([]);
  expect(repetitionKey('chevaux')).toBe('cheval');
  expect(repetitionKey('bateaux')).toBe('bateau');
  expect(repetitionKey('fils')).toBe('fils');
  const [group] = findRepetitions(['L’arbre.', 'Un arbre'], { distance: 25 });
  expect(group.spots).toEqual([{ block: 0, start: 2, end: 7 }, { block: 1, start: 3, end: 8 }]);
});

const painted = (page: Page, name: string): Promise<string[]> => page.evaluate((key) => {
  const found = (CSS as unknown as { highlights: Map<string, Iterable<Range>> }).highlights.get(key);
  return found ? Array.from(found).map((range) => range.toString()) : [];
}, name);
const ALL = 'scriptorium-repetition';
const CHOSEN = 'scriptorium-repetition-choisie';

test('Roman : liste, surlignage, ecart, mot ignore, un seul panneau, texte intact', async () => {
  const alice = { id: 'item_e2e_a', name: 'Alice', wbType: 'character', content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
  const launched = await launchApp(novelConfigChapters(PROJECT, [['Un', TEXTS], ['Deux', ['Rien ici.']]], { wbFormat: 2, world: { item_e2e_a: alice } }));
  try {
    const page = launched.page;
    const editor = await openProject(page, PROJECT);
    const before = await editor.innerText();
    await page.locator('#btnRepetitions').click();
    const panel = page.locator('.repetitions-panel');
    const row = (label: string) => panel.locator('.repetitions-word').filter({ hasText: label });

    // Verbe conjugue et pluriel regroupes, nom de fiche ecarte.
    await expect(row('maison')).toContainText('3');
    await expect(row('regard')).toContainText('2');
    await expect(row('Alice')).toHaveCount(0);
    await expect(row('lanterne')).toHaveCount(0);
    await expect.poll(() => painted(page, ALL)).toEqual(['maison', 'maison', 'maisons', 'regarde', 'regardait']);

    await panel.getByRole('button', { name: '100', exact: true }).click();
    await expect(row('lanterne')).toContainText('2');

    // Un clic selectionne la premiere, le suivant la deuxieme.
    await row('maison').click();
    await expect.poll(() => painted(page, CHOSEN)).toEqual(['maison', 'maison', 'maisons']);
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('maison');
    await panel.locator('.repetitions-prev').click();
    await expect(row('maison')).toContainText('3 / 3');
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('maisons');
    expect(await editor.innerText()).toBe(before);

    // La liste suit la frappe.
    await page.keyboard.type('cabanes');
    await expect(row('maison')).toContainText('2');
    await page.keyboard.press('Control+z');
    await expect(row('maison')).toContainText('3');

    await row('regard').click();
    await panel.locator('.repetitions-ignore').click();
    await expect(row('regard')).toHaveCount(0);
    await panel.locator('.repetitions-restore').click();
    await expect(row('regard')).toHaveCount(1);

    await switchToChapter(page, 'Deux');
    await expect(panel.locator('.repetitions-summary')).toContainText('Aucune');
    await switchToChapter(page, 'Un');

    // Synonymes : le dictionnaire prend la place du volet.
    await row('maison').click();
    await panel.locator('.repetitions-synonyms').click();
    await expect(page.locator('.dico-panel input')).toHaveValue('maison');
    await expect(panel).toHaveCount(0);
    expect(await painted(page, ALL)).toEqual([]);
    expect(await painted(page, CHOSEN)).toEqual([]);
    for (const other of ['.toolbar-notes-btn', '#btnDrafts']) {
      await page.locator('#btnRepetitions').click();
      await expect(panel).toBeVisible();
      await expect(page.locator('.notes-panel, .dico-panel')).toHaveCount(1);
      await page.locator(other).click();
      await expect(panel).toHaveCount(0);
      await expect(page.locator('.notes-panel, .dico-panel')).toHaveCount(1);
    }
    // L'ecart choisi est garde.
    await page.locator('#btnRepetitions').click();
    await expect(panel.getByRole('button', { name: '100', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(chapterHtml(readConfig(launched.dataDir), PROJECT, 'Un')).not.toContain('highlight');
  } finally {
    await launched.close();
  }
});

test('Scenario : scene ouverte, sans les noms de personnages', async () => {
  const line = (id: string, type: string, html: string) => ({ id, type, html });
  const scene = (id: string, elements: unknown[]) => ({
    id, workingTitle: '', elements,
    heading: { id: 'h' + id, type: 'scene-heading', mode: 'structured', interiorExterior: 'INT.', customInteriorExterior: '', location: 'LIEU', timeOfDay: 'JOUR' }
  });
  const launched = await launchApp({
    language: 'fr', theme: 'dark', currentProject: null, nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: 'screenplay', chapters: {}, world: {}, wbFormat: 2,
        wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: [],
 screenplay: {
          version: 1,
   settings: { conventionLanguage: 'fr', pageFormat: 'a4', showSceneNumbersInExport: true, boldSceneHeadings: true, enableShotElement: false },
          titlePage: { enabled: false, title: '', authors: '', contact: '', version: '', date: '', sourceNote: '' },
          scenes: [
            scene('s1', [line('a', 'action', 'Marie ouvre le coffre. Marie recule.'), line('b', 'character', 'MARIE'), line('c', 'dialogue', 'Un <b>cof</b>fre vide.'), line('d', 'character', 'MARIE')]),
     scene('s2', [line('e', 'action', 'Un couteau, un couteau.')])
   ]
 }
      }
    },
    uiState: { [PROJECT]: { openTabs: [{ name: 's1', type: 'scene' }], activeTab: 's1', activeType: 'scene' } }
  });
  try {
    const page = launched.page;
    const card = page.locator('#projectsList [role=button][aria-label="' + PROJECT + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await page.evaluate(() => window.localStorage.setItem('scriptorium.whatsNew.lastSeenVersion', '999.0.0'));
    await page.reload();
    await expect(card).toBeVisible({ timeout: 30000 });
    await card.focus();
    await expect(async () => {
      if ((await page.locator('body.editor-page').count()) === 0) await card.press('Enter', { timeout: 2000 });
      await expect(page.locator('body')).toHaveClass(/editor-page/, { timeout: 5000 });
    }).toPass({ timeout: 40000 });
    await expect(page.locator('.screenplay-editor')).toBeVisible({ timeout: 30000 });
    await page.locator('#btnRepetitions').click();
    await expect(page.locator('.repetitions-word')).toHaveText(['coffre2']);
    await expect.poll(() => painted(page, ALL)).toEqual(['coffre', 'coffre']);

    // Du mot repete au synonyme, puis au remplacement, dans la scene.
    await page.locator('.repetitions-word').click();
    await page.locator('.repetitions-synonyms').click();
    const swap = page.locator('.dico-replace').first();
    await expect(swap).toBeVisible({ timeout: 60000 });
    const word = ((await swap.getAttribute('aria-label')) ?? '').replace('Remplacer par : ', '');
    await swap.click();
    const action = page.locator('[data-screenplay-element-id="a"]');
    await expect(action).toHaveText('Marie ouvre le ' + word + '. Marie recule.');
    await expect.poll(() => JSON.stringify(readConfig(launched.dataDir)), { timeout: 20000 }).toContain('Marie ouvre le ' + word);
    await page.keyboard.press('Control+z');
    await expect(action).toHaveText('Marie ouvre le coffre. Marie recule.');
  } finally {
    await launched.close();
  }
});
