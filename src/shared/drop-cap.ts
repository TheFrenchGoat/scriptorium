// src/shared/drop-cap.ts
// Lettrine au debut des chapitres : regle commune a l'editeur et aux exports.
//
// Une lettrine est posee si le chapitre commence par une lettre, avec
// au besoin un guillemet colle devant. Un dialogue (tiret, guillemet suivi
// d'une espace), un chiffre ou un separateur n'en recoivent jamais.

import type { ExportParagraphBlock, ExportRun } from './export-document';
import type { ExportDropCapStyle } from './types';

/** Hauteur de la lettrine de l'editeur, en lignes de texte. */
export const DROP_CAP_LINES = 3;

export interface DropCapLook {
  lines: number;
  bold?: boolean;
  italic?: boolean;
  /** Couleur hexadecimale sans #. */
  color?: string;
  /** Lettre dans un cadre, ou en blanc sur un carre noir. */
  box?: 'frame' | 'fill';
}

export const DROP_CAP_LOOKS: Readonly<Record<ExportDropCapStyle, DropCapLook>> = {
  classic: { lines: 3 },
  small: { lines: 2 },
  large: { lines: 4 },
  bold: { lines: 3, bold: true },
  italic: { lines: 3, italic: true },
  color: { lines: 3, color: '8b1e2d' },
  framed: { lines: 3, box: 'frame' },
  filled: { lines: 3, bold: true, color: 'ffffff', box: 'fill' }
};

export const DROP_CAP_STYLES = Object.keys(DROP_CAP_LOOKS) as ExportDropCapStyle[];

/** Hauteur d'une capitale par rapport a la taille du caractere. */
const CAP_HEIGHT = 0.67;
/** Part de la hauteur du cadre occupee par la lettre. */
const BOX_FILL = 0.62;
const BOX_BORDER = 0.04;

// La ponctuation collee apres la lettre (L’homme) en fait partie, comme
// dans ::first-letter que l'editeur utilise.
const START = /^[«"“'‘]?\p{L}\p{M}*[’'.,;:!?…]*/u;

/** Debut du texte a agrandir, ou chaine vide si aucune lettrine ne convient. */
export function dropCapPrefix(text: string): string {
  return START.exec(text)?.[0] ?? '';
}

/**
 * Hauteur de la lettrine : du haut des capitales de la premiere ligne au
 * pied de la derniere. Toutes les mesures sont des multiples de la taille du
 * texte ; `linePitch` est la distance entre deux lignes.
 */
export function dropCapHeight(linePitch: number, lines: number): number {
  return (lines - 1) * linePitch + CAP_HEIGHT;
}

/** Taille du caractere de la lettrine, en multiple de la taille du texte. */
export function dropCapSize(linePitch: number, look: DropCapLook): number {
  return (dropCapHeight(linePitch, look.lines) * (look.box ? BOX_FILL : 1)) / CAP_HEIGHT;
}

export interface DropCapParts {
  cap: ExportRun;
  rest: ExportRun[];
  look: DropCapLook;
}

/** Separe la lettrine du reste du paragraphe, ou null si rien ne convient. */
export function splitDropCap(block: ExportParagraphBlock): DropCapParts | null {
  const [first, ...others] = block.runs;
  if (!first || block.align) return null;

  const prefix = dropCapPrefix(first.text);
  if (prefix === '') return null;

  const remaining = first.text.slice(prefix.length);
  const rest = remaining === '' ? others : [{ ...first, text: remaining }, ...others];
  if (!rest.some((run) => run.text.trim() !== '')) return null;

  const look = DROP_CAP_LOOKS[block.dropCap ?? 'classic'] ?? DROP_CAP_LOOKS.classic;
  const cap: ExportRun = { ...first, text: prefix };
  delete cap.sizePt;
  delete cap.superscript;
  delete cap.underline;
  if (look.bold) cap.bold = true;
  if (look.italic) cap.italic = true;
  if (look.color) cap.color = look.color;
  return { cap, rest, look };
}

/** Regle CSS de la lettrine (PDF, apercu et ePub). */
export function dropCapCss(lineHeight: number, style: ExportDropCapStyle): string {
  const look = DROP_CAP_LOOKS[style] ?? DROP_CAP_LOOKS.classic;
  const size = dropCapSize(lineHeight, look);
  const css = ['float: left', `font-size: ${size.toFixed(3)}em`, 'text-indent: 0'];
  if (look.color) css.push(`color: #${look.color}`);

  if (look.box) {
    // Le cadre va lui aussi du haut des capitales au pied de la derniere ligne.
    const border = look.box === 'frame' ? BOX_BORDER : 0;
    const height = dropCapHeight(lineHeight, look.lines) / size - 2 * border;
    const top = Math.max(0, (lineHeight / 2 - CAP_HEIGHT / 2) / size);
    css.push(`line-height: ${height.toFixed(4)}`, 'padding: 0 0.18em', `margin: ${top.toFixed(4)}em 0.14em 0 0`);
    css.push(look.box === 'frame' ? `border: ${border}em solid currentColor` : 'background: #000');
  } else {
    css.push(`line-height: ${((look.lines * lineHeight) / size).toFixed(4)}`, 'margin: 0 0.08em -0.1em 0');
  }

  return `.dropcap { ${css.join('; ')}; }`;
}
