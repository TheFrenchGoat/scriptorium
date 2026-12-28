// src/renderer/components/editor/WbCardsView.tsx
// Vue en cartes des fiches World Building, affichée dans l'onglet « Cartes »
// de l'atelier (WbWorkspace).
//
// - Recherche (nom, alias, contenu ; sans accents ni majuscules).
// - Filtre par type, tri par nom, type ou date de modification (inversable).
// - Regroupement par type avec titres et compteurs.
// - Taille des cartes (petite, moyenne, grande), mémorisée.
//
// Clic sur une carte : la fiche s'affiche dans la section de gauche,
// les cartes restent ouvertes.
// Ctrl+clic ou clic molette : ouverture dans un onglet et fermeture de l'atelier.
// L'atelier gère lui-même Échap et le bouton ✕.
//
// Les menus déroulants (CardsSelect) sont dessinés par l'application pour
// suivre les couleurs du thème ; ils se pilotent aussi au clavier, et un seul
// peut être ouvert à la fois dans toute l'application.

import { WbIconContent } from '../common/WbItemIcon';
import { Icon } from '../common/Icon';
import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useI18n } from '../../i18n';
import type { BuiltinWbType, WbCategoryDef, WbField, WbItem } from '../../../shared/types';
import type { EditorController } from './useEditorController';
import { openWbPanel } from './WbSidePanel';
import { Modal } from '../common/Modal';
import { Select } from '../common/Select';
import "./wb-cards-folders.css";
import { WbAlerts } from "./WbAlerts";
import { wbFolderPath } from "../../../shared/wb-folders";
import {
  closeWbWorkspace,
  useExclusiveDropdown
} from '../../lib/wb-workspace';
import './wb-cards.css';

/** Valeur du filtre qui affiche tous les types. */
const FILTER_ALL = '__all__';

/** Clé de mémorisation de la taille des cartes. */
const SIZE_STORAGE_KEY = 'scriptorium.wbCards.size';

type CardSize = 'small' | 'medium' | 'large';
type SortMode = 'name' | 'type' | 'date';

/** Nombre de champs affichés et longueur maximale de chaque extrait. */
const EXCERPT_LIMITS: Record<CardSize, { count: number; length: number }> = {
  small: { count: 1, length: 60 },
  medium: { count: 3, length: 120 },
  large: { count: 3, length: 240 },
};

/**
 * Réglages gardés en mémoire pendant la session : la vue est démontée
 * à la fermeture de l'atelier, mais on retrouve sa recherche et ses filtres.
 */
interface CardsMemory {
  query: string;
  filterType: string;
  sortMode: SortMode;
  reversed: boolean;
  grouped: boolean;
}

const cardsMemory: CardsMemory = {
  query: '',
  filterType: FILTER_ALL,
  sortMode: 'name',
  reversed: false,
  grouped: false,
};

function readStoredSize(): CardSize {
  try {
    const value = window.localStorage.getItem(SIZE_STORAGE_KEY);
    if (value === 'small' || value === 'medium' || value === 'large') {
      return value;
    }
  } catch {
    // localStorage indisponible : taille par défaut.
  }
  return 'medium';
}

function storeSize(size: CardSize): void {
  try {
    window.localStorage.setItem(SIZE_STORAGE_KEY, size);
  } catch {
    // Sans conséquence.
  }
}

/**
 * Prépare un texte pour la recherche : sans accents et en minuscules.
 */
function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

/**
 * Remplace {nom} par sa valeur dans un texte traduit.
 */
function fill(text: string, vars: Record<string, string | number>): string {
  let result = text;
  for (const key of Object.keys(vars)) {
    result = result.split('{' + key + '}').join(String(vars[key]));
  }
  return result;
}

/**
 * Retire les balises éventuelles et les espaces en trop.
 */
function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max - 1).trimEnd() + '…';
}

// ---------------------------------------------------------------------------
// Menu déroulant aux couleurs du thème
// ---------------------------------------------------------------------------

interface CardsSelectOption {
  value: string;
  label: string;
  icon?: string;
}

interface CardsSelectProps {
  value: string;
  options: CardsSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
}

/**
 * Menu déroulant dessiné par l'application.
 * Clic ou Entrée : ouvre la liste. Flèches : déplacent la surbrillance.
 * Entrée : valide. Échap : ferme la liste (sans fermer l'atelier).
 * Quand il s'ouvre, tous les autres menus déroulants se ferment.
 */
