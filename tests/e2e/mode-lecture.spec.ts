// tests/e2e/mode-lecture.spec.ts
// Mode lecture : pages, chapitres, reglages, reprise, retour a l'editeur.
// Le texte du roman n'est jamais modifie.

import { test, expect, type Page } from '@playwright/test';
import { launchApp, readConfig } from './app';
import { chapterHtml, novelConfigChapters, openProject } from './projet';

const PROJECT = 'Essai lecture';
// Chaque suite de mots est unique : deux pages ne commencent jamais pareil.
const phrase = (n: number, part: number): string =>
  Array.from({ length: 22 }, (_, word) => 'mot' + n + 'x' + part + 'x' + word).join(' ') + '. ';
const paragraphs = (from: number, count: number): string[] =>
  Array.from({ length: count }, (_, i) => [1, 2, 3].map((part) => phrase(from + i, part)).join('').trim());

function config(): Record<string, unknown> {
  const base = novelConfigChapters(PROJECT, [
    ['Premier', paragraphs(100, 40)],
    ['Deuxieme', paragraphs(200, 40)],
    ['Vide', []]
  ], { exportSettings: { content: { dropCaps: true } } });
  const chapters = (base.projects as Record<string, { chapters: Record<string, string> }>)[PROJECT].chapters;
  chapters.Premier =
    '<p><span class="wb-mention type-character" data-wb-key="x">Othos</span> mit un genou a terre, ' +
    '<mark class="grammar-error">sans</mark> un <span data-comment-id="c1">bruit</span>.</p><p>***</p>' + chapters.Premier;
  return base;
}

const reader = (page: Page) => page.locator('.reader');
const pagesLabel = (page: Page) => page.locator('.reader-pages');

/** Texte dont le debut est visible sur la page affichee. */
async function firstVisible(page: Page): Promise<string> {
  await page.waitForTimeout(350);
  return page.evaluate(() => {
    const view = document.querySelector('.reader-window')!.getBoundingClientRect();
    const walker = document.createTreeWalker(document.querySelector('.reader-flow')!, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (let i = 0; i < node.length; i++) {
 const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getBoundingClientRect();
 if (rect.width > 0 && rect.left >= view.left - 2 && rect.right <= view.right + 2) return node.data.slice(i, i + 60);
      }
    }
    return '';
  });
}

async function openReader(page: Page): Promise<void> {
  await page.locator('#btnReading').click();
  await expect(reader(page)).toBeVisible();
  await expect(pagesLabel(page)).toContainText('sur');
}

