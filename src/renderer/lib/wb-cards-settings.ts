// src/renderer/lib/wb-cards-settings.ts
// Reglages de la vue en cartes, gardes d une fois sur l autre : taille des
// cartes (commune), puis tri, filtres et dossier ouvert (propres au projet).
export const ALL = "__all__";

export type CardSize = "small" | "medium" | "large";
export type SortMode = "name" | "type" | "date";

export interface CardsSettings {
  filterType: string;
  filterTag: string;
  sortMode: SortMode;
  reversed: boolean;
  grouped: boolean;
  folder: string | null;
}

const SIZE_KEY = "scriptorium.wbCards.size";
const VIEW_KEY = "scriptorium.wbCards.view";
const DEFAULTS: CardsSettings = { filterType: ALL, filterTag: ALL, sortMode: "name", reversed: false, grouped: false, folder: null };

export const isCardSize = (value: unknown): value is CardSize => value === "small" || value === "medium" || value === "large";
export const isSortMode = (value: unknown): value is SortMode => value === "name" || value === "type" || value === "date";

export function readCardSize(): CardSize {
  try {
    const value = window.localStorage.getItem(SIZE_KEY);
    if (isCardSize(value)) return value;
  } catch {
    // Memoire du navigateur indisponible : taille par defaut.
  }
  return "medium";
}

export function storeCardSize(size: CardSize): void {
  try {
    window.localStorage.setItem(SIZE_KEY, size);
  } catch {
    // Sans consequence.
  }
}

function readAll(): Record<string, Partial<CardsSettings>> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, Partial<CardsSettings>>) : {};
  } catch {
    return {};
  }
}

export function readCardsSettings(project: string): CardsSettings {
  const all = readAll();
  const stored = (Object.prototype.hasOwnProperty.call(all, project) && all[project]) || {};
  return {
    filterType: typeof stored.filterType === "string" ? stored.filterType : DEFAULTS.filterType,
    filterTag: typeof stored.filterTag === "string" ? stored.filterTag : DEFAULTS.filterTag,
    sortMode: isSortMode(stored.sortMode) ? stored.sortMode : DEFAULTS.sortMode,
    reversed: stored.reversed === true,
    grouped: stored.grouped === true,
    folder: typeof stored.folder === "string" ? stored.folder : null
  };
}

export function storeCardsSettings(project: string, settings: CardsSettings): void {
  try {
    window.localStorage.setItem(VIEW_KEY, JSON.stringify({ ...readAll(), [project]: settings }));
  } catch {
    // Sans consequence.
  }
}
