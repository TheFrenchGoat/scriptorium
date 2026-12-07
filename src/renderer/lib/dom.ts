// src/renderer/lib/dom.ts
// Utilitaires DOM partagés par l'éditeur : position du curseur dans un
// contentEditable, échappement, conversion HTML -> texte, remplacement sûr
// (nœuds texte uniquement), et debounce typé.
//
// Règle du projet : aucune barre oblique inverse suivie d'une parenthèse ou
// d'un crochet dans ce fichier.

// ---------------------------------------------------------------------------
// DEBOUNCE
// ---------------------------------------------------------------------------

/**
 * Fonction différée. Elle s'appelle comme avant, mais offre aussi :
 * - cancel() : annule l'appel en attente ;
 * - flush() : exécute tout de suite l'appel en attente, s'il y en a un ;
 * - pending() : indique si un appel est en attente.
 */
export type Debounced<A extends unknown[]> = ((...args: A) => void) & {
  cancel: () => void;
  flush: () => void;
  pending: () => boolean;
};

export function debounce<A extends unknown[]>(
  func: (...args: A) => void,
  wait: number
): Debounced<A> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: A | null = null;

  const run = (): void => {
    timeout = undefined;
    const args = lastArgs;
    lastArgs = null;
    if (args) func(...args);
  };

  const debounced = ((...args: A) => {
    lastArgs = args;
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(run, wait);
  }) as Debounced<A>;

  debounced.cancel = () => {
    if (timeout) clearTimeout(timeout);
    timeout = undefined;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (!timeout) return;
    clearTimeout(timeout);
    run();
  };

  debounced.pending = () => timeout !== undefined;

  return debounced;
}

// ---------------------------------------------------------------------------
// ÉCHAPPEMENT
// ---------------------------------------------------------------------------

/** Caractères spéciaux des expressions régulières (la barre oblique inverse est le code 92). */
const BACKSLASH = String.fromCharCode(92);
const REGEXP_SPECIAL_CHARS = '.*+?^$|{}()[]' + BACKSLASH;

/** Échappe un texte pour l'utiliser tel quel dans une expression régulière. */
export function escapeRegExp(str: string): string {
  let result = '';
  for (const char of String(str)) {
    result += REGEXP_SPECIAL_CHARS.includes(char) ? BACKSLASH + char : char;
  }
  return result;
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

/**
 * Analyse un fragment HTML sans l'exécuter.
 * Un élément template ne charge aucune image et n'exécute aucun gestionnaire
 * (onerror, onload...), contrairement à une div créée par le document.
 */
function parseHtmlFragment(html: string | undefined | null): HTMLTemplateElement {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  return template;
}

export function stripHtmlToText(html: string | undefined | null): string {
  return parseHtmlFragment(html).content.textContent || '';
}

// --- UTILITAIRES CURSEUR ---

/**
 * Position du curseur, en nombre de caractères depuis le début de l'élément.
 * Retourne 0 si le curseur n'est pas dans l'élément.
 */
export function getCaretCharacterOffsetWithin(element: HTMLElement): number {
  const sel = element.ownerDocument.defaultView?.getSelection();
  if (!sel || sel.rangeCount === 0) return 0;

  const range = sel.getRangeAt(0);
  if (!element.contains(range.endContainer)) return 0;

  try {
    const preCaretRange = range.cloneRange();
    preCaretRange.selectNodeContents(element);
    preCaretRange.setEnd(range.endContainer, range.endOffset);
    return preCaretRange.toString().length;
  } catch {
    return 0;
  }
}

/**
 * Place le curseur à `offset` caractères du début de l'élément.
 * Si la position dépasse la longueur du texte, le curseur va à la fin
 * de l'élément (et non plus après lui, comme auparavant).
 */
export function setCaretPosition(element: HTMLElement, offset: number): void {
  if (!(offset >= 0)) return;

  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  let placed = false;

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const length = node.nodeValue?.length ?? 0;

    if (remaining <= length) {
      range.setStart(node, remaining);
      placed = true;
      break;
    }

    remaining -= length;
  }

  if (!placed) {
    range.selectNodeContents(element);
    range.collapse(false);
  } else {
    range.collapse(true);
  }

  selection.removeAllRanges();
  selection.addRange(range);
}

