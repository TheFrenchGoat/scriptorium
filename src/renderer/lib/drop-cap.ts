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
function findTarget(editor: HTMLElement): { block: HTMLElement; letter: Element } | null {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let block: HTMLElement | null = null;
  let letter: Element = editor;
  let start = '';

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    if (block === null) {
      if (text.trim() === '') continue;
      const closest = node.parentElement?.closest<HTMLElement>(BLOCKS) ?? editor;
      block = editor.contains(closest) ? closest : editor;
      letter = node.parentElement ?? editor;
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
  return align === 'center' || align === 'right' || align === 'end' ? null : { block, letter };
}

let measureContext: CanvasRenderingContext2D | null = null;

/** Mesure en grand : les petites tailles sont arrondies au pixel. */
const PROBE = 400;

interface FontMetrics {
  size: number;
  ascent: number;
  descent: number;
  cap: number;
  /** Place prise dans la ligne au-dessus et au-dessous du pied des lettres. */
  above: number;
  below: number;
}

function measureFont(el: Element): FontMetrics | null {
  measureContext ??= document.createElement('canvas').getContext('2d');
  if (!measureContext) return null;
  const css = getComputedStyle(el);
  const size = parseFloat(css.fontSize);
  measureContext.font = `${css.fontStyle} ${css.fontWeight} ${PROBE}px ${css.fontFamily}`;
  const box = measureContext.measureText('H');
  const ratio = size / PROBE;
  const ascent = box.fontBoundingBoxAscent * ratio;
  const descent = box.fontBoundingBoxDescent * ratio;
  const line = parseFloat(css.lineHeight) || ascent + descent;
  const spare = (line - ascent - descent) / 2;
  return { size, ascent, descent, cap: box.actualBoundingBoxAscent * ratio, above: ascent + spare, below: descent + spare };
}

/**
 * Mesures de la lettrine, calculees sur la police et la taille reelles du
 * texte : son pied est pose sur celui de la troisieme ligne.
 */
function capDeclarations(block: HTMLElement, letter: Element): string {
  const text = measureFont(letter);
  const strut = measureFont(block);
  if (!text || !strut || !(text.cap > 0)) return '';

  const above = Math.max(text.above, strut.above);
  const pitch = above + Math.max(text.below, strut.below);
  const drop = (DROP_CAP_LINES - 1) * pitch;
  const scale = (drop + text.cap) / text.cap;
  const line = DROP_CAP_LINES * pitch;
  const baseline = (line + (text.ascent - text.descent) * scale) / 2;
  const top = above + drop - baseline;
  const size = text.size * scale;
  const px = (value: number): string => `${value.toFixed(2)}px`;

  // Une lettre flottante sort de la ligne : le trait place sous un nom de
  // fiche commence alors apres elle, au lieu de la traverser.
  return (
    `float: left; font-size: ${px(size)}; line-height: ${px(line)}; ` +
    `margin: ${px(top)} ${px(size * 0.08)} ${px(-top - 2)} 0;`
  );
}

function buildRules(editor: HTMLElement): string {
  const target = findTarget(editor);
  if (target === null) return '';
  const { block, letter } = target;

  const declarations = capDeclarations(block, letter);
  if (declarations === '') return '';

  let path = '';
  for (let el: HTMLElement = block; el !== editor && el.parentElement; el = el.parentElement) {
    const position = Array.prototype.indexOf.call(el.parentElement.children, el) + 1;
    path = ` > :nth-child(${position})${path}`;
  }

  const selector = `#editor${path}`;
  const rules = [
    `${selector}::first-letter { ${declarations} }`,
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
  // Interligne, police ou marges changes par les reglages : la hauteur bouge.
  const sizes = new ResizeObserver(schedule);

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
   attributeFilter: ['style', 'align', 'size', 'face', 'class']
        });
        sizes.observe(editor);
      } else {
 observer.disconnect();
        sizes.disconnect();
      }
    }
    refresh();
  };

  readSetting();
  window.addEventListener(EXPORT_SETTINGS_EVENT, readSetting);
  document.fonts.addEventListener('loadingdone', schedule);

  return () => {
    window.removeEventListener(EXPORT_SETTINGS_EVENT, readSetting);
    document.fonts.removeEventListener('loadingdone', schedule);
    observer.disconnect();
    sizes.disconnect();
    if (frame !== 0) cancelAnimationFrame(frame);
    style.remove();
  };
}