function CardsSelect({ value, options, onChange, ariaLabel }: CardsSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  // Un seul menu ouvert à la fois.
  useExclusiveDropdown(open, () => setOpen(false));

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : options[0];

  // Fermeture au clic en dehors du menu.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: globalThis.MouseEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  // L'option en surbrillance reste visible dans la liste.
  useEffect(() => {
    if (!open || highlight < 0) return;
    const element = listRef.current?.children[highlight] as HTMLElement | undefined;
    element?.scrollIntoView({ block: 'nearest' });
  }, [open, highlight]);

  function openList(): void {
    setHighlight(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function choose(index: number): void {
    const option = options[index];
    if (option) {
      onChange(option.value);
    }
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === 'Escape') {
      if (open) {
        // preventDefault : l'atelier ne se ferme pas en même temps.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlight((previous) => {
        const count = options.length;
        if (count === 0) return -1;
        return (previous + step + count) % count;
      });
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open && highlight >= 0) {
        choose(highlight);
      } else {
        openList();
      }
      return;
    }

    if (event.key === 'Tab' && open) {
      setOpen(false);
    }
  }

  return (
    <div
      ref={rootRef}
      className={'wb-cards-dd' + (open ? ' open' : '')}
    >
      <button
        type="button"
        className="wb-cards-dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openList();
          }
        }}
        onKeyDown={handleKeyDown}
      >
        {selected?.icon && (
          <span className="wb-cards-dd-icon">{selected.icon}</span>
        )}
        <span className="wb-cards-dd-label">{selected?.label ?? ''}</span>
        <span className="wb-cards-dd-chevron" aria-hidden="true"><Icon name="chevronDown" size={12} /></span>
      </button>

      {open && (
        <ul
          ref={listRef}
          className="wb-cards-dd-list"
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const optionClass =
              'wb-cards-dd-option' +
              (isSelected ? ' selected' : '') +
              (index === highlight ? ' highlighted' : '');
            return (
              <li
                key={option.value}
                className={optionClass}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlight(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
              >
                <span className="wb-cards-dd-check" aria-hidden="true">
                  {isSelected ? <Icon name="check" size={12} /> : null}
                </span>
                {option.icon && (
                  <span className="wb-cards-dd-icon">{option.icon}</span>
                )}
                <span className="wb-cards-dd-label">{option.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Presse-papiers des fiches, garde quand l atelier est referme.
let explorerClipboard: { cut: boolean; ids: string[] } | null = null;

// Vue en cartes
// ---------------------------------------------------------------------------

interface WbCardsViewProps {
  controller: EditorController;
}

export function WbCardsView({ controller }: WbCardsViewProps) {
  const { t } = useI18n();

  /** Traduction d'une clé construite (ex. wbField_<key>). */
  const tr = (key: string): string => (t as unknown as (k: string) => string)(key);

  const [query, setQuery] = useState(() => cardsMemory.query);
  const [filterType, setFilterType] = useState<string>(() => cardsMemory.filterType);
  const [filterTag, setFilterTag] = useState<string>(FILTER_ALL);
  const [sortMode, setSortMode] = useState<SortMode>(() => cardsMemory.sortMode);
  const [reversed, setReversed] = useState(() => cardsMemory.reversed);
  const [grouped, setGrouped] = useState(() => cardsMemory.grouped);
  const [size, setSize] = useState<CardSize>(readStoredSize);
  // Explorateur de dossiers (1.8).
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<string[]>([]);
  const anchorRef = useRef<string | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [openFolder, setOpenFolder] = useState<string | null>(null);
  const [creating, setCreating] = useState<{ name: string; type: string; error: boolean } | null>(null);
  const [past, setPast] = useState<(string | null)[]>([]);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string | null } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [folderError, setFolderError] = useState(false);

  const searchRef = useRef<HTMLInputElement | null>(null);

  // Mémorise les réglages pour la prochaine ouverture de l'atelier.
  useEffect(() => {
    cardsMemory.query = query;
    cardsMemory.filterType = filterType;
    cardsMemory.sortMode = sortMode;
    cardsMemory.reversed = reversed;
    cardsMemory.grouped = grouped;
  }, [query, filterType, sortMode, reversed, grouped]);

  // -------------------------------------------------------------------------
  // Données
  // -------------------------------------------------------------------------

  const data = controller.data();
  const world: Record<string, WbItem> = data.world ?? {};
  const categories: Record<string, WbCategoryDef> = data.wbCategories ?? {};

  const builtinLabels: Record<BuiltinWbType, string> = {
    character: t('wbLabel_character'),
    place: t('wbLabel_place'),
    object: t('wbLabel_object'),
    animal: t('wbLabel_animal'),
    other: t('wbLabel_other'),
  };

  function isBuiltinSlug(slug: string): slug is BuiltinWbType {
    return Object.prototype.hasOwnProperty.call(builtinLabels, slug);
  }

  function categoryLabel(slug: string): string {
    const def = categories[slug];
    if (def && def.label && def.label.trim()) {
      return def.label;
    }
    const builtin = def?.builtin ?? (isBuiltinSlug(slug) ? slug : undefined);
    if (builtin) {
      return builtinLabels[builtin];
    }
    return slug;
  }

  function categoryIcon(slug: string): string {
    return categories[slug]?.icon || '📄';
  }

  function itemIcon(item: WbItem): string {
    return item.icon || categories[item.wbType]?.icon || '📄';
  }

  function itemColor(item: WbItem): string {
    return item.color || categories[item.wbType]?.color || 'var(--accent)';
  }

  function fieldLabel(slug: string, field: WbField): string {
    const def = categories[slug];
    if (def?.builtin && (!field.label || field.label === field.key)) {
      const key = 'wbField_' + field.key;
      const translated = tr(key);
      if (translated && translated !== key) return translated;
    }
    return def?.builtin ? controller.registry.fieldLabel(slug, field) : field.label || field.key;
  }

  /** Champs de la catégorie, ou champs déduits du contenu si elle manque. */
  function fieldsOf(item: WbItem): WbField[] {
    const def = categories[item.wbType];
    if (def && Array.isArray(def.fields) && def.fields.length > 0) {
      return controller.registry.fieldsFor(item.wbType);
    }
    return Object.keys(item.content ?? {}).map((key) => ({
      key,
      label: key,
      type: 'text' as const,
    }));
  }

  /** Valeur lisible d'un champ (nom de la fiche liée pour une référence). */
  function fieldValue(item: WbItem, field: WbField): string {
    const raw = item.content?.[field.key];
    if (typeof raw !== 'string' || !raw.trim()) return '';
    if (field.type === 'reference') {
      return world[raw]?.name ?? '';
    }
    if (field.type === "references") {
      return raw.split(",").map((id) => world[id.trim()]?.name ?? "").filter((name) => name !== "").join(", ");
    }
    if (field.type === "checkbox") {
      return raw === "1" ? t("wbFieldYes") : "";
    }
    return plainText(raw);
  }

  // -------------------------------------------------------------------------
  // Filtrage et tri
  // -------------------------------------------------------------------------

  const orderedIds: string[] = Object.keys(world).filter((id) => Boolean(world[id]));
  const allCount = orderedIds.length;

  const typeSlugs: string[] = Object.keys(categories);
  for (const id of orderedIds) {
    const item = world[id];
    if (item && item.wbType && !typeSlugs.includes(item.wbType)) {
      typeSlugs.push(item.wbType);
    }
  }

  const activeFilter =
    filterType === FILTER_ALL || typeSlugs.includes(filterType)
      ? filterType
      : FILTER_ALL;

  const needle = normalizeForSearch(query.trim());

  // Etiquettes d une fiche (lot W2).
  function tagsOf(item: WbItem): string[] {
    return Array.isArray(item.tags) ? item.tags.filter((tag) => tag.trim() !== '') : [];
  }

  // Etiquettes de toutes les fiches, sans doublon, dans l ordre alphabetique.
  const allTags: string[] = [];
  for (const id of orderedIds) {
    const item = world[id];
    if (!item) continue;
    for (const tag of tagsOf(item)) {
      if (!allTags.includes(tag)) allTags.push(tag);
    }
  }
  allTags.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }));

  const activeTag = filterTag !== FILTER_ALL && allTags.includes(filterTag) ? filterTag : FILTER_ALL;

  function matchesSearch(item: WbItem): boolean {
    if (!needle) return true;
    if (normalizeForSearch(item.name).includes(needle)) return true;
    const aliases = item.aliases ?? [];
    if (aliases.some((alias) => normalizeForSearch(alias).includes(needle))) return true;
    if (tagsOf(item).some((tag) => normalizeForSearch(tag).includes(needle))) return true;
    for (const field of fieldsOf(item)) {
      const value = fieldValue(item, field);
      if (value && normalizeForSearch(value).includes(needle)) return true;
    }
    return false;
  }

  const visibleItems: WbItem[] = orderedIds
    .map((id) => world[id])
    .filter((item): item is WbItem => Boolean(item))
    .filter((item) => activeFilter === FILTER_ALL || item.wbType === activeFilter)
    .filter((item) => activeTag === FILTER_ALL || tagsOf(item).includes(activeTag))
    .filter(matchesSearch);

  function compareNames(a: WbItem, b: WbItem): number {
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
  }

  function compareItems(a: WbItem, b: WbItem): number {
    let result = 0;
    if (sortMode === 'type') {
      result = typeSlugs.indexOf(a.wbType) - typeSlugs.indexOf(b.wbType);
      if (result === 0) result = compareNames(a, b);
    } else if (sortMode === 'date') {
      const dateA = a.updatedAt || a.createdAt || '';
      const dateB = b.updatedAt || b.createdAt || '';
      result = dateB.localeCompare(dateA);
      if (result === 0) result = compareNames(a, b);
    } else {
      result = compareNames(a, b);
    }
    return reversed ? -result : result;
  }

  const sortedItems = visibleItems.slice().sort(compareItems);

  const filtersActive = Boolean(needle) || activeFilter !== FILTER_ALL || activeTag !== FILTER_ALL;

  function resetFilters(): void {
    setQuery('');
    setFilterType(FILTER_ALL);
    setFilterTag(FILTER_ALL);
    searchRef.current?.focus();
  }

  // -------------------------------------------------------------------------
  // Options des menus déroulants
  // -------------------------------------------------------------------------

  const filterOptions: CardsSelectOption[] = [{ value: FILTER_ALL, label: t('wbCardsFilterAll') }];
  for (const slug of typeSlugs) {
    filterOptions.push({
      value: slug,
      label: categoryLabel(slug),
      icon: categoryIcon(slug),
    });
  }

  const tagOptions: CardsSelectOption[] = [{ value: FILTER_ALL, label: t('wbCardsTagAll') }];
  for (const tag of allTags) {
    tagOptions.push({ value: tag, label: tag });
  }

  const sortOptions: CardsSelectOption[] = [{ value: 'name', label: t('wbCardsSortName') }, { value: 'type', label: t('wbCardsSortType') }, { value: 'date', label: t('wbCardsSortDate') }];

  const sizeOptions: CardsSelectOption[] = [{ value: 'small', label: t('wbCardsSizeSmall') }, { value: 'medium', label: t('wbCardsSizeMedium') }, { value: 'large', label: t('wbCardsSizeLarge') }];

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  /** Ouvre la fiche dans un onglet et ferme l'atelier pour la montrer. */
  function openInTab(id: string): void {
    controller.openItem(id, 'world');
    closeWbWorkspace();
  }

  function handleCardClick(event: MouseEvent<HTMLButtonElement>, id: string): void {
    select(event, id);
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) openWbPanel(id);
  }

  function handleCardAuxClick(event: MouseEvent<HTMLButtonElement>, id: string): void {
    if (event.button !== 1) return;
    event.preventDefault();
    openInTab(id);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Escape' && query) {
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
    }
  }

  function handleSizeChange(value: string): void {
    if (value === 'small' || value === 'medium' || value === 'large') {
      setSize(value);
      storeSize(value);
    }
  }

  function handleSortChange(value: string): void {
    if (value === 'name' || value === 'type' || value === 'date') {
      setSortMode(value);
    }
  }

  // -------------------------------------------------------------------------
  // Affichage
  // -------------------------------------------------------------------------

  const folders = data.wbFolders ?? [];
  const known = new Set(folders.map((folder) => folder.id));
  const here = openFolder && known.has(openFolder) ? openFolder : null;
  const searching = needle !== "" || activeTag !== FILTER_ALL;
  const folderOf = (item: WbItem): string | null => (item.folderId && known.has(item.folderId) ? item.folderId : null);
  const parentOf = (folder: { parentId: string | null }): string | null => (folder.parentId && known.has(folder.parentId) ? folder.parentId : null);
  const subFolders = searching ? [] : folders
    .filter((folder) => parentOf(folder) === here)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  const sheets = sortedItems.filter((item) => searching
    ? here === null || wbFolderPath(folders, folderOf(item)).some((folder) => folder.id === here)
    : folderOf(item) === here);
  const orderedSheets = grouped ? typeSlugs.flatMap((slug) => sheets.filter((item) => item.wbType === slug)) : sheets;
  const shown = subFolders.map((folder) => folder.id).concat(orderedSheets.map((item) => item.id));
  const selection = sel.filter((id) => shown.includes(id));

  function goTo(id: string | null): void {
    if (id === here) return;
    setPast(past.concat([here]));
    setOpenFolder(id);
    setSel([]);
    setRenaming(null);
    setConfirmIds(null);
  }

  function goBack(): void {
    if (past.length === 0) return;
    setOpenFolder(past[past.length - 1] ?? null);
    setPast(past.slice(0, -1));
    setSel([]);
    setRenaming(null);
    setConfirmIds(null);
  }

  function freeName(base: string, parent: string | null): string {
    const taken = new Set((controller.data().wbFolders ?? []).filter((folder) => (folder.parentId ?? null) === parent).map((folder) => folder.name.toLocaleLowerCase()));
    let name = base;
    for (let index = 2; taken.has(name.toLocaleLowerCase()); index += 1) name = base + " (" + String(index) + ")";
    return name;
  }

  function newFolder(): void {
    const name = freeName(say("Nouveau dossier", "New folder"), here);
    const id = controller.addWbFolder(name, here);
    if (!id) return;
    setQuery("");
    setFilterTag(FILTER_ALL);
    setSel([id]);
    setFolderError(false);
    setRenaming({ id, name });
  }

  // Nouvelle fiche, rangee dans le dossier ouvert ; l atelier reste affiche.
  function newSheet(): void {
    const type = typeSlugs.includes(filterType) ? filterType : typeSlugs.includes("character") ? "character" : typeSlugs[0];
    setCreating({ name: "", type, error: false });
  }

  function confirmSheet(): void {
    if (!creating) return;
    const id = controller.createWbItem(creating.name, creating.type, false);
    if (!id) {
      setCreating({ ...creating, error: true });
      return;
    }
    if (here) controller.setWbItemFolder(id, here);
    setCreating(null);
    setQuery("");
    setFilterTag(FILTER_ALL);
    if (filterType !== FILTER_ALL && filterType !== creating.type) setFilterType(FILTER_ALL);
    setSel([id]);
    openWbPanel(id);
  }

  function commitRename(): void {
    if (!renaming) return;
    const current = folders.find((folder) => folder.id === renaming.id);
    if (current && current.name !== renaming.name.trim() && !controller.renameWbFolder(renaming.id, renaming.name)) {
      setFolderError(true);
      return;
    }
    setRenaming(null);
  }

  function move(ids: string[], target: string | null): void {
    controller.moveWbEntries(ids.filter((id) => !known.has(id)), ids.filter((id) => known.has(id)), target);
    setSel([]);
  }

  function copyToClipboard(ids: string[], cut: boolean): void {
    if (ids.length === 0) return;
    explorerClipboard = { cut, ids };
    setNotice((cut ? say("Coup\u00e9", "Cut") : say("Copi\u00e9", "Copied")) + " : " + String(ids.length) + " (Ctrl+V)");
  }

  function copySheet(id: string, target: string | null): string | null {
    const newId = controller.duplicateWbItem(id);
    if (newId) controller.setWbItemFolder(newId, target);
    return newId ?? null;
  }

  function copyFolder(id: string, target: string | null): string | null {
    const all = controller.data().wbFolders ?? [];
    const source = all.find((folder) => folder.id === id);
    if (!source || wbFolderPath(all, target).some((folder) => folder.id === id)) return null;
    const inside = Object.values(controller.data().world ?? {}).filter((item) => item.folderId === id).map((item) => item.id);
    const children = all.filter((folder) => folder.parentId === id).map((folder) => folder.id);
    const created = controller.addWbFolder(freeName(source.name, target), target);
    if (!created) return null;
    inside.forEach((itemId) => copySheet(itemId, created));
    children.forEach((childId) => copyFolder(childId, created));
    return created;
  }

  function paste(target: string | null): void {
    const clip = explorerClipboard;
    if (!clip) return;
    const all = controller.data().world ?? {};
    const isFolder = (id: string): boolean => (controller.data().wbFolders ?? []).some((folder) => folder.id === id);
    const ids = clip.ids.filter((id) => Boolean(all[id]) || isFolder(id));
    if (clip.cut) {
      move(ids, target);
      explorerClipboard = null;
    } else {
      const made = ids.map((id) => (isFolder(id) ? copyFolder(id, target) : copySheet(id, target)));
      setSel(made.filter((id): id is string => Boolean(id)));
    }
    setNotice("");
  }

  async function deleteSheets(ids: string[]): Promise<void> {
    for (const id of ids) await controller.deleteItem(id, "world");
  }

  function askDelete(ids: string[]): void {
    if (ids.some((id) => known.has(id))) setConfirmIds(ids);
    else void deleteSheets(ids);
  }

  function confirmDelete(): void {
    const ids = confirmIds ?? [];
    ids.filter((id) => known.has(id)).forEach((id) => controller.deleteWbFolder(id));
    setConfirmIds(null);
    setSel([]);
    void deleteSheets(ids.filter((id) => !known.has(id)));
  }

  function select(event: MouseEvent, id: string): void {
    const from = anchorRef.current ? shown.indexOf(anchorRef.current) : -1;
    if (event.shiftKey && from >= 0) {
      const to = shown.indexOf(id);
      setSel(shown.slice(Math.min(from, to), Math.max(from, to) + 1));
      return;
    }
    anchorRef.current = id;
    if (event.ctrlKey || event.metaKey) setSel(selection.includes(id) ? selection.filter((other) => other !== id) : selection.concat(id));
    else setSel([id]);
  }

  function openMenu(event: MouseEvent, id: string | null): void {
    event.preventDefault();
    event.stopPropagation();
    if (id && !selection.includes(id)) setSel([id]);
    if (!id) setSel([]);
    setMenu({ x: Math.min(event.clientX, window.innerWidth - 240), y: Math.min(event.clientY, window.innerHeight - 320), id });
  }

  function startDrag(event: DragEvent, id: string): void {
    dragRef.current = selection.includes(id) ? selection : [id];
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  }

  function dropProps(key: string, target: string | null) {
    return {
      onDragOver: (event: DragEvent) => {
        if (dragRef.current.length === 0 || (target && dragRef.current.includes(target))) return;
        event.preventDefault();
        setHover(key);
      },
      onDragLeave: () => setHover(null),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        event.stopPropagation();
        move(dragRef.current, target);
        dragRef.current = [];
        setHover(null);
      }
    };
  }

  useEffect(() => {
    if (!menu) return;
    const close = (event: globalThis.MouseEvent): void => {
      if (!(event.target as HTMLElement).closest(".wb-explorer-menu")) setMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      // Onglet cache, champ de saisie, fenetre ouverte ou autre zone : touches habituelles.
      if (!rootRef.current || rootRef.current.offsetParent === null) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (target && target !== document.body && !target.closest(".wb-ws")) return;
      if (document.querySelector(".modal,.modal-overlay,.modal-backdrop")) return;
      const key = event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;
      const done = (): void => event.preventDefault();
      if (command && !event.altKey && !event.shiftKey) {
        if (key === "a") { done(); setSel(shown); }
        else if ((key === "c" || key === "x") && selection.length > 0 && !window.getSelection()?.toString()) { done(); copyToClipboard(selection, key === "x"); }
        else if (key === "v" && explorerClipboard) { done(); paste(here); }
        return;
      }
      if (key === "escape") {
        if (menu) { done(); setMenu(null); }
        else if (confirmIds) { done(); setConfirmIds(null); }
        else if (selection.length > 0) { done(); setSel([]); }
      } else if ((event.altKey && key === "arrowleft") || key === "backspace") {
        if (past.length > 0) { done(); goBack(); }
      } else if (key === "delete" && selection.length > 0) {
        done();
        askDelete(selection);
      } else if (key === "f2" && selection.length === 1) {
        const folder = folders.find((entry) => entry.id === selection[0]);
        if (folder) { done(); setFolderError(false); setRenaming({ id: folder.id, name: folder.name }); }
      } else if (key === "enter" && selection.length === 1 && (target === document.body || target?.closest("[data-entry]"))) {
        done();
        const id = selection[0] as string;
        if (known.has(id)) goTo(id);
        else openInTab(id);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  function renderCard(item: WbItem) {
    const color = itemColor(item);
    const fields = fieldsOf(item);
    const limits = EXCERPT_LIMITS[size];

    let filled = 0;
    const excerpt: { key: string; label: string; value: string }[] = [];
    for (const field of fields) {
      const value = fieldValue(item, field);
      if (!value) continue;
      filled += 1;
      if (excerpt.length < limits.count) {
        excerpt.push({
          key: field.key,
          label: fieldLabel(item.wbType, field),
          value: truncate(value, limits.length),
        });
      }
    }

    const aliases = (item.aliases ?? []).filter((alias) => alias.trim());
    const isSelected = selection.includes(item.id);
    const cardClass = "wb-card" + (isSelected ? " selected" : "");
    const cardStyle = { "--wb-card-color": color } as CSSProperties;
    const isCut = explorerClipboard?.cut && explorerClipboard.ids.includes(item.id);

    return (
      <li
        key={item.id}
        className={"wb-cards-cell" + (isCut ? " is-cut" : "")}
        data-card={item.id}
        data-entry={item.id}
        draggable
        onDragStart={(event) => startDrag(event, item.id)}
        onDragEnd={() => { dragRef.current = []; setHover(null); }}
        onContextMenu={(event) => openMenu(event, item.id)}
        onDoubleClick={() => openInTab(item.id)}
      >
        <button
          type="button"
          aria-pressed={isSelected}
          className={cardClass}
          style={cardStyle}
          title={t('wbCardsCardTitle')}
          onClick={(event) => handleCardClick(event, item.id)}
          onAuxClick={(event) => handleCardAuxClick(event, item.id)}
          onMouseDown={(event) => {
            if (event.button === 1) event.preventDefault();
          }}
        >
          <span className="wb-card-band" />
          {item.image && size !== 'small' && (
            <span className="wb-card-portrait">
              <img src={item.image} alt="" draggable={false} />
            </span>
          )}
          <span className="wb-card-head">
            <span className="wb-card-icon"><WbIconContent icon={itemIcon(item)} image={item.iconImage} /></span>
            <span className="wb-card-titles">
              <span className="wb-card-name">{item.name}</span>
              <span className="wb-card-type">{categoryLabel(item.wbType)}</span>
            </span>
          </span>
          {aliases.length > 0 && (
            <span className="wb-card-aliases">
              {aliases.map((alias) => '« ' + alias + ' »').join(', ')}
            </span>
          )}
          {tagsOf(item).length > 0 && (
            <span className="wb-tags wb-card-tags">
              {tagsOf(item).map((tag) => (
                <span key={tag} className="wb-tag-chip">{tag}</span>
              ))}
            </span>
          )}
          {excerpt.length > 0 ? (
            <span className="wb-card-excerpt">
              {excerpt.map((entry) => (
                <span key={entry.key} className="wb-card-field">
                  <span className="wb-card-field-label">{entry.label}</span>
                  <span className="wb-card-field-value">{entry.value}</span>
                </span>
              ))}
            </span>
          ) : (
            <span className="wb-card-excerpt wb-card-excerpt-empty">
              {t('wbCardsNoContent')}
            </span>
          )}
          {fields.length > 0 && (
            <span className="wb-card-footer">
              <span
                className={'wb-card-filled' + (filled === fields.length ? ' complete' : '')}
                title={t('wbCardsFilledTitle')}
              >
                {fill(t('wbCardsFilled'), { filled, total: fields.length })}
              </span>
            </span>
          )}
        </button>
      </li>
    );
  }

  function renderGrid(items: WbItem[]) {
    return (
      <ul className={"wb-cards-grid size-" + size}>
        {items.map((item) => renderCard(item))}
      </ul>
    );
  }

  function renderCards(list: WbItem[]) {
    if (!grouped) return renderGrid(list);
    return (
      <>
        {typeSlugs.map((slug) => {
          const items = list.filter((item) => item.wbType === slug);
          if (items.length === 0) return null;
          return (
            <section key={slug} className="wb-cards-group">
              <h3 className="wb-cards-group-title">
                <span className="wb-cards-group-icon">{categoryIcon(slug)}</span>
                <span className="wb-cards-group-label">{categoryLabel(slug)}</span>
                <span className="wb-cards-group-count">{fill(t("wbCardsGroupCount"), { count: items.length })}</span>
              </h3>
              {renderGrid(items)}
            </section>
          );
        })}
      </>
    );
  }

  function renderTiles() {
    if (subFolders.length === 0) return null;
    return (
      <div className="wb-cards-tiles">
        {subFolders.map((folder) => {
          const count = folders.filter((entry) => entry.parentId === folder.id).length
            + orderedIds.filter((id) => world[id]?.folderId === folder.id).length;
          const isCut = explorerClipboard?.cut && explorerClipboard.ids.includes(folder.id);
          return (
            <div
              key={folder.id}
              role="button"
              tabIndex={0}
              data-folder={folder.id}
              data-entry={folder.id}
              aria-pressed={selection.includes(folder.id)}
              className={"wb-cards-tile" + (selection.includes(folder.id) ? " is-selected" : "") + (hover === folder.id ? " is-over" : "") + (isCut ? " is-cut" : "")}
              draggable={renaming?.id !== folder.id}
              onDragStart={(event) => startDrag(event, folder.id)}
              onDragEnd={() => { dragRef.current = []; setHover(null); }}
              {...dropProps(folder.id, folder.id)}
              onClick={(event) => { event.currentTarget.focus(); select(event, folder.id); }}
              onDoubleClick={() => goTo(folder.id)}
              onContextMenu={(event) => openMenu(event, folder.id)}
            >
              <Icon name="wbFolder" size={40} />
              {renaming?.id === folder.id ? (
                <input type="text" autoFocus maxLength={80} className="wb-cards-folder-input wb-explorer-rename" aria-label={t("wbFolderName")} value={renaming.name}
                  onFocus={(event) => event.target.select()}
                  onClick={(event) => event.stopPropagation()}
                  onDoubleClick={(event) => event.stopPropagation()}
                  onBlur={() => commitRename()}
                  onChange={(event) => { setRenaming({ id: folder.id, name: event.target.value }); setFolderError(false); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); commitRename(); }
                    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setRenaming(null); }
                  }} />
              ) : (
                <span className="wb-cards-tile-name">{folder.name}</span>
              )}
              {renaming?.id === folder.id && folderError && <span>{t("wbFolderExists")}</span>}
              <span className="wb-cards-folder-count">{String(count) + say(" \u00e9l\u00e9ment", " item") + (count > 1 ? "s" : "")}</span>
            </div>
          );
        })}
      </div>
    );
  }

  function renderMenu() {
    if (!menu) return null;
    const id = menu.id;
    const isFolder = id !== null && known.has(id);
    const ids = id === null ? [] : selection.includes(id) ? selection : [id];
    const entry = (label: string, action: () => void, disabled?: boolean) => (
      <button type="button" role="menuitem" disabled={disabled} onClick={() => { setMenu(null); action(); }}>{label}</button>
    );
    return (
      <div className="wb-explorer-menu" role="menu" style={{ left: menu.x, top: menu.y }}>
        {id !== null && ids.length === 1 && entry(say("Ouvrir", "Open"), () => { if (isFolder) goTo(id); else openInTab(id); })}
        {id !== null && entry(say("Couper (Ctrl+X)", "Cut (Ctrl+X)"), () => copyToClipboard(ids, true))}
        {id !== null && entry(say("Copier (Ctrl+C)", "Copy (Ctrl+C)"), () => copyToClipboard(ids, false))}
        {entry(say("Coller (Ctrl+V)", "Paste (Ctrl+V)"), () => paste(isFolder ? id : here), !explorerClipboard)}
        {isFolder && ids.length === 1 && entry(say("Renommer (F2)", "Rename (F2)"), () => {
          const folder = folders.find((other) => other.id === id);
          if (folder) { setFolderError(false); setRenaming({ id: folder.id, name: folder.name }); }
        })}
        {id !== null && here !== null && entry(say("Sortir du dossier", "Move out of the folder"), () => {
          const current = folders.find((folder) => folder.id === here);
          move(ids, current ? parentOf(current) : null);
        })}
        {id !== null && entry(say("Supprimer (Suppr)", "Delete (Del)"), () => askDelete(ids))}
        {id === null && entry(say("Nouvelle fiche", "New sheet"), newSheet)}
        {id === null && entry(t("wbFolderNew"), newFolder)}
        {id === null && entry(say("Tout s\u00e9lectionner (Ctrl+A)", "Select all (Ctrl+A)"), () => setSel(shown))}
      </div>
    );
  }

  function renderBody() {
    if (allCount === 0 && folders.length === 0) {
      return <div className="wb-cards-message">{t("wbCardsEmpty")}</div>;
    }
    if (shown.length === 0) {
      return (
        <div className="wb-cards-message">
          <p>{filtersActive ? t("wbCardsNoResults") : say("Ce dossier est vide. Glissez des fiches dessus, ou collez avec Ctrl+V.", "This folder is empty. Drag sheets onto it, or paste with Ctrl+V.")}</p>
          {filtersActive && <button type="button" className="wb-cards-btn" onClick={resetFilters}>{t("wbCardsResetFilters")}</button>}
        </div>
      );
    }
    return (
      <>
        {renderTiles()}
        {renderCards(sheets)}
      </>
    );
  }

  const countText =
    sortedItems.length === allCount
      ? fill(t('wbCardsCount'), { count: allCount })
      : fill(t('wbCardsCountFiltered'), { shown: sortedItems.length, total: allCount });

  return (
    <div className="wb-cards-overlay" ref={rootRef}>
      <div className="wb-cards-header">
        <h2 className="wb-cards-title">{t('wbCardsTitle')}</h2>
        <span className="wb-cards-count">{countText}</span>
        <button type="button" className="wb-cards-btn wb-cards-sheet-new" onClick={newSheet}>
          <Icon name="plus" size={14} /> {say("Nouvelle fiche", "New sheet")}
        </button>
 <button type="button" className="wb-cards-btn wb-cards-folder-new" onClick={newFolder}>
          <Icon name="wbFolder" size={14} /> {t("wbFolderNew")}
        </button>
        {notice && <span className="wb-cards-notice" role="status">{notice}</span>}
      </div>

      <Modal
 open={creating !== null}
        title={say("Nouvelle fiche", "New sheet")}
        width={420}
        onCancel={() => setCreating(null)}
 onPrimary={confirmSheet}
 footer={
          <>
     <button type="button" onClick={() => setCreating(null)}>{t("cancel")}</button>
            <button type="button" onClick={confirmSheet}>{t("create")}</button>
          </>
        }
      >
        {creating && (
   <>
     <div className="wb-form-group">
       <label className="wb-label">{say("Nom", "Name")}</label>
       <input type="text" className="wb-cards-new-name" autoFocus value={creating.name} onChange={(event) => setCreating({ ...creating, name: event.target.value, error: false })} />
       {creating.error && <div className="wb-sheet-rel-error">{say("Donnez un nom qui n\u2019est pas d\u00e9j\u00e0 pris.", "Enter a name that is not already used.")}</div>}
     </div>
     <div className="wb-form-group">
<label className="wb-label">{say("Type", "Type")}</label>
       <Select
         block
  ariaLabel="Type"
  value={creating.type}
         options={typeSlugs.map((slug) => ({ value: slug, label: controller.registry.labelFor(slug), icon: categories[slug]?.icon || undefined }))}
  onChange={(type) => setCreating({ ...creating, type })}
       />
     </div>
   </>
 )}
      </Modal>

      <div className="wb-cards-toolbar">
        <input
          ref={searchRef}
          type="search"
          className="wb-cards-search"
          placeholder={t('wbCardsSearchPlaceholder')}
          aria-label={t('wbCardsSearchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleSearchKeyDown}
        />

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsFilterLabel')}</span>
          <CardsSelect
            value={activeFilter}
            options={filterOptions}
            onChange={setFilterType}
            ariaLabel={t('wbCardsFilterLabel')}
          />
        </div>

        {allTags.length > 0 && (
          <div className="wb-cards-control">
            <span className="wb-cards-control-label">{t('wbCardsTagLabel')}</span>
            <CardsSelect
              value={activeTag}
              options={tagOptions}
              onChange={setFilterTag}
              ariaLabel={t('wbCardsTagLabel')}
            />
          </div>
        )}

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsSortLabel')}</span>
          <CardsSelect
            value={sortMode}
            options={sortOptions}
            onChange={handleSortChange}
            ariaLabel={t('wbCardsSortLabel')}
          />
          <button
            type="button"
            className={'wb-cards-btn wb-cards-reverse' + (reversed ? ' active' : '')}
            title={t('wbCardsSortReverseTitle')}
            aria-label={t('wbCardsSortReverseTitle')}
            aria-pressed={reversed}
            onClick={() => setReversed((previous) => !previous)}
          >
            <Icon name="swapVertical" size={14} />
          </button>
        </div>

        <label className="wb-cards-control wb-cards-check">
          <input
            type="checkbox"
            checked={grouped}
            onChange={(event) => setGrouped(event.target.checked)}
          />
          <span>{t('wbCardsGroupByType')}</span>
        </label>

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsSizeLabel')}</span>
          <CardsSelect
            value={size}
            options={sizeOptions}
            onChange={handleSizeChange}
            ariaLabel={t('wbCardsSizeLabel')}
          />
        </div>
      </div>

      <nav className="wb-explorer-path">
        <button type="button" className="wb-cards-btn wb-cards-back" disabled={past.length === 0} title={say("Retour", "Back")} aria-label={say("Retour", "Back")} onClick={goBack}>
          <Icon name="arrowLeft" size={14} />
        </button>
        <button type="button" className={"wb-explorer-crumb" + (hover === "root" ? " is-over" : "")} {...dropProps("root", null)} onClick={() => goTo(null)}>
          {say("Fiches", "Sheets")}
        </button>
        {wbFolderPath(folders, here).map((folder) => (
          <span key={folder.id} className="wb-explorer-step">
            <Icon name="chevronRight" size={12} />
            <button type="button" className={"wb-explorer-crumb" + (hover === "crumb" + folder.id ? " is-over" : "")} {...dropProps("crumb" + folder.id, folder.id)} onClick={() => goTo(folder.id)}>
              {folder.name}
            </button>
          </span>
        ))}
        <span className="wb-cards-hint">{say("Double-clic pour ouvrir, clic droit pour le menu.", "Double-click to open, right-click for the menu.")}</span>
      </nav>
      {confirmIds && (
        <div className="wb-explorer-confirm" role="alert">
          <span>{say("Supprimer la s\u00e9lection ? Le contenu des dossiers est gard\u00e9 et remonte d\u2019un niveau.", "Delete the selection? Folder contents are kept and move up one level.")}</span>
          <button type="button" className="wb-cards-btn wb-explorer-yes" onClick={confirmDelete}>{say("Supprimer", "Delete")}</button>
          <button type="button" className="wb-cards-btn" onClick={() => setConfirmIds(null)}>{t("cancel")}</button>
        </div>
      )}

      <WbAlerts controller={controller} />
      {renderMenu()}
      <div className="wb-cards-body"
        onClick={(event) => { if (!(event.target as HTMLElement).closest("[data-entry]")) setSel([]); }}
        onContextMenu={(event) => openMenu(event, null)}>
        {renderBody()}
      </div>
    </div>
  );
}
