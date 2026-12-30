// src/renderer/components/editor/WbCardsView.tsx
// Onglet « Fiches » de l'atelier : explorateur de dossiers et de cartes.
//
// Clic : la fiche s'affiche dans la section de gauche. Double-clic ou clic
// molette : ouverture en onglet. Clic droit : menu. Le tri, les filtres et le
// dossier ouvert sont gardés pour chaque projet.
import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { useI18n } from '../../i18n';
import type { WbItem } from '../../../shared/types';
import { wbFolderPath } from '../../../shared/wb-folders';
import { ALL, isCardSize, isSortMode, readCardsSettings, readCardSize, storeCardsSettings, storeCardSize, type CardSize } from '../../lib/wb-cards-settings';
import { freeFolderName, hasWbClipboard, isWbCut, pasteWbClipboard, setWbClipboard } from '../../lib/wb-clipboard';
import { openWbPanel } from '../../lib/wb-panel';
import { foldText, wbAllTags, wbSearchHit, wbTagsOf, wbTypeSlugs } from '../../lib/wb-view';
import { closeWbWorkspace } from '../../lib/wb-workspace';
import { Icon } from '../common/Icon';
import { Select } from '../common/Select';
import type { EditorController } from './useEditorController';
import { WbAlerts } from './WbAlerts';
import { WbCard } from './WbCard';
import { WbCardsDialog, type WbCardsRequest } from './WbCardsDialog';
import './wb-cards.css';
import './wb-cards-folders.css';

// Recherche gardée pendant la session, pour le projet en cours.
let lastQuery = { project: '', text: '' };

interface WbCardsViewProps {
  controller: EditorController;
}