test('Mode lecture : pages, reprise, reglages et retour a l editeur', async () => {
  test.setTimeout(180000);
  const launched = await launchApp(config());
  const { page } = launched;
  try {
    await openProject(page, PROJECT);
    const before = chapterHtml(readConfig(launched.dataDir), PROJECT, 'Deuxieme');

    // Le bouton est entre Statistiques et Exporter.
    const left = async (id: string) => (await page.locator(id).boundingBox())!.x;
    expect(await left('#btnStats')).toBeLessThan(await left('#btnReading'));
    expect(await left('#btnReading')).toBeLessThan(await left('#btnExportMenu'));

    await openReader(page);
    const flow = page.locator('.reader-flow');
    await expect(flow.locator('h2')).toHaveText('Premier');
    await expect(flow).toContainText('Othos mit un genou a terre, sans un bruit.');
    await expect(flow.locator('.wb-mention, .grammar-error, [data-comment-id]')).toHaveCount(0);
    await expect(flow.locator('.dropcap')).toHaveText('O');
    await expect(flow.locator('.separator')).toHaveCount(1);
    await expect(page.locator('.reader-turn').first()).toBeDisabled();

    // Rien ne depasse de la page, ni en hauteur ni en largeur.
    const outside = await page.evaluate(() => {
      const view = document.querySelector('.reader-window')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.reader-flow p')).filter((p) =>
        Array.from(p.getClientRects()).some((r) => r.top < view.top - 2 || r.bottom > view.bottom + 2)).length;
    });
    expect(outside).toBe(0);

    // Toutes les pages s'enchainent sans perdre de texte.
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) {
      seen.push(await firstVisible(page));
      if ((await flow.locator('h2').textContent()) !== 'Premier') break;
      await page.keyboard.press('ArrowRight');
    }
    expect(new Set(seen).size).toBe(seen.length);
    await expect(flow.locator('h2')).toHaveText('Deuxieme');
    await page.keyboard.press('ArrowLeft');
    await expect(flow.locator('h2')).toHaveText('Premier');
    expect(await firstVisible(page)).toBe(seen[seen.length - 2]);

    // Molette, puis clic sur le bord.
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 120);
    await expect(flow.locator('h2')).toHaveText('Deuxieme');
    await page.locator('.reader-turn').last().click();
    await page.waitForTimeout(400);
    await page.locator('.reader-turn').last().click();
    const place = await firstVisible(page);

    // Agrandir puis reduire le texte ramene au meme endroit.
    await page.getByRole('button', { name: 'Affichage' }).click();
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Agrandir le texte' }).click();
    await expect(page.locator('.reader-display output')).toHaveText('28');
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Réduire le texte' }).click();
    expect(await firstVisible(page)).toBe(place);
    const color = () => reader(page).evaluate((el) => getComputedStyle(el).backgroundColor);
    const sepia = await color();
    await page.getByRole('button', { name: 'Sombre' }).click();
    expect(await color()).not.toBe(sepia);

    // Echap ferme le panneau, puis la lecture ; la reprise est au meme endroit.
    await page.keyboard.press('Escape');
    await expect(page.locator('.reader-panel')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(reader(page)).toHaveCount(0);
    await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
    await page.reload();
    await openProject(page, PROJECT).catch(() => undefined);
    await openReader(page);
    await expect(flow.locator('h2')).toHaveText('Deuxieme');
    expect(await firstVisible(page)).toBe(place);
    await expect(reader(page)).toHaveAttribute('data-reading-theme', 'dark');

    // Les touches n'ecrivent rien dans le chapitre ouvert dessous.
    await page.keyboard.type('zzz');
    await page.keyboard.press('Control+b');

    // Modifier ici : le curseur est au passage lu, et il est visible.
    await page.getByRole('button', { name: 'Modifier ici' }).click();
    await expect(page.locator('#tabs [role="tab"][aria-selected="true"]')).toContainText('Deuxieme');
    const caret = () => page.evaluate(() => {
      const selection = window.getSelection()!;
      const editor = document.getElementById('editor')!;
      if (selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) return { text: '', y: -1 };
      const range = selection.getRangeAt(0).cloneRange();
      const y = range.getClientRects()[0]?.top ?? -1;
      range.setEnd(editor, editor.childNodes.length);
      return { text: range.toString().slice(0, 30), y };
    });
    await expect.poll(async () => (await caret()).text).toBe(place.slice(0, 30));
    const y = (await caret()).y;
    expect(y).toBeGreaterThan(100);
    expect(y).toBeLessThan(await page.evaluate(() => window.innerHeight));

    expect(await page.locator('#editor').textContent()).not.toContain('zzz');
    expect(chapterHtml(readConfig(launched.dataDir), PROJECT, 'Deuxieme')).toBe(before);

    // Sommaire, chapitre vide et fin du roman.
    await openReader(page);
    await page.getByRole('button', { name: 'Sommaire' }).click();
    await page.locator('.reader-contents').getByRole('button', { name: 'Vide' }).click();
    await expect(flow).toContainText('Ce chapitre est vide.');
    await expect(page.locator('.reader-left')).toContainText('100 %');
    await expect(page.locator('.reader-left')).toContainText('Fin du roman');
    await expect(page.locator('.reader-turn').last()).toBeDisabled();
  } finally {
    await launched.close();
  }
});

test('Barre du haut : une seule ligne dans la plus petite fenetre', async () => {
  const name = 'Un titre de roman vraiment tres long pour une petite fenetre';
  const { page, close } = await launchApp(novelConfigChapters(name, [['Un', ['Texte.']]]));
  try {
    await openProject(page, name);
    const result = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('.editor-header')!;
      const wide = header.getBoundingClientRect().height;
      header.style.boxSizing = 'border-box';
      header.style.width = '900px';
      const right = Math.max(...Array.from(header.querySelectorAll('button')).map((b) => b.getBoundingClientRect().right));
      return { grown: header.getBoundingClientRect().height - wide, over: right - header.getBoundingClientRect().right };
    });
    expect(Math.abs(result.grown)).toBeLessThan(2);
    expect(result.over).toBeLessThanOrEqual(0);
  } finally {
    await close();
  }
});

test('Mode lecture : une ou deux pages, texte non enregistre lu, scenario sans bouton', async () => {
  test.setTimeout(120000);
  const { page, close } = await launchApp(config());
  try {
    await openProject(page, PROJECT);
    await page.locator('#editor p').last().click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' Derniers mots.');
    await openReader(page);
    await expect(page.locator('.reader-flow')).toContainText('Derniers mots.');

    const wide = await page.evaluate(() => document.querySelector('.reader-stage')!.clientWidth >= 1080);
    const window2 = page.locator('.reader-window');
    const width = (await window2.boundingBox())!.width;
    if (wide) expect(width).toBeGreaterThan(700);
    else expect(width).toBeLessThanOrEqual(622);

    // Fenetre etroite, puis large : la mise en page suit.
    for (const [size, two] of [[800, false], [1500, true]] as const) {
      await page.evaluate((w) => { (document.querySelector('.reader') as HTMLElement).style.right = 'auto'; (document.querySelector('.reader') as HTMLElement).style.width = w + 'px'; }, size);
      await expect(pagesLabel(page)).toContainText(two ? 'Pages 1-2 sur' : 'Page 1 sur');
    }
  } finally {
    await close();
  }
});
