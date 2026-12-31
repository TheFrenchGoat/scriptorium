// src/renderer/lib/drop-cap.ts
// Lettrine dans l'editeur : un simple effet d'affichage.
//
// Une regle CSS placee dans l'en-tete de la page designe le premier
// paragraphe du chapitre. Le HTML du chapitre n'est jamais modifie : rien
// n'est enregistre, copie ou compte en plus.

import { DROP_CAP_LINES, dropCapPrefix } from '../../shared/drop-cap';

/** Envoye par saveExportSettings, qui porte le reglage. */
export const EXPORT_SETTINGS_EVENT = 'scriptorium:export-settings';

const STYLE_ID = 'editor-dropcap-style';
const BLOCKS = 'p, div, h1, h2, h3, h4, h5, h6, li, blockquote, pre';

/** Paragraphe du premier texte non vide, si une lettrine lui convient. */
function findTarget(editor: HTMLElement): HTMLElement | null {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let block: HTMLElement | null = null;
  let start = '';

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    if (block === null) {
      if (text.trim() === '') continue;
      const closest = node.parentElement?.closest<HTMLElement>(BLOCKS) ?? editor;
      block = editor.contains(closest) ? closest : editor;
      start = text.replace(/^[ \r\n\t]+/, '');
    } else {
      if (!block.contains(node)) break;
      start += text;
    }
    if (start.length > 12) break;
  }

  if (block === null) return null;
  const prefix = dropCapPrefix(start);
  if (prefix === '' || start.slice(prefix.length).trim() === '') return null;

  const align = getComputedStyle(block).textAlign;
  return align === 'center' || align === 'right' || align === 'end' ? null : block;
}

function buildRules(editor: HTMLElement): string {
  const target = findTarget(editor);
  if (target === null) return '';

  let path = '';
  for (let el: HTMLElement = target; el !== editor && el.parentElement; el = el.parentElement) {
    const position = Array.prototype.indexOf.call(el.parentElement.children, el) + 1;
    path = ` > :nth-child(${position})${path}`;
  }

  const selector = `#editor${path}`;
  const rules = [
    `${selector}::first-letter { initial-letter: ${DROP_CAP_LINES}; margin-right: 0.08em; }`,
    `${selector} { text-indent: 0; }`
  ];
  // Texte pose directement sur la page : les paragraphes suivants gardent
  // leur retrait.
  if (path === '') rules.push('#editor > :is(p, div) { text-indent: var(--editor-indent, 0px); }');
  return rules.join('\n');
}

/** Tient la lettrine a jour pendant la frappe. Renvoie la fonction d'arret. */
export function watchDropCap(editor: HTMLElement, isEnabled: () => boolean): () => void {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  document.head.appendChild(style);

  let enabled = false;
  let frame = 0;

  const refresh = (): void => {
    frame = 0;
    const rules = enabled ? buildRules(editor) : '';
    if (style.textContent !== rules) style.textContent = rules;
  };
  const schedule = (): void => {
    if (frame === 0) frame = requestAnimationFrame(refresh);
  };
  const observer = new MutationObserver(schedule);

  const readSetting = (): void => {
    const next = isEnabled();
    if (next !== enabled) {
      enabled = next;
      // Reglage eteint : aucune surveillance, donc aucun cout.
      if (enabled) {
        observer.observe(editor, {
   childList: true,
   characterData: true,
          subtree: true,
   attributes: true,
   attributeFilter: ['style', 'align']
        });
      } else {
 observer.disconnect();
      }
    }
    refresh();
  };

  readSetting();
  window.addEventListener(EXPORT_SETTINGS_EVENT, readSetting);

  return () => {
    window.removeEventListener(EXPORT_SETTINGS_EVENT, readSetting);
    observer.disconnect();
    if (frame !== 0) cancelAnimationFrame(frame);
    style.remove();
  };
}
