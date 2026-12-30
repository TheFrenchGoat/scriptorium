// src/renderer/lib/paste-paragraphs.ts
//
// Texte collé dans un chapitre : tout devient de vrais paragraphes. Sans cela,
// le retrait de première ligne de la règle ne s'appliquait pas (ou seulement à
// la toute première ligne), car le texte n'était qu'un seul bloc.

/** Type ajouté à nos propres copies : leur contenu est recollé tel quel. */
export const OWN_CLIPBOARD_TYPE = 'application/x-scriptorium';

const BLOCK_TAGS = new Set(['P', 'DIV']);

/** Blocs que la désinfection retire : changés en paragraphes avant elle. */
const FOREIGN_BLOCKS =
  'h1, h2, h3, h4, h5, h6, li, blockquote, pre, dt, dd, tr, section, article, header, footer, main, figcaption, address';

function isBlock(node: Node | null): node is HTMLElement {
  return node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName);
}

function hasContent(node: Node): boolean {
  return (node.textContent ?? '').trim() !== '';
}

/** Prépare le HTML d'un autre logiciel (Word, LibreOffice, navigateur…). */
export function prepareForeignHtml(html: string): string {
  const body = new DOMParser().parseFromString(html, 'text/html').body;

  body.querySelectorAll('pre').forEach((element) => {
    element.innerHTML = element.innerHTML.replace(/\r?\n/g, '<br>');
  });

  // Dans le HTML, un retour à la ligne vaut une espace ; dans la page
  // d'écriture il serait affiché comme un vrai retour.
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (/[\r\n]/.test(text.data)) text.data = text.data.replace(/[ \t]*[\r\n][ \t\r\n]*/g, ' ');
  }

  // Google Docs entoure tout le texte d'un <b> qui n'est pas en gras.
  body.querySelectorAll<HTMLElement>('b, strong').forEach((element) => {
    if (/^(normal|[1-5]00)$/.test(element.style.fontWeight)) element.replaceWith(...Array.from(element.childNodes));
  });

  Array.from(body.querySelectorAll<HTMLElement>(FOREIGN_BLOCKS)).forEach((element) => {
    const block = document.createElement('div');
    const heading = /^H[1-6]$/.test(element.tagName);
    const target = heading ? block.appendChild(document.createElement('b')) : block;
    if (element.style.textAlign) block.style.textAlign = element.style.textAlign;
    target.append(...Array.from(element.childNodes));
    // Cellules d'une même ligne de tableau : séparées par une espace.
    if (element.tagName === 'TR') target.querySelectorAll('td, th').forEach((cell) => cell.append(' '));
    element.replaceWith(block);
  });

  return body.innerHTML;
}

/**
 * Découpe un contenu en paragraphes <p> : un par bloc, par <br> et par retour
 * à la ligne. Les mises en forme (gras, italique…) sont gardées.
 */
export function toParagraphs(source: Node, foreign: boolean): HTMLParagraphElement[] {
  const lines: HTMLParagraphElement[] = [];
  let current: HTMLParagraphElement | null = null;

  const open = (align: string): HTMLParagraphElement => {
    if (!current) {
      current = document.createElement('p');
      if (align) current.style.textAlign = align;
    }
    return current;
  };

  const close = (): void => {
    if (current) lines.push(current);
    current = null;
  };

  const append = (node: Node, wrappers: HTMLElement[], align: string): void => {
    let target: HTMLElement = open(align);
    for (const wrapper of wrappers) {
      const last = target.lastChild;
      if (last instanceof HTMLElement && last.dataset.pasteSource === wrapper.dataset.pasteSource) {
        target = last;
      } else {
 target = target.appendChild(wrapper.cloneNode(false) as HTMLElement);
      }
    }
    target.appendChild(node);
  };

  let counter = 0;

  const walk = (node: Node, wrappers: HTMLElement[], align: string): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      (node.textContent ?? '').replace(/\r\n?/g, '\n').split('\n').forEach((piece, index) => {
        if (index > 0) {
          open(align);
   close();
        }
 if (piece && (current || piece.trim() || !foreign)) append(document.createTextNode(piece), wrappers, align);
      });
      return;
    }

    if (!(node instanceof HTMLElement)) return;

    if (node.tagName === 'BR') {
      open(align);
      close();
      return;
    }

    if (BLOCK_TAGS.has(node.tagName)) {
      close();
      const ownAlign = node.style.textAlign || align;
      Array.from(node.childNodes).forEach((child) => walk(child, wrappers, ownAlign));
      close();
      return;
    }

    if (node.childNodes.length === 0) return;
    const wrapper = node.cloneNode(false) as HTMLElement;
    counter += 1;
    wrapper.dataset.pasteSource = String(counter);
    Array.from(node.childNodes).forEach((child) => walk(child, [...wrappers, wrapper], align));
  };

  Array.from(source.childNodes).forEach((child) => walk(child, [], ''));
  close();

  lines.forEach((line, index) => {
    line.querySelectorAll('[data-paste-source]').forEach((element) => element.removeAttribute('data-paste-source'));
    // La première ligne peut continuer une phrase : une simple espace est gardée.
    if (foreign && (index > 0 || (lines.length > 1 && /^(\t|[\s\u00a0]{2})/.test(line.textContent ?? '')))) removeLeadingBlanks(line);
    if (!line.textContent || (foreign && !hasContent(line))) line.replaceChildren(document.createElement('br'));
  });

  return lines;
}

