// src/renderer/components/editor/controller/typography-reveal.ts
// Typographie (etape 2b-2) : montrer un cas dans l'editeur (bouton "Aller a").
// La fenetre ouvre le chapitre avec openItem, puis appelle
// revealTypographyCase jusqu'a ce que l'editeur affiche ce chapitre.

import { rangeForTypoIssue } from '../../../lib/typography-html';
import type { EditorController, TypoReportItem } from './types';

export interface TypographyRevealContext {
  s: {
    readonly activeType?: string;
    readonly activeTab?: string | null;
    readonly editorEl?: HTMLElement | null;
  };
}

export type TypographyRevealActions = Pick<EditorController, 'revealTypographyCase'>;

export function createTypographyReveal(ctx: TypographyRevealContext): TypographyRevealActions {
  const { s } = ctx;

  // Selectionne le cas dans root (editeur du chapitre ou element du scenario).
  function selectIssue(root: HTMLElement, item: TypoReportItem): boolean {
    const range = rangeForTypoIssue(root, item);
    if (!range) return false;
    try {
      root.focus({ preventScroll: true });
    } catch {
      // Focus impossible : la selection est tout de meme posee.
    }
    const selection = window.getSelection();
    if (!selection) return false;
    selection.removeAllRanges();
    selection.addRange(range);
    const node = range.startContainer;
    const target = node.nodeType === 1 ? (node as Element) : node.parentElement;
    if (target) target.scrollIntoView({ block: 'center' });
    return true;
  }

  // Scenario : l'element est retrouve par son id dans la scene affichee.
  function revealInScene(item: TypoReportItem): boolean {
    if (s.activeType !== 'scene' || s.activeTab !== item.chapter || typeof item.element !== 'string') {
      return false;
    }
    const found = document.querySelector('[data-screenplay-element-id="' + CSS.escape(item.element) + '"]');
    if (!(found instanceof HTMLElement) || !found.isConnected) return false;
    const inner = found.isContentEditable ? null : found.querySelector('[contenteditable]');
    const root = inner instanceof HTMLElement ? inner : found;
    return selectIssue(root, item);
  }

  function revealTypographyCase(item: TypoReportItem): boolean {
    if (typeof item.element === 'string') return revealInScene(item);
    const editor = s.editorEl;
    if (s.activeType !== 'chapter' || s.activeTab !== item.chapter || !editor || !editor.isConnected) {
      return false;
    }
    return selectIssue(editor, item);
  }

  return { revealTypographyCase };
}
