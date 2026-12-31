// src/shared/drop-cap.ts
// Lettrine au debut des chapitres : regle commune a l'editeur et aux exports.
//
// Une lettrine est posee si le chapitre commence par une lettre, avec
// au besoin un guillemet colle devant. Un dialogue (tiret, guillemet suivi
// d'une espace), un chiffre ou un separateur n'en recoivent jamais.

import type { ExportParagraphBlock, ExportRun } from './export-document';

/** Hauteur de la lettrine, en lignes de texte. */
export const DROP_CAP_LINES = 3;

/** Hauteur d'une capitale par rapport a la taille du caractere. */
const CAP_HEIGHT = 0.67;

// La ponctuation collee apres la lettre (L’homme) en fait partie, comme
// dans ::first-letter que l'editeur utilise.
const START = /^[«"“'‘]?\p{L}\p{M}*[’'.,;:!?…]*/u;

/** Debut du texte a agrandir, ou chaine vide si aucune lettrine ne convient. */
export function dropCapPrefix(text: string): string {
  return START.exec(text)?.[0] ?? '';
}

/**
 * Taille de la lettrine, en multiple de la taille du texte : sa capitale va
 * du haut de la premiere ligne au pied de la derniere.
 * `linePitch` : distance entre deux lignes, en multiple de la taille du texte.
 */
export function dropCapSize(linePitch: number): number {
  return ((DROP_CAP_LINES - 1) * linePitch) / CAP_HEIGHT + 1;
}

export interface DropCapParts {
  cap: ExportRun;
  rest: ExportRun[];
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

  const cap: ExportRun = { ...first, text: prefix };
  delete cap.sizePt;
  delete cap.superscript;
  delete cap.underline;
  return { cap, rest };
}

/** Regle CSS de la lettrine (PDF, apercu et ePub). */
export function dropCapCss(lineHeight: number): string {
  const size = dropCapSize(lineHeight);
  return (
    `.dropcap { float: left; font-size: ${size.toFixed(3)}em; ` +
    `line-height: ${((DROP_CAP_LINES * lineHeight) / size).toFixed(4)}; ` +
    'margin: 0 0.06em -0.1em 0; text-indent: 0; }'
  );
}