/** Tabulations et espaces mises à la main au début : la règle les remplace. */
function removeLeadingBlanks(line: HTMLElement): void {
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    text.data = text.data.replace(/^[\s\u00a0]+/, '');
    if (text.data) return;
  }
}

/** Regroupe dans un <p> le texte posé directement à la racine autour du nœud. */
function wrapRootRun(editor: HTMLElement, node: Node): HTMLElement {
  let first: Node = node;
  while (first.previousSibling && !isBlock(first.previousSibling)) first = first.previousSibling;

  const paragraph = document.createElement('p');
  editor.insertBefore(paragraph, first);
  while (paragraph.nextSibling && !isBlock(paragraph.nextSibling)) paragraph.appendChild(paragraph.nextSibling);
  return paragraph;
}

/**
 * Insère les paragraphes à la place du marqueur, comme un traitement de texte :
 * le premier continue la ligne du curseur, le dernier reçoit la suite de cette
 * ligne. Le curseur est placé à la fin du texte collé.
 */
export function insertParagraphs(editor: HTMLElement, marker: Node, lines: HTMLParagraphElement[]): void {
  let block: Node = marker;
  while (block.parentNode && block.parentNode !== editor) block = block.parentNode;
  const head = isBlock(block) ? block : wrapRootRun(editor, block);

  // Une seule ligne au milieu d'un texte : la mise en page du paragraphe reste.
  if (lines.length === 1 && hasContent(head)) {
    const nodes = Array.from(lines[0].childNodes).filter((node) => node.nodeName !== 'BR');
    const parent = marker.parentNode as Node;
    nodes.forEach((node) => parent.insertBefore(node, marker));
    placeCaret(marker);
    marker.parentNode?.removeChild(marker);
    return;
  }

  const range = document.createRange();
  range.setStartAfter(marker);
  range.setEnd(head, head.childNodes.length);
  const tail = range.extractContents();
  marker.parentNode?.removeChild(marker);

  const inserted = lines.slice();
  if (hasContent(head)) {
    const [first] = inserted.splice(0, 1);
    if (hasContent(first)) head.append(...Array.from(first.childNodes));
    head.after(...inserted);
  } else {
    head.replaceWith(...inserted);
  }

  const last = inserted[inserted.length - 1] ?? head;
  const caret = document.createComment('caret');

  if (hasContent(tail)) {
    if (!hasContent(last)) last.replaceChildren();
    last.append(caret, tail);
  } else if (hasContent(last)) {
    last.append(caret);
  } else {
    last.prepend(caret);
  }

  placeCaret(caret);
  caret.remove();
}

function placeCaret(node: Node): void {
  const selection = window.getSelection();
  if (!selection || !node.parentNode) return;
  const range = document.createRange();
  range.setStartBefore(node);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Chaque retour à la ligne suit une fin de phrase ou une ligne vide. */
function looksLikeParagraphs(text: string): boolean {
  const parts = text.replace(/\r\n?/g, '\n').split('\n');
  return parts.length > 1 && parts.slice(0, -1).every((part) => /(^|[.!?…»”"*:)])\s*$/.test(part));
}

/**
 * Répare à l'ouverture les textes collés avant cette correction : gros blocs
 * dont les paragraphes ne sont que des retours à la ligne.
 */
export function repairPastedBlocks(editor: HTMLElement): void {
  let run: Node[] = [];

  const flush = (): void => {
    const nodes = run;
    run = [];
    if (!nodes.some(hasContent)) return;
    const broken = nodes.some((node) => node.nodeName === 'BR' || (node.textContent ?? '').includes('\n'));
    if (!broken) return;
    const holder = document.createElement('div');
    const anchor = document.createComment('repair');
    editor.insertBefore(anchor, nodes[0]);
    holder.append(...nodes);
    anchor.replaceWith(...toParagraphs(holder, false));
  };

  Array.from(editor.childNodes).forEach((node) => {
    if (!isBlock(node)) {
      run.push(node);
      return;
    }
    flush();
    if (!node.querySelector('p, div, br') && looksLikeParagraphs(node.textContent ?? '')) {
      const holder = document.createElement('div');
      holder.appendChild(node.cloneNode(true));
      node.replaceWith(...toParagraphs(holder, false));
    }
  });
  flush();
}
