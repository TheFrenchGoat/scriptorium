// src/renderer/lib/reading.ts
// Mode lecture : preparation des chapitres, position memorisee et retour a
// l'editeur. Aucune fonction ne modifie le texte du roman.
//
// Une position est le nombre de caracteres affiches avant elle dans le
// chapitre. Elle ne depend ni de la taille du texte ni de l'ecran : la page
// est recalculee a chaque affichage.

import type { ExportSettings } from '../../shared/types';
import { EXPORT_SEPARATOR_SYMBOLS } from '../../shared/export-settings';
import { splitDropCap } from '../../shared/drop-cap';
import { parseChapterHtml } from './export/build-document';
import { blockToHtml } from './export/render-html';
import { countWordsInHtml } from './stats';
import type { EditorController } from '../components/editor/useEditorController';

export type ReadingTheme = 'light' | 'sepia' | 'dark';
export type ReadingFont = 'georgia' | 'merriweather' | 'roboto';

export interface ReadingPrefs {
  theme: ReadingTheme;
  font: ReadingFont;
  size: number;
  /** Loupe des scenarios : 1 = page entiere a l'ecran. */
  scriptZoom: number;
}

export interface ReadingPosition {
  chapter: string;
  offset: number;
}

export const READING_THEMES: readonly ReadingTheme[] = ['light', 'sepia', 'dark'];
export const READING_FONTS: Readonly<Record<ReadingFont, { label: string; css: string }>> = {
  georgia: { label: 'Georgia', css: 'Georgia, serif' },
  merriweather: { label: 'Merriweather', css: "'Merriweather', serif" },
  roboto: { label: 'Roboto', css: "'Roboto', sans-serif" }
};
export const READING_SIZE = { min: 14, max: 32, step: 2, initial: 20 };

/** Vitesse moyenne de lecture silencieuse, en mots par minute. */
export const READING_SPEED = 230;

const PREFS_KEY = 'scriptorium.readingPrefs';
const POSITION_PREFIX = 'scriptorium.reading.';

function readJson(key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sans gravite : seul le confort est perdu */
  }
}

export function clampReadingSize(size: number): number {
  return Math.min(READING_SIZE.max, Math.max(READING_SIZE.min, Math.round(size)));
}

export function loadReadingPrefs(): ReadingPrefs {
  const raw = readJson(PREFS_KEY);
  return {
    theme: READING_THEMES.find((theme) => theme === raw.theme) ?? 'sepia',
    font: (Object.keys(READING_FONTS) as ReadingFont[]).find((font) => font === raw.font) ?? 'georgia',
    size: typeof raw.size === 'number' && Number.isFinite(raw.size) ? clampReadingSize(raw.size) : READING_SIZE.initial,
    scriptZoom: typeof raw.scriptZoom === 'number' && raw.scriptZoom >= 1 && raw.scriptZoom <= 2 ? raw.scriptZoom : 1
  };
}

export function saveReadingPrefs(prefs: ReadingPrefs): void {
  writeJson(PREFS_KEY, prefs);
}

export function loadReadingPosition(project: string): ReadingPosition | null {
  const raw = readJson(POSITION_PREFIX + project);
  if (typeof raw.chapter !== 'string') return null;
  const offset = typeof raw.offset === 'number' && raw.offset > 0 ? Math.floor(raw.offset) : 0;
  return { chapter: raw.chapter, offset };
}

export function saveReadingPosition(project: string, position: ReadingPosition): void {
  writeJson(POSITION_PREFIX + project, position);
}

export interface ReadingChapter {
  title: string;
  words: number;
  /** Texte brut du chapitre, mis en page seulement quand il est affiche. */
  source: string;
}

/** Chapitres du roman ; celui qui est ouvert est lu dans l'editeur, a jour. */
export function readingChapters(controller: EditorController): ReadingChapter[] {
  const open = controller.activeType() === 'chapter' ? controller.activeTab() : null;
  const editor = open === null ? null : document.getElementById('editor');
  const { chapters } = controller.data();

  return Object.keys(chapters).map((title) => {
    const source = title === open && editor ? editor.innerHTML : (chapters[title] ?? '');
    return { title, source, words: countWordsInHtml(source) };
  });
}

/** Paragraphes prets a afficher : sans fiches, fautes ni commentaires. */
export function readingHtml(source: string, settings: ExportSettings): string {
  const { content } = settings;
  const blocks = parseChapterHtml(source, {
    keepFormatting: false,
    ignoreEmptyLines: content.ignoreEmptyLines,
    separators: true,
    separatorSymbol: EXPORT_SEPARATOR_SYMBOLS[content.sceneSeparator]
  });
  const first = blocks[0];
  if (content.dropCaps && first?.kind === 'paragraph' && splitDropCap(first) !== null) {
    first.dropCap = 'classic';
  }
  return blocks.map(blockToHtml).join('');
}

