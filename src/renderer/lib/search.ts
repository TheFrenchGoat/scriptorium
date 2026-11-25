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
