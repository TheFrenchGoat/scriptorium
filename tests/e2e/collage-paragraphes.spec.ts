// tests/e2e/collage-paragraphes.spec.ts
// Texte colle dans un chapitre : chaque ligne devient un vrai paragraphe, et le
// retrait de premiere ligne de la regle s'applique a tous, meme au premier.

import { expect, test, type Page } from '@playwright/test';
import { launchApp } from './app';
import { caretAtEnd, chapterHtml, editorParagraphs, htmlParagraphs, novelConfig, openProject } from './projet';

const PROJECT = 'Essai collage';
const CHAPTER = 'Chapitre 1';

async function paste(page: Page, plain: string, html = ''): Promise<void> {
  await page.evaluate(
    ([text, rich]) => {
      const data = new DataTransfer();
      data.setData('text/plain', text);
      if (rich) data.setData('text/html', rich);
      document
 .getElementById('editor')!
        .dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [plain, html]
  );
}

/** Position du premier mot de chaque paragraphe, par rapport au plus a gauche. */
async function lineStarts(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    const editor = document.getElementById('editor')!;
    const left = editor.getBoundingClientRect().left + parseFloat(getComputedStyle(editor).paddingLeft);
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    const starts: number[] = [];
    while (walker.nextNode()) {
      const range = document.createRange();
      range.setStart(walker.currentNode, 0);
      range.setEnd(walker.currentNode, 1);
      starts.push(Math.round(range.getBoundingClientRect().left - left));
    }
    return starts;
  });
}

async function setIndent(page: Page): Promise<void> {
  await page.evaluate(() => document.body.style.setProperty('--editor-indent', '40px'));
}

test('Collage : texte simple dans un chapitre vide, retrait sur chaque ligne', async () => {
  const launched = await launchApp(novelConfig(PROJECT, CHAPTER, []));
  let closed = false;
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await page.locator('#editor').click();
    await paste(page, 'Un.\r\nDeux.\r\n\r\n\tTrois.');
    await expect.poll(() => editorParagraphs(page)).toEqual(['Un.', 'Deux.', 'Trois.']);
    await setIndent(page);
    const starts = await lineStarts(page);
    expect(starts).toHaveLength(3);
    starts.forEach((start) => expect(Math.abs(start - 41)).toBeLessThanOrEqual(3));

    // Le curseur est a la fin : la frappe continue le dernier paragraphe.
    await page.keyboard.type(' Fin.');
    await expect.poll(() => editorParagraphs(page)).toEqual(['Un.', 'Deux.', 'Trois. Fin.']);
    closed = true;
    const saved = await launched.closeAndRead();
    expect(htmlParagraphs(chapterHtml(saved, PROJECT, CHAPTER) ?? '')).toEqual(['Un.', 'Deux.', 'Trois. Fin.']);
  } finally {
    if (!closed) await launched.close();
  }
});

test('Collage : Word au milieu d un paragraphe, puis Ctrl+Z', async () => {
  const launched = await launchApp(novelConfig(PROJECT, CHAPTER, ['Debut fin.']));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await caretAtEnd(page);
    for (let index = 0; index < 4; index += 1) await page.keyboard.press('ArrowLeft');
    await paste(
      page,
      'x',
      '<html><body><!--StartFragment--><h1>Titre</h1>\r\n<p class=MsoNormal style="text-indent:0cm;margin:0cm">' +
 '<span>&nbsp;&nbsp;&nbsp;</span>Une phrase\r\ncoupee <b>grasse</b>.<o:p></o:p></p>\r\n<ul><li>A</li><li>B</li></ul><!--EndFragment--></body></html>'
    );
    const expected = ['Debut Titre', 'Une phrase coupee grasse.', 'A', 'Bfin.'];
    await expect.poll(() => editorParagraphs(page)).toEqual(expected);
    await expect(page.locator('#editor p p, #editor div')).toHaveCount(0);
    await expect(page.locator('#editor b').last()).toHaveText('grasse');
    await setIndent(page);
    expect(await page.locator('#editor > p').evaluateAll((list) => list.map((p) => getComputedStyle(p).textIndent))).toEqual(
      expected.map(() => '40px')
    );
    await page.keyboard.press('Control+z');
    await expect.poll(() => editorParagraphs(page)).toEqual(['Debut fin.']);

    // Une seule ligne : elle s'insere dans le paragraphe, sans en creer.
    await caretAtEnd(page);
    await paste(page, ' Suite.');
    await expect.poll(() => editorParagraphs(page)).toEqual(['Debut fin. Suite.']);
  } finally {
    await launched.close();
  }
});

test('Collage : premiere ligne sans paragraphe et ancien collage repare', async () => {
  const config = novelConfig(PROJECT, CHAPTER, []) as { projects: Record<string, { chapters: Record<string, string> }> };
  config.projects[PROJECT].chapters[CHAPTER] = 'Ancien un.\nAncien deux.\n\nAncien trois.';
  const launched = await launchApp(config as never);
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await expect.poll(() => editorParagraphs(page)).toEqual(['Ancien un.', 'Ancien deux.', 'Ancien trois.']);

    // Chapitre vide tape au clavier : la premiere ligne suit aussi la regle.
    await page.locator('#editor').click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await page.keyboard.type('Premiere');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Seconde');
    await setIndent(page);
    const starts = await lineStarts(page);
    expect(starts).toHaveLength(2);
    expect(starts[0]).toBeGreaterThan(35);
    expect(Math.abs(starts[0] - starts[1])).toBeLessThanOrEqual(3);
  } finally {
    await launched.close();
  }
});
