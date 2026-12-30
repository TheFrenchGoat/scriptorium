// src/renderer/lib/wb-view.ts
// Lecture des fiches, commune aux cartes, au volet de gauche, a l apercu au
// survol et a la fiche : libelles, valeurs lisibles, recherche et extraits.
import type { WbField, WbItem } from "../../shared/types";
import type { WbState } from "../../shared/wb-states";
import type { WbRegistry } from "./wb-registry";
import { t } from "../i18n";

type World = Readonly<Record<string, WbItem | undefined>>;

const ACCENTS = new RegExp("[" + String.fromCharCode(0x300) + "-" + String.fromCharCode(0x36f) + "]", "g");

/** Texte sans accents ni majuscules, pour la recherche. */
export function foldText(value: string): string {
  return value.normalize("NFD").replace(ACCENTS, "").toLocaleLowerCase();
}

/** Retire les balises eventuelles et les espaces en trop. */
export function plainText(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

export function truncateText(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + "\u2026";
}

/** Libelle d une rubrique : nom choisi par l auteur, sinon traduction. */
export function wbFieldLabel(registry: WbRegistry, slug: string, field: WbField): string {
  if (field.label && field.label !== field.key) return field.label;
  if (!registry.isCustomType(slug)) {
    const key = "wbField_" + field.key;
    const translated = t(key as never);
    if (translated && translated !== key) return translated;
  }
  return registry.fieldLabel(slug, field);
}

/** Rubriques d une fiche ; deduites du contenu si le type n en a aucune. */
export function wbFieldsOf(registry: WbRegistry, item: WbItem): WbField[] {
  const fields = registry.fieldsOf(item);
  if (fields.length > 0) return fields;
  return Object.keys(item.content ?? {}).map((key) => ({ key, label: key, type: "text" as const }));
}

/** Valeur lisible d une rubrique (nom de la fiche liee pour une reference). */
export function wbFieldValue(world: World, item: WbItem, field: WbField): string {
  const raw = item.content?.[field.key];
  if (typeof raw !== "string" || !raw.trim()) return "";
  if (field.type === "reference") return world[raw]?.name ?? "";
  if (field.type === "references") {
    return raw.split(",").map((id) => world[id.trim()]?.name ?? "").filter((name) => name !== "").join(", ");
  }
  if (field.type === "checkbox") return raw === "1" ? t("wbFieldYes") : "";
  return plainText(raw);
}

const STATE_LABELS: Record<string, { fr: string; en: string }> = {
  "@state": { fr: "\u00c9tat / blessure", en: "Condition / injury" },
  "@side": { fr: "Camp", en: "Side" },
  "@place": { fr: "Lieu actuel", en: "Current place" },
  "@death": { fr: "Mort / destruction", en: "Death / destruction" }
};

export const WB_STATE_KEYS = Object.keys(STATE_LABELS);

/** Libelle d un changement au fil de l histoire (sorte connue ou rubrique). */
export function wbStateLabel(registry: WbRegistry, item: WbItem, key: string): string {
  if (STATE_LABELS[key]) return STATE_LABELS[key][registry.currentLang() === "en" ? "en" : "fr"];
  const field = registry.fieldsOf(item).find((entry) => entry.key === key);
  return field ? wbFieldLabel(registry, item.wbType, field) : key;
}

export function wbStateValue(world: World, state: WbState): string {
  return state.field === "@place" ? world[state.value]?.name ?? "?" : state.value;
}

export function wbTagsOf(item: WbItem): string[] {
  return Array.isArray(item.tags) ? item.tags.filter((tag) => tag.trim() !== "") : [];
}

/** Etiquettes de toutes les fiches, sans doublon, dans l ordre alphabetique. */
export function wbAllTags(items: readonly WbItem[]): string[] {
  const tags = new Set<string>();
  items.forEach((item) => wbTagsOf(item).forEach((tag) => tags.add(tag)));
  return Array.from(tags).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true }));
}

/** Types du projet, puis types des fiches dont la definition a disparu. */
export function wbTypeSlugs(registry: WbRegistry, items: readonly WbItem[]): string[] {
  const slugs = registry.categorySlugs().slice();
  items.forEach((item) => {
    if (item.wbType && !slugs.includes(item.wbType)) slugs.push(item.wbType);
  });
  return slugs;
}

/**
 * Recherche, la meme partout : nom, alias, etiquettes, contenu des rubriques
 * et changements au fil de l histoire. Renvoie ce qui correspond, a afficher
 * sous le nom (vide si c est le nom lui-meme), ou null si rien ne correspond.
 */
export function wbSearchHit(registry: WbRegistry, world: World, item: WbItem, needle: string): string | null {
  if (!needle || foldText(item.name).includes(needle)) return "";
  const alias = (item.aliases ?? []).find((entry) => foldText(entry).includes(needle));
  if (alias) return "\u00ab " + alias + " \u00bb";
  const tag = wbTagsOf(item).find((entry) => foldText(entry).includes(needle));
  if (tag) return tag;
  for (const field of wbFieldsOf(registry, item)) {
    const value = wbFieldValue(world, item, field);
    if (value && foldText(value).includes(needle)) return wbFieldLabel(registry, item.wbType, field) + " : " + around(value, needle);
  }
  for (const state of item.states ?? []) {
    const value = wbStateValue(world, state);
    if (value && foldText(value).includes(needle)) return around(value, needle);
  }
  return null;
}

// Morceau du texte autour du mot trouve.
function around(value: string, needle: string): string {
  const at = foldText(value).indexOf(needle);
  const start = at > 24 ? value.lastIndexOf(" ", at - 12) + 1 : 0;
  return (start > 0 ? "\u2026" : "") + truncateText(value.slice(start), 60);
}

// Rubriques les plus parlantes d abord ; prenom et nom en dernier, car la
// carte montre deja le nom de la fiche.
const FIRST_KEYS = ["job", "type", "kind", "description", "physical", "appearance", "goals", "power", "abilities", "temperament", "atmosphere", "species", "location", "habitat", "age"];
const LAST_KEYS = ["notes", "firstname", "lastname"];

function rankOf(key: string): number {
  const first = FIRST_KEYS.indexOf(key);
  if (first >= 0) return first;
  return LAST_KEYS.includes(key) ? 1000 : 100;
}

export interface WbExcerptLine {
  key: string;
  label: string;
  value: string;
}

export interface WbExcerpt {
  lines: WbExcerptLine[];
  filled: number;
  total: number;
}

/** Quelques rubriques remplies, les plus utiles d abord. */
export function wbExcerpt(registry: WbRegistry, world: World, item: WbItem, count: number, length: number): WbExcerpt {
  const fields = wbFieldsOf(registry, item);
  const filled = fields
    .map((field, index) => ({ field, index, value: wbFieldValue(world, item, field) }))
    .filter((entry) => entry.value !== "");
  const lines = filled
    .filter((entry) => foldText(entry.value) !== foldText(item.name))
    .sort((a, b) => rankOf(a.field.key) - rankOf(b.field.key) || a.index - b.index)
    .slice(0, count)
    .map((entry) => ({
      key: entry.field.key,
      label: wbFieldLabel(registry, item.wbType, entry.field),
      value: truncateText(entry.value, length)
    }));
  return { lines, filled: filled.length, total: fields.length };
}
