// src/shared/backup-preview.ts
//
// Aperçu d'une sauvegarde : comparaison des chapitres avec le projet
// actuel, texte lisible d'un chapitre, et copie d'un chapitre récupéré.
// Aucune dépendance (ni Electron ni DOM) : testable avec Node.

/** État d'un chapitre de la sauvegarde par rapport au projet actuel. */
export type BackupChapterState = 'identical' | 'modified' | 'removed';

export interface BackupChapterRow {
  /** Titre du chapitre dans la sauvegarde. */
  name: string;
  /** Mots dans la sauvegarde. */
  words: number;
  /** Mots aujourd'hui (null : chapitre supprimé depuis). */
  currentWords: number | null;
  state: BackupChapterState;
  /** Mots d'aujourd'hui moins mots de la sauvegarde (0 si supprimé). */
  diff: number;
}

export interface BackupChapterComparison {
  /** Chapitres de la sauvegarde, dans leur ordre. */
  rows: BackupChapterRow[];
  /** Chapitres ajoutés depuis la sauvegarde. */
  added: { name: string; words: number }[];
  backupTotal: number;
  currentTotal: number;
}

const FORBIDDEN_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

function ownString(map: Record<string, string>, name: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(map, name)) return undefined;
  const value: unknown = map[name];
  return typeof value === 'string' ? value : undefined;
}

/**
 * Compare les chapitres d'une sauvegarde avec ceux d'aujourd'hui.
 * Les chapitres sont reliés par leur titre (ils n'ont pas d'identifiant).
 */
export function compareChapters(
  backupChapters: Record<string, string>,
  currentChapters: Record<string, string>,
  countWords: (html: string) => number
): BackupChapterComparison {
  const rows: BackupChapterRow[] = [];
  const currentCounts = new Map<string, number>();
  let backupTotal = 0;

  for (const name of Object.keys(backupChapters)) {
    const html = ownString(backupChapters, name) ?? '';
    const words = countWords(html);
    backupTotal += words;

    const current = ownString(currentChapters, name);
    if (current === undefined) {
      rows.push({ name, words, currentWords: null, state: 'removed', diff: 0 });
      continue;
    }

    const identical = current === html;
    const currentWords = identical ? words : countWords(current);
    currentCounts.set(name, currentWords);
    rows.push({
      name,
      words,
      currentWords,
      state: identical ? 'identical' : 'modified',
      diff: currentWords - words
    });
  }

  const added: { name: string; words: number }[] = [];
  let currentTotal = 0;

  for (const name of Object.keys(currentChapters)) {
    const known = currentCounts.get(name);
    if (known !== undefined) {
      currentTotal += known;
      continue;
    }
    const words = countWords(ownString(currentChapters, name) ?? '');
    currentTotal += words;
    added.push({ name, words });
  }

  return { rows, added, backupTotal, currentTotal };
}

/**
 * Nom libre pour la copie d'un chapitre : « Titre (suffixe) », puis
 * « Titre (suffixe) (2) », « (3) »... si ce nom est déjà pris.
 */
