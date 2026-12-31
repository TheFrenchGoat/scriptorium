// tests/e2e/lecture-scenario.spec.ts
// Mode lecture des scenarios : memes pages que le PDF, sommaire, role,
// loupe, reprise et retour a l'editeur. Le scenario n'est jamais modifie.

import { expect, test, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { launchApp, readConfig } from './app';

const PROJECT = 'Essai lecture scenario';
let count = 0;

function scene(n: number) {
  const words = (part: string, length: number): string =>
    Array.from({ length }, (_, i) => 'mot' + n + part + i).join(' ') + '.';
  const line = (type: string, html: string) => ({ id: 'e' + ++count, type, html });
  return {
    id: 's' + n,
    workingTitle: n === 3 ? 'La dispute' : '',
    heading: { id: 'h' + n, type: 'scene-heading', mode: 'structured', interiorExterior: 'INT.', customInteriorExterior: '', location: 'LIEU ' + n, timeOfDay: 'JOUR' },
    elements: [
      line('action', words('a', 70)),
      line('character', n % 2 ? 'MARIE' : 'MARIE (V.O.)'),
      line('parenthetical', '(' + words('p', 3) + ')'),
      line('dialogue', '<b>' + words('d', 40) + '</b>'),
      line('character', 'PAUL'),
      line('dialogue', words('r', 30)),
      ...(n % 2 ? [line('character', 'MARIE'), line('dialogue', words('s', 10))] : []),
      line('action', words('b', 90))
    ]
  };
}

function config(title: boolean): Record<string, unknown> {
  count = 0;
  return {
    language: 'fr', theme: 'dark', currentProject: null, nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: 'screenplay', chapters: {}, world: {}, wbFormat: 2,
        wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: [],
 screenplay: {
          version: 1,
   settings: { conventionLanguage: 'fr', pageFormat: 'a4', showSceneNumbersInExport: true, boldSceneHeadings: true, enableShotElement: false },
          titlePage: { enabled: title, title: 'Mon film', authors: 'Moi', contact: 'Contact', version: '', date: '', sourceNote: '' },
   scenes: Array.from({ length: 24 }, (_, i) => scene(i + 1))
        }
      }
    },
    uiState: { [PROJECT]: { openTabs: [{ name: 's1', type: 'scene' }], activeTab: 's1', activeType: 'scene' } }
  };
}

async function open(page: Page): Promise<void> {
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
}

async function openReader(page: Page): Promise<void> {
  await page.locator('#btnReading').click();
  await expect(page.locator('.reader')).toBeVisible();
  await page.waitForTimeout(400);
}

const label = async (page: Page): Promise<string> => (await page.locator('.reader-pages').textContent()) ?? '';
const total = async (page: Page): Promise<number> => Number(/sur (\d+)/.exec(await label(page))?.[1]);

/** Texte de chaque ligne de scenario commencee sur les pages affichees. */
async function visible(page: Page): Promise<string[]> {
  await page.waitForTimeout(350);
  return page.evaluate(() => {
    const view = document.querySelector('.reader-script-window')!.getBoundingClientRect();
    return Array.from(document.querySelectorAll<HTMLElement>('.reader-script [data-el]'))
      .filter((element) => {
        const rect = element.getClientRects()[0];
        return rect && rect.left >= view.left && rect.left < view.right;
      })
      .map((element) => element.dataset.el!);
  });
}