export function WbCardsView({ controller }: WbCardsViewProps) {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const { projectName, registry } = controller;

  const [query, setQuery] = useState(() => (lastQuery.project === projectName ? lastQuery.text : ''));
  const [settings, setSettings] = useState(() => readCardsSettings(projectName));
  const [size, setSize] = useState<CardSize>(readCardSize);
  const { filterType, filterTag, sortMode, reversed, grouped } = settings;
  const change = (patch: Partial<typeof settings>): void => setSettings((current) => ({ ...current, ...patch }));
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<string[]>([]);
  const anchorRef = useRef<string | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [dialog, setDialog] = useState<WbCardsRequest | null>(null);
  const [past, setPast] = useState<(string | null)[]>([]);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string | null } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [folderError, setFolderError] = useState(false);

  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    lastQuery = { project: projectName, text: query };
  }, [projectName, query]);
  useEffect(() => storeCardsSettings(projectName, settings), [projectName, settings]);

  const data = controller.data();
  const world: Record<string, WbItem> = data.world ?? {};
  const allItems = Object.values(world).filter((item) => Boolean(item));
  const typeSlugs = wbTypeSlugs(registry, allItems);
  const allTags = wbAllTags(allItems);
  const activeFilter = typeSlugs.includes(filterType) ? filterType : ALL;
  const activeTag = allTags.includes(filterTag) ? filterTag : ALL;
  const needle = foldText(query.trim());
  const filtersActive = needle !== '' || activeFilter !== ALL || activeTag !== ALL;

  // Fiches retenues, avec ce qui correspond à la recherche.
  const hits = new Map<string, string>();
  for (const item of allItems) {
    if (activeFilter !== ALL && item.wbType !== activeFilter) continue;
    if (activeTag !== ALL && !wbTagsOf(item).includes(activeTag)) continue;
    const hit = wbSearchHit(registry, world, item, needle);
    if (hit !== null) hits.set(item.id, hit);
  }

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

  const sortedItems = allItems.filter((item) => hits.has(item.id)).sort(compareItems);

  function resetFilters(): void {
    setQuery('');
    change({ filterType: ALL, filterTag: ALL });
    searchRef.current?.focus();
  }

  /** Ouvre la fiche dans un onglet et ferme l'atelier pour la montrer. */
  function openInTab(id: string): void {
    controller.openItem(id, 'world');
    closeWbWorkspace();
  }

  const folders = data.wbFolders ?? [];
  const known = new Set(folders.map((folder) => folder.id));
  const here = settings.folder && known.has(settings.folder) ? settings.folder : null;
  // Avec une recherche ou un filtre, les sous-dossiers sont compris.
  const searching = filtersActive;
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
    change({ folder: id });
    setSel([]);
    setRenaming(null);
  }

  function goBack(): void {
    if (past.length === 0) return;
    change({ folder: past[past.length - 1] ?? null });
    setPast(past.slice(0, -1));
    setSel([]);
    setRenaming(null);
  }

  function newFolder(): void {
    const name = freeFolderName(controller, say("Nouveau dossier", "New folder"), here);
    const id = controller.addWbFolder(name, here);
    if (!id) return;
    setQuery("");
    change({ filterType: ALL, filterTag: ALL });
    setSel([id]);
    setFolderError(false);
    setRenaming({ id, name });
  }

  // Nouvelle fiche, rangee dans le dossier ouvert ; l atelier reste affiche.
  function newSheet(): void {
    const type = activeFilter !== ALL ? activeFilter : typeSlugs.includes("character") ? "character" : typeSlugs[0];
    setDialog({ mode: "new", type, folderId: here });
  }

  // La fiche creee doit rester visible malgre les filtres.
  function showCreated(id: string, type: string): void {
    setQuery("");
    change({ filterTag: ALL, filterType: activeFilter === type ? type : ALL });
    setSel([id]);
    openWbPanel(id);
  }

  function rename(id: string): void {
    const folder = folders.find((entry) => entry.id === id);
    if (folder) {
      setFolderError(false);
      setRenaming({ id, name: folder.name });
    } else {
      setDialog({ mode: "rename", id });
    }
  }

  function duplicate(ids: string[]): void {
    const made: string[] = [];
    controller.wbBatch("wbHistItemCreate", () => {
      ids.forEach((id) => {
        const newId = controller.duplicateWbItem(id);
 if (newId) made.push(newId);
      });
    });
    setSel(made);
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
    setWbClipboard(ids, cut);
    setNotice((cut ? say("Coup\u00e9", "Cut") : say("Copi\u00e9", "Copied")) + " : " + String(ids.length) + " (Ctrl+V)");
  }

  function paste(target: string | null): void {
    setSel(pasteWbClipboard(controller, target));
    setNotice("");
  }

  function remove(ids: string[]): void {
    void controller.deleteWbEntries(ids.filter((id) => !known.has(id)), ids.filter((id) => known.has(id)))
      .then((done) => { if (done) setSel([]); });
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
        else if (key === "v" && hasWbClipboard()) { done(); paste(here); }
        return;
      }
      if (key === "escape") {
        if (menu) { done(); setMenu(null); }
        else if (selection.length > 0) { done(); setSel([]); }
      } else if ((event.altKey && key === "arrowleft") || key === "backspace") {
        if (past.length > 0) { done(); goBack(); }
      } else if (key === "delete" && selection.length > 0) {
        done();
        remove(selection);
      } else if (key === "f2" && selection.length === 1) {
 done();
        rename(selection[0]);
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
    return (
      <li
 key={item.id}
        className={"wb-cards-cell" + (isWbCut(item.id) ? " is-cut" : "")}
        data-card={item.id}
 data-entry={item.id}
        draggable
 onDragStart={(event) => startDrag(event, item.id)}
        onDragEnd={() => { dragRef.current = []; setHover(null); }}
        onContextMenu={(event) => openMenu(event, item.id)}
 onDoubleClick={() => openInTab(item.id)}
      >
        <WbCard
   controller={controller}
   item={item}
          size={size}
          selected={selection.includes(item.id)}
   hit={hits.get(item.id) ?? ""}
   onOpen={() => openInTab(item.id)}
          onClick={(event) => {
     select(event, item.id);
            if (!event.ctrlKey && !event.metaKey && !event.shiftKey) openWbPanel(item.id);
          }}
        />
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
                <span className="wb-cards-group-icon">{registry.iconFor(slug)}</span>
                <span className="wb-cards-group-label">{registry.labelFor(slug)}</span>
                <span className="wb-cards-group-count">{t("wbCardsGroupCount", { count: items.length })}</span>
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
     + allItems.filter((item) => item.folderId === folder.id).length;
          return (
            <div
              key={folder.id}
              role="button"
              tabIndex={0}
              data-folder={folder.id}
              data-entry={folder.id}
              aria-pressed={selection.includes(folder.id)}
              className={"wb-cards-tile" + (selection.includes(folder.id) ? " is-selected" : "") + (hover === folder.id ? " is-over" : "") + (isWbCut(folder.id) ? " is-cut" : "")}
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
    const sheetIds = ids.filter((entryId) => !known.has(entryId));
    const entry = (label: string, action: () => void, disabled?: boolean) => (
      <button type="button" role="menuitem" disabled={disabled} onClick={() => { setMenu(null); action(); }}>{label}</button>
    );
    return (
      <div className="wb-explorer-menu" role="menu" style={{ left: menu.x, top: menu.y }}>
        {id !== null && ids.length === 1 && entry(say("Ouvrir", "Open"), () => { if (isFolder) goTo(id); else openInTab(id); })}
        {id !== null && entry(say("Couper (Ctrl+X)", "Cut (Ctrl+X)"), () => copyToClipboard(ids, true))}
        {id !== null && entry(say("Copier (Ctrl+C)", "Copy (Ctrl+C)"), () => copyToClipboard(ids, false))}
        {entry(say("Coller (Ctrl+V)", "Paste (Ctrl+V)"), () => paste(isFolder ? id : here), !hasWbClipboard())}
 {id !== null && ids.length === 1 && entry(say("Renommer (F2)", "Rename (F2)"), () => rename(id))}
        {sheetIds.length > 0 && sheetIds.length === ids.length && entry(say("Dupliquer", "Duplicate"), () => duplicate(sheetIds))}
        {sheetIds.length === 1 && ids.length === 1 && entry(say("Changer le type\u2026", "Change type\u2026"), () => setDialog({ mode: "type", id: sheetIds[0] }))}
        {sheetIds.length > 0 && entry(say("Couleur\u2026", "Color\u2026"), () => setDialog({ mode: "color", ids: sheetIds }))}
        {sheetIds.length > 0 && entry(say("\u00c9tiquettes\u2026", "Tags\u2026"), () => setDialog({ mode: "tags", ids: sheetIds }))}
        {id !== null && here !== null && entry(say("Sortir du dossier", "Move out of the folder"), () => {
          const current = folders.find((folder) => folder.id === here);
          move(ids, current ? parentOf(current) : null);
        })}
        {id !== null && entry(say("Supprimer (Suppr)", "Delete (Del)"), () => remove(ids))}
        {id === null && entry(say("Nouvelle fiche", "New sheet"), newSheet)}
        {id === null && entry(t("wbFolderNew"), newFolder)}
        {id === null && entry(say("Tout s\u00e9lectionner (Ctrl+A)", "Select all (Ctrl+A)"), () => setSel(shown))}
      </div>
    );
  }

  function renderBody() {
    if (allItems.length === 0 && folders.length === 0) {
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
    sheets.length === allItems.length
      ? t('wbCardsCount', { count: allItems.length })
      : t('wbCardsCountFiltered', { shown: sheets.length, total: allItems.length });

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

      {dialog && (
 <WbCardsDialog
          key={JSON.stringify(dialog)}
   controller={controller}
   request={dialog}
   onClose={() => setDialog(null)}
          onCreated={showCreated}
        />
      )}

      <div className="wb-cards-toolbar">
        <input
          ref={searchRef}
          type="search"
          className="wb-cards-search"
          placeholder={t('wbCardsSearchPlaceholder')}
          aria-label={t('wbCardsSearchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
     if (event.key !== 'Escape' || !query) return;
     event.preventDefault();
     event.stopPropagation();
            setQuery('');
   }}
        />

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsFilterLabel')}</span>
          <Select
            value={activeFilter}
     options={[
       { value: ALL, label: t('wbCardsFilterAll') },
       ...typeSlugs.map((slug) => ({ value: slug, label: registry.labelFor(slug), icon: registry.iconFor(slug) }))
     ]}
     onChange={(value) => change({ filterType: value })}
            ariaLabel={t('wbCardsFilterLabel')}
          />
        </div>

        {allTags.length > 0 && (
          <div className="wb-cards-control">
            <span className="wb-cards-control-label">{t('wbCardsTagLabel')}</span>
            <Select
       value={activeTag}
options={[{ value: ALL, label: t('wbCardsTagAll') }, ...allTags.map((tag) => ({ value: tag, label: tag }))]}
       onChange={(value) => change({ filterTag: value })}
              ariaLabel={t('wbCardsTagLabel')}
            />
          </div>
        )}

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsSortLabel')}</span>
          <Select
     value={sortMode}
            options={[
       { value: 'name', label: t('wbCardsSortName') },
       { value: 'type', label: t('wbCardsSortType') },
       { value: 'date', label: t('wbCardsSortDate') }
     ]}
     onChange={(value) => { if (isSortMode(value)) change({ sortMode: value }); }}
            ariaLabel={t('wbCardsSortLabel')}
          />
          <button
            type="button"
            className={'wb-cards-btn wb-cards-reverse' + (reversed ? ' active' : '')}
            title={t('wbCardsSortReverseTitle')}
            aria-label={t('wbCardsSortReverseTitle')}
            aria-pressed={reversed}
            onClick={() => change({ reversed: !reversed })}
          >
            <Icon name="swapVertical" size={14} />
          </button>
        </div>

        <label className="wb-cards-control wb-cards-check">
          <input
            type="checkbox"
            checked={grouped}
            onChange={(event) => change({ grouped: event.target.checked })}
          />
          <span>{t('wbCardsGroupByType')}</span>
        </label>

        <div className="wb-cards-control">
          <span className="wb-cards-control-label">{t('wbCardsSizeLabel')}</span>
          <Select
     value={size}
            options={[
       { value: 'small', label: t('wbCardsSizeSmall') },
       { value: 'medium', label: t('wbCardsSizeMedium') },
       { value: 'large', label: t('wbCardsSizeLarge') }
     ]}
     onChange={(value) => {
if (!isCardSize(value)) return;
       setSize(value);
       storeCardSize(value);
     }}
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
