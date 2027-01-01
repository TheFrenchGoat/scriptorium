// Barre d'outils personnalisable : liste des blocs, leur ordre et les blocs masques.
// Deux zones : a gauche ce qui met le texte en forme, a droite les outils.
// Un bloc ajoute dans une future version apparait a sa place d'origine.
import type { EditorPrefs } from '../../shared/types';

export type ToolbarItemId =
  | 'history' | 'type' | 'format' | 'superscript' | 'font' | 'size' | 'color'
  | 'characters' | 'align' | 'search' | 'replace'
  | 'dictionary' | 'repetitions' | 'drafts' | 'notes' | 'session' | 'focus';

export type ToolbarZone = 'left' | 'right';

export interface ToolbarItem {
  id: ToolbarItemId;
  zone: ToolbarZone;
  /** Deux blocs voisins de familles differentes sont separes par un trait. */
  family: string;
  fr: string;
  en: string;
  /** Present seulement dans les romans, ou seulement dans les scenarios. */
  only?: 'novel' | 'screenplay';
}

/** L'ordre de cette liste est l'ordre d'origine. */
export const TOOLBAR_ITEMS: readonly ToolbarItem[] = [
  { id: 'history', zone: 'left', family: 'history', fr: 'Annuler et rétablir', en: 'Undo and redo' },
  { id: 'type', zone: 'left', family: 'type', fr: 'Type de paragraphe', en: 'Paragraph type', only: 'screenplay' },
  { id: 'format', zone: 'left', family: 'style', fr: 'Gras, italique, souligné', en: 'Bold, italic, underline' },
  { id: 'superscript', zone: 'left', family: 'style', fr: 'Exposant', en: 'Superscript', only: 'novel' },
  { id: 'font', zone: 'left', family: 'text', fr: 'Police', en: 'Font', only: 'novel' },
  { id: 'size', zone: 'left', family: 'text', fr: 'Taille du texte', en: 'Text size', only: 'novel' },
  { id: 'color', zone: 'left', family: 'text', fr: 'Couleur du texte', en: 'Text color' },
  { id: 'characters', zone: 'left', family: 'text', fr: 'Caractères spéciaux et lettrine', en: 'Special characters and drop cap' },
  { id: 'align', zone: 'left', family: 'align', fr: 'Alignement', en: 'Alignment', only: 'novel' },
  { id: 'search', zone: 'left', family: 'search', fr: 'Recherche dans le projet', en: 'Search the project' },
  { id: 'replace', zone: 'left', family: 'search', fr: 'Remplacer', en: 'Replace' },
  { id: 'dictionary', zone: 'right', family: 'tools', fr: 'Dictionnaire', en: 'Dictionary' },
  { id: 'repetitions', zone: 'right', family: 'tools', fr: 'Répétitions', en: 'Repetitions' },
  { id: 'drafts', zone: 'right', family: 'tools', fr: 'Brouillons', en: 'Drafts' },
  { id: 'notes', zone: 'right', family: 'tools', fr: 'Notes', en: 'Notes' },
  { id: 'session', zone: 'right', family: 'tools', fr: 'Session d’écriture', en: 'Writing session' },
  { id: 'focus', zone: 'right', family: 'tools', fr: 'Concentration', en: 'Focus mode' }
];

/** Blocs masques par « Barre simple ». */
export const SIMPLE_HIDDEN: readonly ToolbarItemId[] = [
  'superscript', 'font', 'size', 'color', 'characters', 'align', 'replace', 'repetitions', 'drafts'
];

const KNOWN = new Map<string, ToolbarItem>(TOOLBAR_ITEMS.map((item) => [item.id, item]));

/** Ordre complet : les choix enregistres, puis chaque bloc manquant apres son voisin d'origine. */
export function toolbarOrder(saved: unknown): ToolbarItem[] {
  const result: ToolbarItem[] = [];
  for (const id of Array.isArray(saved) ? saved : []) {
    const item = KNOWN.get(String(id));
    if (item && !result.includes(item)) result.push(item);
  }
  TOOLBAR_ITEMS.forEach((item, index) => {
    if (result.includes(item)) return;
    const previous = TOOLBAR_ITEMS[index - 1];
    result.splice(previous ? result.indexOf(previous) + 1 : 0, 0, item);
  });
  return result;
}

export function toolbarHidden(saved: unknown): Set<ToolbarItemId> {
  return new Set((Array.isArray(saved) ? saved : []).filter((id) => KNOWN.has(String(id))) as ToolbarItemId[]);
}

export function toolbarLayout(prefs: EditorPrefs): { left: ToolbarItem[]; right: ToolbarItem[]; hidden: Set<ToolbarItemId> } {
  const order = toolbarOrder(prefs.toolbarOrder);
  return {
    left: order.filter((item) => item.zone === 'left'),
    right: order.filter((item) => item.zone === 'right'),
    hidden: toolbarHidden(prefs.toolbarHidden)
  };
}

/** Place un bloc avant ou apres un autre bloc de la meme zone. */
export function moveToolbarItem(order: ToolbarItem[], id: ToolbarItemId, target: ToolbarItemId): ToolbarItem[] {
  const from = order.findIndex((item) => item.id === id);
  const to = order.findIndex((item) => item.id === target);
  if (from < 0 || to < 0 || from === to || order[from].zone !== order[to].zone) return order;
  const next = [...order];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