function pdfPages(bytes: Buffer): number {
  const text = bytes.toString('latin1');
  return (text.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
}

test('Lecture d un scenario : memes pages que le PDF', async () => {
  test.setTimeout(240000);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-e2e-lecture-'));
  try {
    for (const title of [false, true]) {
      const launched = await launchApp(config(title));
      const { page } = launched;
      try {
        await open(page);
        await openReader(page);
        await page.keyboard.press('End');
        await expect(page.locator('.reader-left')).toContainText('Fin du scénario');
 const read = await total(page);
        await page.keyboard.press('Home');
 if (title) {
   await page.waitForTimeout(350);
          await expect(page.locator('.reader-script .title-page')).toContainText('Mon film');
        }
        await page.keyboard.press('Escape');
 await expect(page.locator('.reader')).toHaveCount(0);

        const target = path.join(dir, title + '.pdf');
        await launched.app.evaluate(({ dialog }, filePath) => {
 (dialog as unknown as Record<string, unknown>).showSaveDialog = async () => ({ canceled: false, filePath });
        }, target);
        await page.locator('#btnExportMenu').click();
        await page.locator('.dropdown-menu').getByText('Exporter le document').click();
 await page.locator('.export-confirm').click();
 await expect(page.locator('#infoModalMessage')).toBeVisible({ timeout: 120000 });
 expect(read, 'pages lues, page de titre ' + title).toBe(pdfPages(fs.readFileSync(target)) - (title ? 1 : 0));
      } finally {
 await launched.close();
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Lecture d un scenario : pages, sommaire, role, loupe, reprise et retour', async () => {
  test.setTimeout(180000);
  const launched = await launchApp(config(false));
  const { page } = launched;
  const stored = () => JSON.stringify((readConfig(launched.dataDir) as { projects: Record<string, { screenplay: { scenes: unknown } }> }).projects[PROJECT].screenplay.scenes);
  try {
    await open(page);
    const before = stored();
    await openReader(page);
    const pages = await total(page);
    expect(pages).toBeGreaterThan(8);
    await expect(page.locator('.reader-left')).toContainText('0 min sur environ ' + pages + ' min');

    // Chaque ligne apparait une seule fois, dans l'ordre.
    const seen: string[] = [];
    for (let i = 0; i < 80; i++) {
      seen.push(...(await visible(page)));
      if (await page.locator('.reader-turn').last().isDisabled()) break;
      await page.keyboard.press('ArrowRight');
    }
    const all = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('.reader-script [data-el]')).map((e) => e.dataset.el));
    expect(seen).toEqual(all);

    // Sommaire : numero, en-tete et titre de travail.
    await page.getByRole('button', { name: 'Sommaire' }).click();
    const item = page.locator('.reader-contents button').nth(2);
    await expect(item).toContainText('3. INT. LIEU 3');
    await expect(item).toContainText('La dispute');
    await page.locator('.reader-contents button').nth(11).click();
    expect(await visible(page)).toContain('h12');

    // Role : (V.O.) est le meme personnage ; toutes ses repliques sont marquees.
    await page.getByRole('button', { name: 'Rôle' }).click();
    const roles = page.locator('.reader-roles button');
    await expect(roles).toHaveCount(3);
    await expect(roles.nth(1)).toContainText('MARIE');
    await expect(roles.nth(1)).toContainText('36 répliques');
    await expect(roles.nth(2)).toContainText('24 répliques');
    await roles.nth(1).click();
    const marked = await page.evaluate(() => {
      const plain = getComputedStyle(document.querySelector('.reader-script .action')!).backgroundColor;
      const on = Array.from(document.querySelectorAll('.reader-script .element')).filter((e) => getComputedStyle(e).backgroundColor !== plain);
      return { dialogue: on.filter((e) => e.classList.contains('dialogue')).length, other: on.filter((e) => /mot\d+[abr]\d/.test(e.textContent ?? '')).length };
    });
    expect(marked).toEqual({ dialogue: 36, other: 0 });

    // Loupe : ni les pages ni l'endroit ne changent ; la page defile.
    await page.getByRole('button', { name: 'Affichage' }).click();
    for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Agrandir le texte' }).click();
    await expect(page.locator('.reader-display output')).toHaveText('150 %');
    expect(await total(page)).toBe(pages);
    expect(await visible(page)).toContain('h12');
    await page.keyboard.press('Escape');
    const shownBefore = await label(page);
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.locator('.reader-stage').evaluate((e) => e.scrollTop)).toBeGreaterThan(50);
    expect(await label(page)).toBe(shownBefore);

    // Reprise apres fermeture.
    await page.keyboard.press('Escape');
    await expect(page.locator('.reader')).toHaveCount(0);
    await openReader(page);
    expect(await label(page)).toBe(shownBefore);
    expect(await visible(page)).toContain('h12');

    // Page dont la premiere ligne est un paragraphe : retour au bon mot.
    let first = { id: '', text: '' };
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(350);
      first = await page.evaluate((name) => {
 const place = JSON.parse(localStorage.getItem('scriptorium.reading.' + name)!) as { chapter: string; offset: number };
 const element = document.querySelector('.reader-script [data-el="' + place.chapter + '"]')!;
        return { id: place.chapter, text: (element.textContent ?? '').slice(place.offset, place.offset + 12) };
      }, PROJECT);
      if (first.id.startsWith('e')) break;
    }
    expect(first.id).toMatch(/^e/);
    await page.keyboard.type('zzz');
    await page.getByRole('button', { name: 'Modifier ici' }).click();
    const caret = () => page.evaluate(() => {
      const selection = window.getSelection()!;
      const element = (selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement)
        ?.closest<HTMLElement>('[data-screenplay-element-id]');
      if (!element) return { id: '', text: '', seen: false };
      const range = selection.getRangeAt(0).cloneRange();
      range.setEnd(element, element.childNodes.length);
      const box = element.getBoundingClientRect();
      return { id: element.dataset.screenplayElementId, text: range.toString().slice(0, 12), seen: box.bottom > 100 && box.top < window.innerHeight };
    });
    await expect.poll(caret).toEqual({ ...first, seen: true });
    // Rien ne vient deplacer le curseur ensuite.
    await page.waitForTimeout(1200);
    expect(await caret()).toEqual({ ...first, seen: true });
    expect(stored()).toBe(before);
  } finally {
    await launched.close();
  }
});
