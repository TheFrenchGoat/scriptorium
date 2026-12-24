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
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { useI18n } from '../../i18n';
import type { BuiltinWbType, WbCategoryDef, WbField, WbItem } from '../../../shared/types';
import type { EditorController } from './useEditorController';
import { openWbPanel } from './WbSidePanel';
import "./wb-cards-folders.css";
import { WbAlerts } from "./WbAlerts";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Dossiers et copier-coller (1.8).
  const { lang } = useI18n();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copiedRef = useRef<string | null>(null);
  const [notice, setNotice] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState<{ name: string; category: string } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [folderError, setFolderError] = useState(false);
  const [openFolder, setOpenFolder] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [hoverFolder, setHoverFolder] = useState<string | null>(null);
  

  useEffect(() => {
    const onCopyPaste = (event: globalThis.KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key !== "c" && key !== "v") return;
      // Onglet cache, champ de saisie, fenetre ouverte ou texte selectionne: copie habituelle.
      if (!rootRef.current || rootRef.current.offsetParent === null) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (document.querySelector(".modal,.modal-overlay,.modal-backdrop")) return;
      if (window.getSelection()?.toString()) return;
      const all = controller.data().world ?? {};
      if (key === "c") {
        const source = selectedId ? all[selectedId] : undefined;
        if (!source) return;
        event.preventDefault();
        copiedRef.current = selectedId;
        setNotice((lang === "en" ? "Copied: " : "Copi" + String.fromCharCode(233) + ": ") + source.name + (lang === "en" ? " (Ctrl+V to paste)" : " (Ctrl+V pour coller)"));
        return;
      }
      const copied = copiedRef.current;
      if (!copied || !all[copied]) return;
      event.preventDefault();
      // La copie rejoint le dossier de la carte selectionnee (meme type).
      const near = selectedId ? all[selectedId] : undefined;
      const here = (controller.data().wbFolders ?? []).find((folder) => folder.id === openFolder && folder.category === all[copied].wbType);
      const folderId = here ? here.id : near && near.wbType === all[copied].wbType ? near.folderId : all[copied].folderId;
      duplicateCard(copied, folderId ?? null);
    };
    window.addEventListener("keydown", onCopyPaste);
    return () => window.removeEventListener("keydown", onCopyPaste);
  });

  function duplicateCard(id: string, folderId: string | null): void {
    const newId = controller.duplicateWbItem(id);
    if (!newId) return;
    if (folderId) controller.setWbItemFolder(newId, folderId);
    setNotice("");
    setSelectedId(newId);
    openWbPanel(newId);
  }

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
    if (def?.builtin) {
      const key = 'wbField_' + field.key;
      const translated = tr(key);
      if (translated && translated !== key) return translated;
    }
    return field.label || field.key;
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
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      openInTab(id);
      return;
    }
    setSelectedId(id);
    openWbPanel(id);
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

  function foldersFor(slug: string) {
    return (data.wbFolders ?? []).filter((folder) => slug === FILTER_ALL || folder.category === slug);
  }

  function createFolder(): void {
    if (!newFolder || !newFolder.name.trim()) return;
    const id = controller.createWbFolder(newFolder.name, newFolder.category);
    if (id === null) {
      setFolderError(true);
      return;
    }
    setNewFolder(null);
    setOpenFolder(id);
    setPicked([]);
    setAdding(true);
  }

  function renameFolder(): void {
    if (!renaming) return;
    if (!controller.renameWbFolder(renaming.id, renaming.name)) {
      setFolderError(true);
      return;
    }
    setRenaming(null);
  }

  function showFolder(id: string | null): void {
    setOpenFolder(id);
    setAdding(false);
    setPicked([]);
    setRenaming(null);
    setRemoving(null);
  }

  function countLabel(count: number): string {
    return String(count) + (lang === "en" ? " sheet" : " fiche") + (count > 1 ? "s" : "");
  }

  function membersOf(folder: { id: string; category: string }): WbItem[] {
    return orderedIds
      .map((id) => world[id])
      .filter((item): item is WbItem => Boolean(item))
      .filter((item) => item.folderId === folder.id && item.wbType === folder.category);
  }

  function renderTiles() {
    const folders = foldersFor(activeFilter);
    if (folders.length === 0) return null;
    return (
      <>
        <p className="wb-cards-hint">{lang === "en" ? "Click a folder to open it, or drag a card onto it." : "Cliquez sur un dossier pour l" + String.fromCharCode(8217) + "ouvrir, ou glissez une carte dessus pour la ranger."}</p>
        <div className="wb-cards-tiles">
          {folders.map((folder) => (
            <button
              type="button"
              key={folder.id}
              data-folder={folder.id}
              className={"wb-cards-tile" + (hoverFolder === folder.id ? " is-over" : "")}
              onClick={() => showFolder(folder.id)}
              onDragOver={(event) => {
                if (draggedId && world[draggedId]?.wbType === folder.category) {
                  event.preventDefault();
                  setHoverFolder(folder.id);
                }
              }}
              onDragLeave={() => setHoverFolder(null)}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedId) controller.setWbItemFolder(draggedId, folder.id);
                setDraggedId(null);
                setHoverFolder(null);
              }}
            >
              <Icon name="wbFolder" size={32} />
              <span className="wb-cards-tile-name">{folder.name}</span>
              <span className="wb-cards-folder-count">{categoryLabel(folder.category) + " - " + countLabel(membersOf(folder).length)}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  function renderFolderView(folder: { id: string; name: string; category: string }) {
    const members = membersOf(folder)
      .filter((item) => activeTag === FILTER_ALL || tagsOf(item).includes(activeTag))
      .filter(matchesSearch)
      .sort(compareItems);
    const candidates = orderedIds
      .map((id) => world[id])
      .filter((item): item is WbItem => Boolean(item))
      .filter((item) => item.wbType === folder.category && item.folderId !== folder.id)
      .sort(compareNames);
    const otherName = (id: string | null | undefined): string => (data.wbFolders ?? []).find((entry) => entry.id === id)?.name ?? "";
    const editing = renaming !== null && renaming.id === folder.id;
    return (
      <section className="wb-cards-folder-view">
        <div className="wb-cards-folder-head">
          <button type="button" className="wb-cards-btn wb-cards-back" onClick={() => showFolder(null)}>
            <Icon name="chevronLeft" size={14} /> {lang === "en" ? "Back to all sheets" : "Retour aux fiches"}
          </button>
          <Icon name="wbFolder" size={18} />
          <strong className="wb-cards-folder-title">{folder.name}</strong>
          <span className="wb-cards-folder-count">{countLabel(membersOf(folder).length)}</span>
          <button type="button" className="wb-cards-btn wb-cards-add-open" onClick={() => { setPicked([]); setAdding(!adding); }}>
            <Icon name="plus" size={14} /> {lang === "en" ? "Add sheets" : "Ajouter des fiches"}
          </button>
          {editing ? (
            <>
              <input type="text" autoFocus maxLength={80} className="wb-cards-folder-input" aria-label={t("wbFolderName")} value={renaming.name}
                onChange={(event) => { setRenaming({ id: folder.id, name: event.target.value }); setFolderError(false); }}
                onKeyDown={(event) => { if (event.key === "Enter") renameFolder(); if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setRenaming(null); } }} />
              <button type="button" className="wb-cards-btn" onClick={renameFolder}>{t("rename")}</button>
              <button type="button" className="wb-cards-btn" onClick={() => setRenaming(null)}>{t("cancel")}</button>
              {folderError && <span>{t("wbFolderExists")}</span>}
            </>
          ) : (
            <button type="button" className="wb-cards-btn" onClick={() => { setRenaming({ id: folder.id, name: folder.name }); setFolderError(false); }}>
              <Icon name="pencil" size={14} /> {t("rename")}
            </button>
          )}
          <button type="button" className="wb-cards-btn wb-cards-folder-delete"
            onClick={() => { if (removing === folder.id) { controller.deleteWbFolder(folder.id); showFolder(null); } else { setRemoving(folder.id); } }}>
            <Icon name="trash" size={14} /> {removing === folder.id ? (lang === "en" ? "Click again to delete" : "Cliquez encore pour supprimer") : t("wbFolderDelete")}
          </button>
        </div>
        {removing === folder.id && <p className="wb-cards-hint">{t("wbFolderDeleteText")}</p>}
        {adding && (
          <div className="wb-cards-add">
            {candidates.length === 0 ? (
              <p className="wb-cards-hint">{(lang === "en" ? "No other sheet of this type: " : "Aucune autre fiche de ce type : ") + categoryLabel(folder.category)}</p>
            ) : (
              <>
                <p className="wb-cards-hint">{lang === "en" ? "Tick the sheets to put in this folder." : "Cochez les fiches " + String.fromCharCode(224) + " mettre dans ce dossier."}</p>
                <div className="wb-cards-add-list">
                  {candidates.map((item) => (
                    <label key={item.id} className="wb-cards-add-row">
                      <input type="checkbox" data-pick={item.id} checked={picked.includes(item.id)}
                        onChange={(event) => setPicked(event.target.checked ? picked.concat(item.id) : picked.filter((id) => id !== item.id))} />
                      <span>{item.name}</span>
                      {otherName(item.folderId) && <span className="wb-cards-folder-count">{(lang === "en" ? "now in " : "actuellement dans ") + otherName(item.folderId)}</span>}
                    </label>
                  ))}
                </div>
              </>
            )}
            <div className="wb-cards-folder-head">
              <button type="button" id="wbCardsAddConfirm" className="wb-cards-btn wb-cards-add-confirm" disabled={picked.length === 0}
                onClick={() => { picked.forEach((id) => controller.setWbItemFolder(id, folder.id)); setPicked([]); setAdding(false); }}>
                {(lang === "en" ? "Add to the folder" : "Ajouter au dossier") + " (" + String(picked.length) + ")"}
              </button>
              <button type="button" className="wb-cards-btn" onClick={() => { setPicked([]); setAdding(false); }}>{t("cancel")}</button>
            </div>
          </div>
        )}
        {members.length > 0 ? renderGrid(members) : (
          <p className="wb-cards-message">{membersOf(folder).length === 0 ? (lang === "en" ? "This folder is empty. Use the Add sheets button." : "Ce dossier est vide. Cliquez sur Ajouter des fiches.") : t("wbCardsNoResults")}</p>
        )}
      </section>
    );
  }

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
    const isSelected = selectedId === item.id;
    const cardClass = 'wb-card' + (isSelected ? ' selected' : '');
    const cardStyle = { '--wb-card-color': color } as CSSProperties;

    return (
      <li
        key={item.id}
        className="wb-cards-cell"
        data-card={item.id}
        draggable
        onDragStart={(event) => { event.dataTransfer.setData("text/plain", item.name); setDraggedId(item.id); }}
        onDragEnd={() => { setDraggedId(null); setHoverFolder(null); }}
      >
        <div className="wb-cards-actions">
          {openFolder && item.folderId === openFolder ? (
            <button type="button" className="wb-cards-btn wb-cards-remove" onClick={() => controller.setWbItemFolder(item.id, null)}>
              {lang === "en" ? "Remove from folder" : "Retirer du dossier"}
            </button>
          ) : foldersFor(item.wbType).length > 0 ? (
            <CardsSelect
              ariaLabel={t("wbFolderMove")}
              value={item.folderId ?? ""}
              options={[{ value: "", label: t("wbFolderMove") }, ...foldersFor(item.wbType).map((folder) => ({ value: folder.id, label: folder.name }))]}
              onChange={(value) => controller.setWbItemFolder(item.id, value || null)}
            />
          ) : null}
          <button type="button" className="wb-cards-btn wb-cards-duplicate" title={t("wbDuplicateTitle")} aria-label={t("wbDuplicateTitle")} onClick={() => duplicateCard(item.id, item.folderId ?? null)}>
            <Icon name="copy" size={14} />
          </button>
        </div>
        <button
          type="button"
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
      <ul className={'wb-cards-grid size-' + size}>
        {items.map((item) => renderCard(item))}
      </ul>
    );
  }

  function renderCards(list: WbItem[]) {
    if (!grouped) return renderGrid(list);
    const slugs = activeFilter === FILTER_ALL ? typeSlugs : [activeFilter];
    return (
      <>
        {slugs.map((slug) => {
          const items = list.filter((item) => item.wbType === slug);
          if (items.length === 0) return null;
          return (
            <section key={slug} className="wb-cards-group">
              <h3 className="wb-cards-group-title">
                <span className="wb-cards-group-icon">{categoryIcon(slug)}</span>
                <span className="wb-cards-group-label">{categoryLabel(slug)}</span>
                <span className="wb-cards-group-count">
                  {fill(t("wbCardsGroupCount"), { count: items.length })}
                </span>
              </h3>
              {renderGrid(items)}
            </section>
          );
        })}
      </>
    );
  }

  function renderBody() {
    const folders = data.wbFolders ?? [];
    const current = folders.find((entry) => entry.id === openFolder);
    if (current) return renderFolderView(current);
    if (allCount === 0 && folders.length === 0) {
      return <div className="wb-cards-message">{t("wbCardsEmpty")}</div>;
    }
    const filtering = needle !== "" || activeTag !== FILTER_ALL;
    if (sortedItems.length === 0 && (filtering || foldersFor(activeFilter).length === 0)) {
      return (
        <div className="wb-cards-message">
          <p>{t("wbCardsNoResults")}</p>
          {filtersActive && (
            <button type="button" className="wb-cards-btn" onClick={resetFilters}>{t("wbCardsResetFilters")}</button>
          )}
        </div>
      );
    }
    if (filtering) return renderCards(sortedItems);
    const known = new Set(folders.map((entry) => entry.id));
    const loose = sortedItems.filter((item) => !item.folderId || !known.has(item.folderId));
    return (
      <>
        {renderTiles()}
        {foldersFor(activeFilter).length > 0 && <h3 className="wb-cards-loose">{lang === "en" ? "Sheets without a folder" : "Fiches sans dossier"}</h3>}
        {renderCards(loose)}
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
        <button type="button" className="wb-cards-btn wb-cards-folder-new" onClick={() => { setFolderError(false); setNewFolder({ name: "", category: activeFilter === FILTER_ALL ? typeSlugs[0] ?? "character" : activeFilter }); }}>
          <Icon name="wbFolder" size={14} /> {t("wbFolderNew")}
        </button>
        {notice && <span className="wb-cards-notice" role="status">{notice}</span>}
      </div>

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

      {newFolder && (
        <div className="wb-cards-folder-form">
          <input type="text" id="wbCardsFolderName" autoFocus maxLength={80} className="wb-cards-folder-input" placeholder={t("wbFolderName")} aria-label={t("wbFolderName")} value={newFolder.name}
            onChange={(event) => { setNewFolder({ ...newFolder, name: event.target.value }); setFolderError(false); }}
            onKeyDown={(event) => { if (event.key === "Enter") createFolder(); if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setNewFolder(null); } }} />
          <CardsSelect ariaLabel={t("wbFolderType")} value={newFolder.category} options={filterOptions.slice(1)} onChange={(value) => { setNewFolder({ ...newFolder, category: value }); setFolderError(false); }} />
          <button type="button" id="wbCardsFolderCreate" className="wb-cards-btn" onClick={createFolder}>{t("create")}</button>
          <button type="button" className="wb-cards-btn" onClick={() => setNewFolder(null)}>{t("cancel")}</button>
          {folderError && <span>{t("wbFolderExists")}</span>}
        </div>
      )}

      <WbAlerts controller={controller} />
      <div className="wb-cards-body">
        {renderBody()}
      </div>
    </div>
  );
}
