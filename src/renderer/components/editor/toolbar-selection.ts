// Barre d'outils : lecture et mise en forme du texte selectionne (sans affichage).
import { getFontAlias } from './fontAliases';
import { getSelectedTextParts, isInsideWorldBuildingMention } from '../../lib/text-color';
import type { ScreenplayElementType } from '../../../shared/types';

export const SCREENPLAY_ELEMENT_TYPES: readonly ScreenplayElementType[] = [
  'action',
  'character',
  'parenthetical',
  'dialogue',
  'transition',
  'shot'
];

export const SCREENPLAY_ROOT_SELECTOR =
  '.screenplay-element-content, .screenplay-scene-heading';

export type TextAlignment = 'left' | 'center' | 'right' | 'justify';

/**
 * Les marques du correcteur (vague bleue) sont dessinées avec un soulignement
 * CSS. Chromium les prend pour un vrai soulignement : la commande « underline »
 * croit alors devoir l'enlever et ne fait rien. Pendant la commande, la classe
 * exec-format-busy masque ces vagues (voir style.css), puis elle est retirée.
 * Couvre le bouton U et le raccourci Ctrl+U.
 */
export const DECORATION_COMMANDS = new Set(['underline', 'strikethrough']);

export function installFormatCommandGuard(): void {
  const html = document.documentElement;

  if (html.dataset.formatGuard === '1') {
    return;
  }

  html.dataset.formatGuard = '1';

  const original = document.execCommand.bind(document);

  document.execCommand = (
    commandId: string,
    showUI?: boolean,
    value?: string
  ): boolean => {
    if (!DECORATION_COMMANDS.has(String(commandId).toLowerCase())) {
      return original(commandId, showUI, value);
    }

    html.classList.add('exec-format-busy');

    try {
      return original(commandId, showUI, value);
    } finally {
      html.classList.remove('exec-format-busy');
    }
  };
}

installFormatCommandGuard();
export const DEFAULT_FONT = 'Roboto';
export const DEFAULT_FONT_SIZE = 16;
export const MIN_FONT_SIZE = 8;
export const MAX_FONT_SIZE = 96;

// ---------------------------------------------------------------------------
// RECHERCHE DES ÉLÉMENTS D’ÉDITION
// ---------------------------------------------------------------------------

export function getNovelEditor(): HTMLElement | null {
  const editor = document.getElementById('editor');
  return editor instanceof HTMLElement ? editor : null;
}

export function getElementFromNode(node: Node | null): HTMLElement | null {
  if (!node) {
    return null;
  }

  if (node instanceof HTMLElement) {
    return node;
  }

  return node.parentElement;
}

export function isScreenplayElementType(
  value: string | undefined
): value is ScreenplayElementType {
  return SCREENPLAY_ELEMENT_TYPES.includes(value as ScreenplayElementType);
}

/** Retourne le contentEditable auquel appartient une sélection. */
export function getWritingRootForRange(range: Range): HTMLElement | null {
  const novelEditor = getNovelEditor();

  if (
    novelEditor &&
    novelEditor.contains(range.startContainer) &&
    novelEditor.contains(range.endContainer)
  ) {
    return novelEditor;
  }

  const startElement = getElementFromNode(range.startContainer);
  const endElement = getElementFromNode(range.endContainer);

  if (!startElement || !endElement) {
    return null;
  }

  const screenplayRoot =
    startElement.closest<HTMLElement>(SCREENPLAY_ROOT_SELECTOR);

  if (!screenplayRoot) {
    return null;
  }

  const endBelongsToRoot =
    endElement === screenplayRoot || screenplayRoot.contains(endElement);

  return endBelongsToRoot ? screenplayRoot : null;
}

export function getCurrentWritingRoot(): HTMLElement | null {
  const selection = window.getSelection();

  if (selection && selection.rangeCount > 0) {
    const root = getWritingRootForRange(selection.getRangeAt(0));

    if (root) {
      return root;
    }
  }

  const activeElement = document.activeElement;

  if (activeElement instanceof HTMLElement) {
    if (activeElement.id === 'editor') {
      return activeElement;
    }

    const screenplayEditable =
      activeElement.closest<HTMLElement>(SCREENPLAY_ROOT_SELECTOR);

    if (screenplayEditable) {
      return screenplayEditable;
    }
  }

  return null;
}

export function rangeBelongsToRoot(range: Range, root: HTMLElement): boolean {
  return root.contains(range.startContainer) && root.contains(range.endContainer);
}

