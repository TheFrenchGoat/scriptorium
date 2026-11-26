// src/renderer/components/editor/controller/screenplay-typography.ts
// Typographie du scenario (lot E1) : analyse et correction des elements
// action, dialogue et didascalie. Chaque scene joue le role d'un chapitre :
// item.chapter = id de la scene, item.element = id de l'element.
// Fonctions pures : l'ecriture et l'historique sont faits par typography-actions.ts.

import type { ScreenplayTextChange } from '../../../lib/project-history';
import { getSceneDisplayTitle } from '../../../lib/screenplay';
import { findTypoInHtml, fixOneTypoInHtml, fixTypoInHtml } from '../../../lib/typography-html';
import { createTypoKeep, typoOptionsFor, type TypoProjectSettings } from '../../../../shared/typography-project';
import type { ScreenplayElement, ScreenplayScene } from '../../../../shared/types';
import type { TypoReport, TypoReportItem } from './types';

// Reglages de recherche, tels que les donne typoOptionsFor.
type TypoOptions = ReturnType<typeof typoOptionsFor>;

// Types d'elements analyses (comme la correction automatique pendant la frappe).
const TYPO_TYPES: readonly string[] = ['action', 'dialogue', 'parenthetical'];

// Resultat d'une correction : nouvelles scenes et textes avant / apres.
export interface ScreenplayTypoFix {
  scenes: ScreenplayScene[];
  changes: ScreenplayTextChange[];
  count: number;
  touched: number;
}

// Vrai pour un element dont le texte est analyse.
export function isTypoElement(element: ScreenplayElement | null | undefined): element is ScreenplayElement {
  return (
    element !== null &&
    element !== undefined &&
    typeof element.html === 'string' &&
    TYPO_TYPES.indexOf(element.type) >= 0
  );
}

// Analyse les scenes demandees (dans l'ordre du scenario) et remplit report.
export function analyzeScreenplayTypography(
  report: TypoReport,
  scenes: readonly ScreenplayScene[],
  ids: readonly string[],
  settings: TypoProjectSettings,
  options: TypoOptions,
  language: 'fr' | 'en',
  limit: number,
): void {
  const wanted = new Set(ids);
  for (let index = 0; index < scenes.length; index += 1) {
    const scene = scenes[index];
    if (!scene || !wanted.has(scene.id)) continue;
    const keep = createTypoKeep(settings, scene.id);
    const label = getSceneDisplayTitle(scene, index, language);
    let found = 0;
    for (const element of scene.elements || []) {
      if (!isTypoElement(element)) continue;
      for (const item of findTypoInHtml(element.html, options, keep)) {
        found += 1;
        const category = item.issue.category;
        report.counts[category] = (report.counts[category] ?? 0) + 1;
        report.total += 1;
        if (report.items.length < limit) {
          report.items.push({ ...item, chapter: scene.id, element: element.id, label });
        } else {
          report.truncated = true;
        }
      }
    }
    if (found > 0) report.chapters += 1;
  }
}

// Corrige tous les cas des scenes demandees ; les scenes non modifiees sont gardees telles quelles.
export function fixScreenplayTypography(
  scenes: readonly ScreenplayScene[],
  ids: readonly string[],
  settings: TypoProjectSettings,
  options: TypoOptions,
): ScreenplayTypoFix {
  const wanted = new Set(ids);
  const next: ScreenplayScene[] = scenes.slice();
  const changes: ScreenplayTextChange[] = [];
  let count = 0;
  let touched = 0;
  for (let i = 0; i < next.length; i += 1) {
    const scene = next[i];
    if (!scene || !wanted.has(scene.id)) continue;
    const keep = createTypoKeep(settings, scene.id);
    const elements = (scene.elements || []).slice();
    let changed = false;
    for (let j = 0; j < elements.length; j += 1) {
      const element = elements[j];
      if (!isTypoElement(element)) continue;
      const fixed = fixTypoInHtml(element.html, options, keep);
      if (fixed.count === 0 || fixed.html === element.html) continue;
      elements[j] = { ...element, html: fixed.html };
      changes.push({ sceneId: scene.id, elementId: element.id, before: element.html, after: fixed.html });
      count += fixed.count;
      changed = true;
    }
    if (changed) {
      next[i] = { ...scene, elements };
      touched += 1;
    }
  }
  return { scenes: next, changes, count, touched };
}

// Corrige un seul cas ; null si le texte a change depuis l'analyse.
export function fixOneScreenplayTypo(
  scenes: readonly ScreenplayScene[],
  item: TypoReportItem,
): ScreenplayTypoFix | null {
  if (!item || !item.issue || typeof item.element !== 'string') return null;
  const sceneIndex = scenes.findIndex((scene) => Boolean(scene) && scene.id === item.chapter);
  if (sceneIndex < 0) return null;
  const scene = scenes[sceneIndex];
  const elements = (scene.elements || []).slice();
  const elementIndex = elements.findIndex((element) => isTypoElement(element) && element.id === item.element);
  if (elementIndex < 0) return null;
  const element = elements[elementIndex];
  const fixed = fixOneTypoInHtml(element.html, item);
  if (fixed.count === 0 || fixed.html === element.html) return null;
  elements[elementIndex] = { ...element, html: fixed.html };
  const next: ScreenplayScene[] = scenes.slice();
  next[sceneIndex] = { ...scene, elements };
  return {
    scenes: next,
    changes: [{ sceneId: scene.id, elementId: element.id, before: element.html, after: fixed.html }],
    count: fixed.count,
    touched: 1,
  };
}