// ----------------------------------------------------------------------------
// Texte affiche
// ----------------------------------------------------------------------------

export interface TextMap {
  length: number;
  at(offset: number): { node: Text; offset: number } | null;
}

export function mapText(root: HTMLElement): TextMap {
  const nodes: Text[] = [];
  const starts: number[] = [];
  let length = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (node.length === 0) continue;
    nodes.push(node);
    starts.push(length);
    length += node.length;
  }

  return {
    length,
    at(offset) {
      if (offset < 0 || offset >= length) return null;
      let low = 0;
      let high = nodes.length - 1;
      while (low < high) {
 const middle = (low + high + 1) >> 1;
        if (starts[middle] <= offset) low = middle;
        else high = middle - 1;
      }
      return { node: nodes[low], offset: offset - starts[low] };
    }
  };
}

// ----------------------------------------------------------------------------
// Retour a l'editeur
// ----------------------------------------------------------------------------

/** Espaces et caracteres invisibles : ils different entre lecture et editeur. */
const IGNORED = /[\s\u200B-\u200D\u2060\uFEFF]/;

function compact(text: string): string {
  return Array.from(text).filter((char) => !IGNORED.test(char)).join('');
}

/** Debut d'un passage et son rang, si les memes mots reviennent plusieurs fois. */
export interface ReadingPassage {
  text: string;
  rank: number;
}

export function readingPassage(root: HTMLElement, offset: number): ReadingPassage | null {
  const point = mapText(root).at(offset);
  if (!point) return null;

  // Un separateur de scene s'ecrit autrement dans l'editeur : on part du
  // paragraphe qui suit.
  const paragraphs = Array.from(root.querySelectorAll<HTMLElement>('p:not(.separator):not(.empty)'));
  const range = document.createRange();
  const current = paragraphs.find((p) => p.contains(point.node));
  if (current) {
    range.setStart(point.node, point.offset);
    range.setEnd(current, current.childNodes.length);
  } else {
    const next = paragraphs.find((p) => point.node.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!next) return null;
    range.selectNodeContents(next);
  }

  const text = compact(range.toString()).slice(0, 80);
  if (text === '') return null;

  const before = document.createRange();
  before.setStart(root, 0);
  before.setEnd(range.startContainer, range.startOffset);
  const head = compact(before.toString());
  const whole = head + text;
  let rank = 0;
  for (let i = whole.indexOf(text); i >= 0 && i < head.length; i = whole.indexOf(text, i + 1)) rank += 1;
  return { text, rank };
}

/** Place le curseur sur le passage ; faux s'il n'est pas (encore) affiche. */
export function showPassage(editor: HTMLElement, passage: ReadingPassage): boolean {
  let text = '';
  const nodes: Text[] = [];
  const offsets: number[] = [];
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (let i = 0; i < node.length; i++) {
      if (IGNORED.test(node.data[i])) continue;
      text += node.data[i];
      nodes.push(node);
      offsets.push(i);
    }
  }

  let index = text.indexOf(passage.text);
  for (let i = 0; i < passage.rank && index >= 0; i++) {
    const next = text.indexOf(passage.text, index + 1);
    if (next < 0) break;
    index = next;
  }
  if (index < 0) return false;

  const range = document.createRange();
  range.setStart(nodes[index], offsets[index]);
  range.collapse(true);
  editor.focus({ preventScroll: true });
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);

  const container = editor.closest<HTMLElement>('.editor-scroll-container');
  const rect = range.getClientRects()[0] ?? nodes[index].parentElement?.getBoundingClientRect();
  if (container && rect) {
    const box = container.getBoundingClientRect();
    container.scrollTop += rect.top - box.top - box.height / 3;
  }
  return true;
}

/** Ouvre le chapitre dans l'editeur, au passage lu. */
export function editPassage(controller: EditorController, chapter: string, passage: ReadingPassage | null): void {
  if (controller.activeTab() !== chapter || controller.activeType() !== 'chapter') {
    controller.openItem(chapter, 'chapter');
  }
  if (passage === null) return;

  let tries = 0;
  const attempt = (): void => {
    tries += 1;
    const editor = document.getElementById('editor');
    const shown = controller.activeTab() === chapter && controller.activeType() === 'chapter';
    if (editor && shown && showPassage(editor, passage)) return;
    if (tries < 20) window.setTimeout(attempt, 80);
  };
  // Apres l'affichage du chapitre, qui replace d'abord le curseur lui-meme.
  window.setTimeout(attempt, 120);
}