/** Recherche l’élément de scénario associé à la sélection ou au focus. */
export function getActiveScreenplayElement(): ActiveScreenplayElement | null {
  const selection = window.getSelection();
  let sourceElement: HTMLElement | null = null;

  if (selection && selection.rangeCount > 0) {
    sourceElement = getElementFromNode(selection.anchorNode);
  }

  if (!sourceElement && document.activeElement instanceof HTMLElement) {
    sourceElement = document.activeElement;
  }

  const wrapper = sourceElement?.closest<HTMLElement>(
    '[data-screenplay-element-id]'
  );

  if (!wrapper) {
    return null;
  }

  const id = wrapper.dataset.screenplayElementId;

  if (!id) {
    return null;
  }

  let type = wrapper.dataset.screenplayElementType;

  // Certains composants posent le type sur le contentEditable plutôt que
  // sur son conteneur. On vérifie donc également l’enfant éditable.
  const editable = wrapper.matches('.screenplay-element-content')
    ? wrapper
    : wrapper.querySelector<HTMLElement>('.screenplay-element-content');

  if (!isScreenplayElementType(type)) {
    type = editable?.dataset.screenplayElementType;
  }

  if (!isScreenplayElementType(type)) {
    return null;
  }

  return { id, type, editable };
}

export function isSceneHeadingFocused(): boolean {
  const selection = window.getSelection();

  const sourceElement = selection?.anchorNode
    ? getElementFromNode(selection.anchorNode)
    : document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  return Boolean(sourceElement?.closest('.screenplay-scene-heading'));
}

// ---------------------------------------------------------------------------
// MESURE ET APPLICATION DE LA MISE EN FORME
// ---------------------------------------------------------------------------

export function normalizeFontFamily(value: string): string {
  return value.replace(/["']/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function getReadableFontName(fontFamily: string): string {
  const normalized = normalizeFontFamily(fontFamily);

  const exactChoice = FONTS.find(
    (font) => normalizeFontFamily(font.css) === normalized
  );

  if (exactChoice) {
    return exactChoice.label;
  }

  const firstFont = fontFamily.split(',')[0]?.replace(/["']/g, '').trim();

  if (!firstFont) {
    return DEFAULT_FONT;
  }

  // Polices LibreOffice (Liberation Sans, Serif, Mono) : équivalent Windows.
  const alias = getFontAlias(firstFont);

  if (alias) {
    return alias;
  }

  const listed = FONTS.find(
    (font) => font.label.toLowerCase() === firstFont.toLowerCase()
  );

  return listed ? listed.label : firstFont;
}

export function parseFontSize(value: string): number | null {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export function clampFontSize(value: number): number {
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, value));
}

/** Applique un style CSS directement aux portions de texte sélectionnées. */
export function applyInlineStyleToSelection(
  root: HTMLElement,
  styles: Partial<CSSStyleDeclaration>,
  options?: InlineStyleOptions
): boolean {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return false;
  }

  const sourceRange = selection.getRangeAt(0);

  if (sourceRange.collapsed || !rangeBelongsToRoot(sourceRange, root)) {
    return false;
  }

  let parts = getSelectedTextParts(sourceRange, root);

  if (options?.skipWorldBuilding) {
    parts = parts.filter((part) => !isInsideWorldBuildingMention(part.textNode));
  }

  if (parts.length === 0) {
    return false;
  }

  const insertedSpans: HTMLSpanElement[] = [];

  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];

    if (!part.textNode.isConnected) {
      continue;
    }

    const partRange = document.createRange();

    try {
      partRange.setStart(part.textNode, part.startOffset);
      partRange.setEnd(part.textNode, part.endOffset);
    } catch {
      continue;
    }

    const selectedContent = partRange.extractContents();
    const span = document.createElement('span');

    Object.assign(span.style, styles);

    if (options?.attributes) {
      Object.entries(options.attributes).forEach(([name, value]) => {
        span.setAttribute(name, value);
      });
    }

    span.appendChild(selectedContent);
    partRange.insertNode(span);
    insertedSpans.unshift(span);
  }

  if (insertedSpans.length === 0) {
    return false;
  }

  const restoredRange = document.createRange();
  restoredRange.setStartBefore(insertedSpans[0]);
  restoredRange.setEndAfter(insertedSpans[insertedSpans.length - 1]);

  selection.removeAllRanges();
  selection.addRange(restoredRange);

  return true;
}

/**
 * Vrai soulignement : balise <u> ou style écrit sur l'élément. Le soulignement
 * venant d'une classe CSS (vague du correcteur) n'est pas compté.
 */
export function hasExplicitUnderline(node: Node | null, root: HTMLElement): boolean {
  let element = getElementFromNode(node);

  while (element) {
    if (element.tagName === 'U') {
      return true;
    }

    const line =
      element.style.textDecorationLine || element.style.textDecoration || '';

    if (line.includes('underline')) {
      return true;
    }

    if (element === root) {
      break;
    }

    element = element.parentElement;
  }

  return false;
}

