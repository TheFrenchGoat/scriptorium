// src/renderer/lib/search.ts
// Recherche globale (lecture seule) : chapitres + fiches World Building, avec
// extraits de contexte autour de chaque occurrence.
//
// Pour les fiches, la recherche porte sur le contenu des champs, mais aussi
// sur le nom et les alias : une fiche est trouvee par son nom meme si
// celui-ci n'apparait dans aucun de ses champs.
//
// Majuscules ignorees ; une apostrophe trouve toutes les apostrophes et une
// espace toutes les espaces (meme regle que Rechercher / Remplacer).

import { buildSearchSource, stripHtmlToText } from './dom';
import type { ItemType, ProjectData } from '../../shared/types';

export interface SearchResult {
  type: ItemType;
  // Nom du chapitre, ou identifiant de la fiche.
  name: string;
  count: number;
  snippets: string[];
}

const MAX_SNIPPETS = 3;
const ELLIPSIS = String.fromCharCode(0x2026);

// Expression qui trouve le terme (majuscules ignorees), ou null si le terme est vide.
function termPattern(term: string): RegExp | null {
  if (!term) return null;
  return new RegExp(buildSearchSource(term), 'giu');
}

export function findSnippets(
  text: string,
  term: string,
  maxSnippets = MAX_SNIPPETS,
  contextChars = 45
): { snippets: string[]; totalCount: number } {
  const snippets: string[] = [];
  let totalCount = 0;
  const pattern = termPattern(term);
  if (!pattern) return { snippets, totalCount };

  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    if (m[0].length === 0) {
      pattern.lastIndex += 1;
      continue;
    }
    totalCount++;

    if (snippets.length < maxSnippets) {
      const start = Math.max(0, m.index - contextChars);
      const end = Math.min(text.length, m.index + m[0].length + contextChars);
      let snippet = text.slice(start, end);
      if (start > 0) snippet = ELLIPSIS + snippet;
      if (end < text.length) snippet += ELLIPSIS;
      snippets.push(snippet);
    }
  }

  return { snippets, totalCount };
}

// Nom et alias de la fiche qui contiennent le terme (sans doublon).
function matchingNames(names: string[], term: string): string[] {
  const pattern = termPattern(term);
  const seen = new Set<string>();
  const hits: string[] = [];
  if (!pattern) return hits;

  names.forEach((raw) => {
    const value = (raw || '').trim();
    if (!value) return;

    const lower = value.toLowerCase();
    if (seen.has(lower)) return;
    seen.add(lower);

    pattern.lastIndex = 0;
    if (pattern.test(value)) hits.push(value);
  });

  return hits;
}

export function runGlobalSearch(projectData: ProjectData, term: string): SearchResult[] {
  const results: SearchResult[] = [];
  if (!term.trim()) return results;

  Object.keys(projectData.chapters).forEach((chapName) => {
    const text = stripHtmlToText(projectData.chapters[chapName]);
    const { snippets, totalCount } = findSnippets(text, term);
    if (totalCount > 0) results.push({ type: 'chapter', name: chapName, count: totalCount, snippets });
  });

  // Les fiches trouvees par leur nom ou un alias passent avant celles
  // trouvees seulement par leur contenu.
  const byName: SearchResult[] = [];
  const byContent: SearchResult[] = [];

  Object.keys(projectData.world).forEach((itemId) => {
    const item = projectData.world[itemId];
    if (!item) return;

    const nameHits = matchingNames([item.name, ...(item.aliases ?? [])], term);

    const combinedText = Object.values(item.content || {}).join('  ');
    const { snippets, totalCount } = findSnippets(combinedText, term);

    const count = nameHits.length + totalCount;
    if (count === 0) return;

    const result: SearchResult = {
      type: 'world',
      name: itemId,
      count,
      snippets: [...nameHits, ...snippets].slice(0, MAX_SNIPPETS)
    };

    if (nameHits.length > 0) byName.push(result);
    else byContent.push(result);
  });

  return [...results, ...byName, ...byContent];
}

// Decoupe un extrait autour des occurrences du terme, pour un rendu React
// (pas d'innerHTML : le terme recherche vient de l'utilisateur).
// Meme regle que la recherche : tout ce qui est compte est surligne.
export function splitSnippet(snippet: string, term: string): { text: string; match: boolean }[] {
  const pattern = termPattern(term);
  if (!pattern) return [{ text: snippet, match: false }];
  const parts: { text: string; match: boolean }[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = pattern.exec(snippet)) !== null) {
    if (m[0].length === 0) {
      pattern.lastIndex += 1;
      continue;
    }
    if (m.index > lastIndex) parts.push({ text: snippet.slice(lastIndex, m.index), match: false });
    parts.push({ text: m[0], match: true });
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < snippet.length) parts.push({ text: snippet.slice(lastIndex), match: false });
  return parts;
}

// Lot R3 : selectionne la premiere occurrence du terme dans root (texte de
// l'editeur), avec la meme regle que la recherche globale. Le passage peut
// traverser plusieurs mises en forme. Renvoie false si rien n'est trouve.
export function selectFirstMatchIn(root: HTMLElement, term: string): boolean {
  const pattern = termPattern(term);
  if (!pattern) return false;
  const nodes: Text[] = [];
  const starts: number[] = [];
  let text = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    nodes.push(node);
    starts.push(text.length);
    text += node.nodeValue ?? '';
  }
  pattern.lastIndex = 0;
  const found = pattern.exec(text);
  if (!found || found[0].length === 0) return false;
  const from = locateInNodes(nodes, starts, found.index, false);
  const to = locateInNodes(nodes, starts, found.index + found[0].length, true);
  if (!from || !to) return false;
  const range = document.createRange();
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  try {
    root.focus({ preventScroll: true });
  } catch {
    // Focus impossible : la selection est tout de meme posee.
  }
  const selection = window.getSelection();
  if (!selection) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  const target = from.node.parentElement;
  if (target) target.scrollIntoView({ block: 'center' });
  return true;
}

// Noeud de texte et position d'un caractere du texte mis bout a bout.
function locateInNodes(
  nodes: readonly Text[],
  starts: readonly number[],
  position: number,
  atEnd: boolean
): { node: Text; offset: number } | null {
  for (let k = 0; k < nodes.length; k += 1) {
    const node = nodes[k];
    if (!node) continue;
    const begin = starts[k] ?? 0;
    const end = begin + (node.nodeValue ?? '').length;
    const inside = atEnd ? position > begin && position <= end : position >= begin && position < end;
    if (inside) return { node, offset: position - begin };
  }
  return null;
}