// Lot R4 : recherche et remplacement a travers les mises en forme.
// Le texte de chaque paragraphe est examine en entier : un passage coupe par
// du gras, de l'italique, le nom d'une fiche ou un commentaire est trouve.
// Jamais d'un paragraphe a l'autre, ni par-dessus un saut de ligne.
// Le texte de remplacement prend la mise en forme du debut du passage.

const FIND_BLOCK_TAGS = new Set<string>([
  'P', 'DIV', 'LI', 'UL', 'OL', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'PRE', 'TABLE', 'TR', 'TD', 'TH', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER'
]);

// Mises en forme retirees quand elles ne contiennent plus rien.
const FIND_INLINE_TAGS = new Set<string>(['B', 'STRONG', 'I', 'EM', 'U', 'SUP', 'SPAN', 'MARK', 'FONT']);

// Un paragraphe : ses noeuds de texte, leur position et le texte mis bout a bout.
interface FindRun {
  nodes: Text[];
  starts: number[];
  text: string;
}

function findBlockOf(node: Node, root: Node): Node {
  let current: Node | null = node.parentNode;
  while (current && current !== root) {
    if (current.nodeType === 1 && FIND_BLOCK_TAGS.has((current as Element).tagName)) return current;
    current = current.parentNode;
  }
  return root;
}

function collectFindRuns(root: Node): FindRun[] {
  const runs: FindRun[] = [];
  let current: FindRun | null = null;
  let currentBlock: Node | null = null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeType === 1) {
      const tag = (node as Element).tagName;
      if (tag === 'BR' || FIND_BLOCK_TAGS.has(tag)) current = null;
      continue;
    }
    if (node.nodeType !== 3) continue;
    const block = findBlockOf(node, root);
    if (!current || block !== currentBlock) {
      current = { nodes: [], starts: [], text: '' };
      currentBlock = block;
      runs.push(current);
    }
    current.nodes.push(node as Text);
    current.starts.push(current.text.length);
    current.text += node.nodeValue ?? '';
  }
  return runs;
}

// Debut et fin de chaque occurrence (jamais vide) dans le texte.
function findMatchRanges(text: string, pattern: RegExp): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  pattern.lastIndex = 0;
  let found = pattern.exec(text);
  while (found !== null) {
    if (found[0].length === 0) {
      pattern.lastIndex += 1;
    } else {
      ranges.push([found.index, found.index + found[0].length]);
    }
    found = pattern.exec(text);
  }
  return ranges;
}

// Retire un noeud de texte vide, puis les mises en forme devenues vides.
function removeEmptyText(node: Text): void {
  let parent: Node | null = node.parentNode;
  if (!parent) return;
  parent.removeChild(node);
  while (
    parent &&
    parent.nodeType === 1 &&
    FIND_INLINE_TAGS.has((parent as Element).tagName) &&
    parent.childNodes.length === 0
  ) {
    const up: Node | null = parent.parentNode;
    if (!up) break;
    up.removeChild(parent);
    parent = up;
  }
}

// Remplace les occurrences d'un paragraphe, de la derniere a la premiere :
// les positions des occurrences precedentes restent justes.
function replaceInRun(run: FindRun, ranges: ReadonlyArray<[number, number]>, repStr: string): void {
  const lengths = run.nodes.map((node) => (node.nodeValue ?? '').length);
  const emptied: Text[] = [];
  for (let m = ranges.length - 1; m >= 0; m -= 1) {
    const range = ranges[m];
    if (!range) continue;
    const start = range[0];
    const end = range[1];
    let first = true;
    for (let k = 0; k < run.nodes.length; k += 1) {
      const node = run.nodes[k];
      const begin = run.starts[k] ?? 0;
      const length = lengths[k] ?? 0;
      if (!node || length === 0) continue;
      const stop = begin + length;
      if (stop <= start || begin >= end) continue;
      const localStart = Math.max(start, begin) - begin;
      const localEnd = Math.min(end, stop) - begin;
      const value = node.nodeValue ?? '';
      node.nodeValue = value.slice(0, localStart) + (first ? repStr : '') + value.slice(localEnd);
      first = false;
      if (node.nodeValue === '') emptied.push(node);
    }
  }
  for (const node of emptied) {
    if (node.nodeValue === '' && node.parentNode) removeEmptyText(node);
  }
}