export function isSelectionUnderlined(range: Range, root: HTMLElement): boolean {
  if (range.collapsed) {
    return hasExplicitUnderline(range.startContainer, root);
  }

  const parts = getSelectedTextParts(range, root);

  if (parts.length === 0) {
    return hasExplicitUnderline(range.startContainer, root);
  }

  return parts.every((part) => hasExplicitUnderline(part.textNode, root));
}

// Exposant (lot F2) : vraie balise sup entre le texte et la racine.
export function hasSuperscript(node: Node | null, root: HTMLElement): boolean {
  let element = getElementFromNode(node);

  while (element) {
    if (element.tagName === 'SUP') {
      return true;
    }

    if (element === root) {
      break;
    }

    element = element.parentElement;
  }

  return false;
}

export function isSelectionSuperscript(range: Range, root: HTMLElement): boolean {
  if (range.collapsed) {
    return hasSuperscript(range.startContainer, root);
  }

  const parts = getSelectedTextParts(range, root);

  if (parts.length === 0) {
    return hasSuperscript(range.startContainer, root);
  }

  return parts.every((part) => hasSuperscript(part.textNode, root));
}

export function readAlignment(value: string): TextAlignment {
  if (value === 'center' || value === '-webkit-center') {
    return 'center';
  }

  if (value === 'right' || value === 'end' || value === '-webkit-right') {
    return 'right';
  }

  if (value === 'justify') {
    return 'justify';
  }

  return 'left';
}
export function getSelectionFormatting(root: HTMLElement): SelectionFormatting | null {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);

  if (!rangeBelongsToRoot(range, root)) {
    return null;
  }

  const fontFamilies = new Set<string>();
  const fontSizes = new Set<number>();
  let firstComputedStyle: CSSStyleDeclaration | null = null;

  if (!range.collapsed) {
    for (const part of getSelectedTextParts(range, root)) {
      const element = getElementFromNode(part.textNode);

      if (!element) {
        continue;
      }

      const computedStyle = window.getComputedStyle(element);

      if (!firstComputedStyle) {
        firstComputedStyle = computedStyle;
      }

      fontFamilies.add(getReadableFontName(computedStyle.fontFamily));

      const size = parseFontSize(computedStyle.fontSize);

      if (size !== null) {
        fontSizes.add(size);
      }
    }
  }

  if (!firstComputedStyle) {
    const element = getElementFromNode(selection.anchorNode) ?? root;
    const computedStyle = window.getComputedStyle(element);

    firstComputedStyle = computedStyle;
    fontFamilies.add(getReadableFontName(computedStyle.fontFamily));

    const size = parseFontSize(computedStyle.fontSize);

    if (size !== null) {
      fontSizes.add(size);
    }
  }

  const style: CSSStyleDeclaration = firstComputedStyle;
  const fontValues = Array.from(fontFamilies);
  const sizeValues = Array.from(fontSizes);
  const numericWeight = Number.parseInt(style.fontWeight, 10);

  return {
    fontFamily: fontValues[0] ?? DEFAULT_FONT,
    fontSize: sizeValues[0] ?? DEFAULT_FONT_SIZE,
    fontMixed: fontValues.length > 1,
    sizeMixed: sizeValues.length > 1,
    bold:
      style.fontWeight === 'bold' ||
      (!Number.isNaN(numericWeight) && numericWeight >= 600),
    italic: style.fontStyle === 'italic',
    underline: isSelectionUnderlined(range, root),
    superscript: isSelectionSuperscript(range, root),
    align: readAlignment(style.textAlign)
  };
}

export interface SelectionFormatting {
  fontFamily: string;
  fontSize: number | null;
  fontMixed: boolean;
  sizeMixed: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  superscript: boolean;
  align: TextAlignment;
}

export interface ActiveScreenplayElement {
  id: string;
  type: ScreenplayElementType;
  editable: HTMLElement | null;
}

export interface InlineStyleOptions {
  skipWorldBuilding?: boolean;
  attributes?: Record<string, string>;
}

export interface FontChoice {
  label: string;
  css: string;
}

export const FONTS: FontChoice[] = [
  { label: 'Roboto', css: "'Roboto', sans-serif" },
  { label: 'Arial', css: 'Arial, sans-serif' },
  { label: 'Georgia', css: 'Georgia, serif' },
  { label: 'Times New Roman', css: "'Times New Roman', serif" },
  { label: 'Courier New', css: "'Courier New', monospace" },
  { label: 'Verdana', css: 'Verdana, sans-serif' },
  { label: 'Trebuchet MS', css: "'Trebuchet MS', sans-serif" },
  { label: 'Merriweather', css: "'Merriweather', serif" }
];
