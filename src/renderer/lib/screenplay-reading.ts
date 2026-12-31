// src/renderer/lib/screenplay-reading.ts
// Mode lecture des scenarios : pages, roles et retour a l'editeur.
// La mise en page est celle du PDF (voir screenplay-print.ts).

import type { ScreenplayDocument } from './screenplay-print';
import { buildTitlePageHtml } from './screenplay-print';
import {
  escapeScreenplayHtml,
  getSceneDisplayTitle,
  getSceneHeadingText,
  screenplayHtmlToPlainText
} from './screenplay';
import { getLanguage } from '../i18n';
import type { EditorController } from '../components/editor/useEditorController';

const MM = 96 / 25.4;

export interface ScriptSheet {
  width: number;
  height: number;
  left: number;
  top: number;
  textWidth: number;
  textHeight: number;
}

/** Feuille et marges du PDF, en pixels. */
export function scriptSheet(format: string): ScriptSheet {
  const [width, height] = format === 'letter' ? [215.9, 279.4] : [210, 297];
  return {
    width: width * MM,
    height: height * MM,
    left: 38 * MM,
    top: 25.4 * MM,
    textWidth: (width - 58) * MM,
    textHeight: (height - 50.8) * MM
  };
}

export interface ScriptScene {
  id: string;
  headingId: string;
  number: number;
  heading: string;
  workingTitle: string;
}

export interface ScriptRole {
  name: string;
  lines: number;
}

export interface ScriptReading {
  html: string;
  scenes: ScriptScene[];
  /** Personnages, du plus bavard au moins bavard. */
  roles: ScriptRole[];
  hasTitlePage: boolean;
}

/** Nom d'un personnage, sans (V.O.), (OFF), (SUITE)… */
export function roleName(cue: string): string {
  return cue
    .replace(/[(][^)]*[)]?/g, ' ')
    .replace(/\^/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleUpperCase();
}

export const TITLE_PAGE_ID = 'title-page';

export function buildScriptReading(projectName: string, screenplay: ScreenplayDocument): ScriptReading {
  const { settings } = screenplay;
  const counts = new Map<string, number>();
  const scenes: ScriptScene[] = [];

  const body = screenplay.scenes.map((scene, index) => {
    const heading = getSceneHeadingText(scene, settings.conventionLanguage);
    scenes.push({
      id: scene.id,
      headingId: scene.heading.id,
      number: index + 1,
      heading: heading || getSceneDisplayTitle(scene, index, getLanguage()),
      workingTitle: scene.workingTitle.trim()
    });

    // Un role va de son nom jusqu'a la prochaine ligne qui n'est ni une
    // replique ni une indication de jeu.
    let role = '';
    const elements = scene.elements.map((element) => {
      const text = screenplayHtmlToPlainText(element.html);
      if (!text.trim()) return '';
      if (element.type === 'character') role = roleName(text);
      else if (element.type !== 'dialogue' && element.type !== 'parenthetical') role = '';
      if (role !== '') {
        const spoken = element.type === 'dialogue' ? 1 : 0;
 counts.set(role, (counts.get(role) ?? 0) + spoken);
      }
      const content = escapeScreenplayHtml(text).replace(/\n/g, '<br>');
      const roleAttribute = role === '' ? '' : ` data-role="${escapeScreenplayHtml(role)}"`;
      return `<div class="element ${escapeScreenplayHtml(element.type)}" data-el="${escapeScreenplayHtml(element.id)}"${roleAttribute}>${content}</div>`;
    });

    // Le numero est un decor (::before) : il ne compte pas dans le texte.
    const number = settings.showSceneNumbersInExport ? ` data-number="${index + 1}"` : '';
    return (
      `<section class="scene" data-scene="${escapeScreenplayHtml(scene.id)}">` +
      `<div class="heading" data-el="${escapeScreenplayHtml(scene.heading.id)}"${number}>${escapeScreenplayHtml(heading)}</div>` +
      `${elements.join('')}</section>`
    );
  });

  const titlePage = buildTitlePageHtml(projectName, screenplay);
  return {
    html: titlePage.replace('<section class="title-page">', `<section class="title-page" data-el="${TITLE_PAGE_ID}">`) + body.join(''),
    scenes,
    roles: Array.from(counts, ([name, lines]) => ({ name, lines }))
      .filter((role) => role.lines > 0)
      .sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name)),
    hasTitlePage: titlePage !== ''
  };
}

/** Endroit du scenario : un paragraphe et un nombre de caracteres. */
export interface ScriptPlace {
  element: string;
  offset: number;
}

/** Ouvre la scene dans l'editeur, au passage lu. */
export function editScriptPlace(
  controller: EditorController,
  sceneId: string,
  place: ScriptPlace,
  /** Caracteres visibles (sans espaces) avant le passage, dans son paragraphe. */
  before: number
): void {
  if (controller.activeTab() !== sceneId || controller.activeType() !== 'scene') {
    controller.openItem(sceneId, 'scene');
  }

  let tries = 0;
  const attempt = (): void => {
    tries += 1;
    const scene = document.querySelector<HTMLElement>(`[data-screenplay-scene-id="${CSS.escape(sceneId)}"]`);
    if (!scene || controller.activeTab() !== sceneId) {
      if (tries < 20) window.setTimeout(attempt, 80);
      return;
    }

    const exact = scene.querySelector<HTMLElement>(`[data-screenplay-element-id="${CSS.escape(place.element)}"]`);
    // En-tete de scene : on se place au premier paragraphe.
    const found = exact ?? scene.querySelector<HTMLElement>('[data-screenplay-element-id]');
    const root = found && !found.isContentEditable ? (found.querySelector<HTMLElement>('[contenteditable]') ?? found) : found;
    if (root) {
      let left = exact ? before : 0;
      const range = document.createRange();
      range.selectNodeContents(root);
      range.collapse(true);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      search: for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        for (let i = 0; i < node.length; i++) {
          if (/\s/.test(node.data[i])) continue;
   if (left === 0) {
     range.setStart(node, i);
     range.collapse(true);
     break search;
          }
   left -= 1;
        }
      }
      root.focus({ preventScroll: true });
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    if (exact) exact.scrollIntoView({ block: 'center' });
    else scene.scrollIntoView({ block: 'start' });
  };
  // Apres l'affichage de la scene, avant la reprise habituelle du curseur.
  window.setTimeout(attempt, 120);
}