// Remplace toutes les occurrences d'une chaine dans un fragment HTML, sans
// toucher aux balises. Sert au chapitre ouvert, aux chapitres non affiches
// et aux elements du scenario.
export function replaceInHtmlString(
  html: string | undefined,
  findStr: string,
  repStr: string,
  options?: ReplaceOptions
): { html: string; count: number } {
  const source = html || '';

  // Une recherche vide remplacerait entre chaque caractere : on l'ignore.
  if (!findStr) return { html: source, count: 0 };

  const pattern = buildFindPattern(findStr, options);
  const template = parseHtmlFragment(source);
  let count = 0;
  for (const run of collectFindRuns(template.content)) {
    const ranges = findMatchRanges(run.text, pattern);
    if (ranges.length === 0) continue;
    count += ranges.length;
    replaceInRun(run, ranges, repStr);
  }

  if (count === 0) return { html: source, count: 0 };
  return { html: template.innerHTML, count };
}

/** Options de Rechercher / Remplacer. Par defaut : majuscules respectees, pas de mot entier. */
export interface ReplaceOptions {
  wholeWord?: boolean;
  matchCase?: boolean;
}

/** Resultat du comptage avant remplacement. */
export interface ReplaceMatchInfo {
  count: number;
  /** Nombre de chapitres (ou de scenes) concernes. */
  places: number;
  scenes: boolean;
  /** Portee "chapitre" alors qu'aucun chapitre n'est ouvert. */
  noChapter: boolean;
}

/** Caractere de mot : lettres (accents compris), chiffres, soulignement. L'apostrophe et le trait d'union separent les mots. */
const FIND_WORD_CHAR = '[\\p{L}\\p{N}\\p{M}_]';

// Apostrophes equivalentes : droite, courbes, lettre apostrophe.
const FIND_APOSTROPHES = String.fromCharCode(39, 0x2018, 0x2019, 0x02bc);
// Espaces equivalentes : normale, insecable, fine insecable, fine.
const FIND_SPACES = String.fromCharCode(32, 0xa0, 0x202f, 0x2009);

// Source d'expression reguliere (drapeau u) d'un texte cherche : chaque
// apostrophe trouve toutes les apostrophes, chaque espace toutes les espaces.
// Utilisee par Rechercher / Remplacer et par la recherche globale.
export function buildSearchSource(term: string): string {
  let source = '';
  for (const char of String(term)) {
    if (FIND_APOSTROPHES.includes(char)) source += '[' + FIND_APOSTROPHES + ']';
    else if (FIND_SPACES.includes(char)) source += '[' + FIND_SPACES + ']';
    else source += escapeRegExp(char);
  }
  return source;
}

function buildFindPattern(findStr: string, options?: ReplaceOptions): RegExp {
  const matchCase = options?.matchCase ?? true;
  const core = buildSearchSource(findStr);
  const source = options?.wholeWord
    ? '(?<!' + FIND_WORD_CHAR + ')' + core + '(?!' + FIND_WORD_CHAR + ')'
    : core;
  return new RegExp(source, matchCase ? 'gu' : 'giu');
}

// Compte les occurrences dans le texte d'un fragment HTML (jamais dans les
// balises), paragraphe par paragraphe, a travers les mises en forme (lot R4).
export function countInHtmlString(
  html: string | undefined,
  findStr: string,
  options?: ReplaceOptions
): number {
  if (!html || !findStr) return 0;
  const pattern = buildFindPattern(findStr, options);
  const template = parseHtmlFragment(html);
  let count = 0;
  for (const run of collectFindRuns(template.content)) {
    count += findMatchRanges(run.text, pattern).length;
  }
  return count;
}