export function uniqueChapterCopyName(
  sourceName: string,
  suffix: string,
  existingNames: readonly string[]
): string {
  const source = sourceName.replace(/\s+/g, ' ').trim();
  const cleanSuffix = suffix.replace(/\s+/g, ' ').trim();
  const base = cleanSuffix ? (source ? source + ' ' : '') + '(' + cleanSuffix + ')' : source;
  const taken = new Set(existingNames);

  if (base && !taken.has(base) && !FORBIDDEN_NAMES.has(base)) {
    return base;
  }

  for (let n = 2; ; n += 1) {
    const candidate = (base ? base + ' ' : '') + '(' + n + ')';
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Nouvelle liste de chapitres avec la copie placée juste après
 * `afterName` (ou à la fin s'il n'existe pas). La liste d'origine n'est
 * pas modifiée. Renvoie null si le nom est vide, interdit ou déjà pris.
 */
export function insertChapterAfter(
  chapters: Record<string, string>,
  afterName: string | null,
  newName: string,
  html: string
): Record<string, string> | null {
  if (!newName.trim() || FORBIDDEN_NAMES.has(newName) || Object.prototype.hasOwnProperty.call(chapters, newName)) {
    return null;
  }

  const next: Record<string, string> = {};
  let inserted = false;

  for (const key of Object.keys(chapters)) {
    next[key] = chapters[key];
    if (!inserted && afterName !== null && key === afterName) {
      next[newName] = html;
      inserted = true;
    }
  }

  if (!inserted) next[newName] = html;
  return next;
}

/**
 * Retire les ancres de commentaires d'un HTML de chapitre : la copie n'a pas
 * de commentaires, ses passages ne doivent donc pas rester marqués.
 */
export function stripCommentAnchors(html: string): string {
  if (typeof html !== 'string') return '';
  return html.replace(/\s+data-comment-id\s*=\s*("[^"]*"|'[^']*')/gi, '');
}

function safeChar(code: number, original: string): string {
  return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : original;
}

/** Texte lisible d'un chapitre : un paragraphe par ligne, sans mise en forme. */
export function htmlToReadableText(html: string): string {
  if (typeof html !== 'string' || !html) return '';

  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (match: string, code: string) => safeChar(Number(code), match))
    .replace(/&#x([0-9a-f]+);/gi, (match: string, hex: string) => safeChar(parseInt(hex, 16), match))
    .replace(/&amp;/gi, '&');

  return text
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------------------------------------------------------------------------
// Comparaison mot a mot (lot F1)
// ---------------------------------------------------------------------------

// Morceau du texte compare : identique, ajoute depuis, ou supprime depuis.
export type TextDiffKind = 'same' | 'added' | 'removed';

export interface TextDiffPart {
  kind: TextDiffKind;
  text: string;
}

export interface TextDiffResult {
  parts: TextDiffPart[];
  addedWords: number;
  removedWords: number;
  // Vrai si le texte etait trop long : paragraphes compares un par un.
  approximate: boolean;
}

// Au-dela de ce nombre de cases (morceaux x morceaux), on compare d'abord
// les paragraphes, pour ne jamais bloquer la fenetre.
const DIFF_MAX_CELLS = 4000000;

function isSpaceCode(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13 || code === 160 || code === 0x202f || code === 0x2009;
}

// Decoupe un texte en mots et en espaces ; un saut de ligne est un morceau a part.
function tokenizeText(text: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < text.length) {
    const code = text.charCodeAt(i);
    let j = i + 1;
    if (code === 10) {
      tokens.push(text.slice(i, j));
      i = j;
      continue;
    }
    const space = isSpaceCode(code);
    while (j < text.length) {
      const next = text.charCodeAt(j);
      if (next === 10 || isSpaceCode(next) !== space) break;
      j += 1;
    }
    tokens.push(text.slice(i, j));
    i = j;
  }
  return tokens;
}

function isWordToken(token: string): boolean {
  return token.length > 0 && !isSpaceCode(token.charCodeAt(0));
}

// Plus longue suite commune entre deux listes ; chaque morceau est passe a
// push dans l'ordre. Renvoie false (sans rien passer) si c'est trop long.
function diffTokens(
  a: string[],
  b: string[],
  push: (kind: TextDiffKind, token: string) => void
): boolean {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start += 1;
  }
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const n = endA - start;
  const m = endB - start;
  if (n * m > DIFF_MAX_CELLS) return false;

  for (let k = 0; k < start; k += 1) push('same', a[k]);

  // table[r * width + c] : longueur commune entre la fin de a et la fin de b.
  const width = m + 1;
  const table = new Uint32Array((n + 1) * width);
  for (let r = n - 1; r >= 0; r -= 1) {
    for (let c = m - 1; c >= 0; c -= 1) {
      table[r * width + c] =
        a[start + r] === b[start + c]
          ? table[(r + 1) * width + c + 1] + 1
          : Math.max(table[(r + 1) * width + c], table[r * width + c + 1]);
    }
  }

  let x = 0;
  let y = 0;
  while (x < n && y < m) {
    if (a[start + x] === b[start + y]) {
      push('same', a[start + x]);
      x += 1;
      y += 1;
    } else if (table[(x + 1) * width + y] >= table[x * width + y + 1]) {
      push('removed', a[start + x]);
      x += 1;
    } else {
      push('added', b[start + y]);
      y += 1;
    }
  }
  while (x < n) {
    push('removed', a[start + x]);
    x += 1;
  }
  while (y < m) {
    push('added', b[start + y]);
    y += 1;
  }

  for (let k = endA; k < a.length; k += 1) push('same', a[k]);
  return true;
}

// Compare deux textes lisibles (voir htmlToReadableText) mot a mot.
export function diffReadableTexts(before: string, after: string): TextDiffResult {
  const parts: TextDiffPart[] = [];
  let addedWords = 0;
  let removedWords = 0;

  const push = (kind: TextDiffKind, token: string): void => {
    if (!token) return;
    if (kind === 'added' && isWordToken(token)) addedWords += 1;
    if (kind === 'removed' && isWordToken(token)) removedWords += 1;
    const last = parts.length > 0 ? parts[parts.length - 1] : null;
    if (last && last.kind === kind) {
      last.text += token;
    } else {
      parts.push({ kind, text: token });
    }
  };

  if (diffTokens(tokenizeText(before), tokenizeText(after), push)) {
    return { parts, addedWords, removedWords, approximate: false };
  }

  // Texte trop long : paragraphes compares un par un, puis mot a mot dans
  // chaque groupe de paragraphes modifies.
  const newline = String.fromCharCode(10);
  const linesBefore = before.split(newline);
  const linesAfter = after.split(newline);
  const lineOps: { kind: TextDiffKind; line: string }[] = [];
  const pushLine = (kind: TextDiffKind, line: string): void => {
    lineOps.push({ kind, line });
  };
  if (!diffTokens(linesBefore, linesAfter, pushLine)) {
    // Meme les paragraphes sont trop nombreux : tout l'ancien, puis tout le nouveau.
    linesBefore.forEach((line) => pushLine('removed', line));
    linesAfter.forEach((line) => pushLine('added', line));
  }

  let pendingRemoved: string[] = [];
  let pendingAdded: string[] = [];
  const flush = (): void => {
    if (pendingRemoved.length === 0 && pendingAdded.length === 0) return;
    const removedTokens = tokenizeText(pendingRemoved.join(''));
    const addedTokens = tokenizeText(pendingAdded.join(''));
    if (!diffTokens(removedTokens, addedTokens, push)) {
      removedTokens.forEach((token) => push('removed', token));
      addedTokens.forEach((token) => push('added', token));
    }
    pendingRemoved = [];
    pendingAdded = [];
  };

  for (const op of lineOps) {
    const text = op.line + newline;
    if (op.kind === 'same') {
      flush();
      push('same', text);
    } else if (op.kind === 'removed') {
      pendingRemoved.push(text);
    } else {
      pendingAdded.push(text);
    }
  }
  flush();

  // Le dernier saut de ligne ajoute ci-dessus n'existe pas dans les textes.
  const lastPart = parts.length > 0 ? parts[parts.length - 1] : null;
  if (lastPart && lastPart.text.endsWith(newline)) {
    lastPart.text = lastPart.text.slice(0, -1);
    if (!lastPart.text) parts.pop();
  }

  return { parts, addedWords, removedWords, approximate: true };
}
