// src/renderer/components/editor/WbSidePanel.tsx
// Section des fiches, dans la colonne de gauche.
//
// - Accueil : arborescence des dossiers et des fiches, recherche dans tout le
//   contenu, filtres, menu d actions par ligne, glisser-deposer (place d une
//   fiche, rangement dans un dossier, sortie du dossier).
// - Fiche choisie : affichage compact, retour a la liste, ouverture en onglet.
//
// Clic : affichage dans la section. Ctrl+clic ou clic molette : onglet.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import type { WbFolder, WbType } from "../../../shared/types";
import { closeWbWorkspace, isWbWorkspaceOpen } from "../../lib/wb-workspace";
import { foldText, wbAllTags, wbSearchHit, wbTagsOf, wbTypeSlugs } from "../../lib/wb-view";
import { Icon } from "../common/Icon";
import { PopMenu } from "../common/PopMenu";
import { Select } from "../common/Select";
import { WbIconContent } from "../common/WbItemIcon";
import type { EditorController } from "./useEditorController";
import { WbFolderDialog, type WbFolderRequest } from "./WbFolderDialog";
import { WbSheet } from "./WbSheet";
import "../../styles/wb-compact.css";

const ALL = "__all__";
/** Zone « Sortir du dossier » pendant un glissement. */
const OUT = "@out";

interface WbSidePanelProps {
  controller: EditorController;
  /** Fiche affichee, ou null pour la liste. */
  itemId: string | null;
  onSelectItem: (itemId: string | null) => void;
  /** Type du filtre, ou null pour laisser l auteur choisir. */
  onCreateItem?: (wbType: WbType | null) => void;
  onRenameItem?: (itemId: string) => void;
}

interface Dragged {
  id: string;
  folder: boolean;
}

export function WbSidePanel({ controller, itemId, onSelectItem, onCreateItem, onRenameItem }: WbSidePanelProps): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const { registry } = controller;

  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState(ALL);
  const [filterTag, setFilterTag] = useState(ALL);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [folderRequest, setFolderRequest] = useState<WbFolderRequest | null>(null);

  const data = controller.data();
  const world = data.world ?? {};
  const folders = data.wbFolders ?? [];
  const currentId = itemId && world[itemId] ? itemId : null;
  const activeWbId = controller.activeType() === "world" ? controller.activeTab() : null;

  // Une fiche deja ouverte dans l onglet n est pas affichee une seconde fois
  // ici, sauf si l atelier cache l onglet.
  useEffect(() => {
    if (currentId && currentId === activeWbId && !isWbWorkspaceOpen()) onSelectItem(null);
  }, [currentId, activeWbId, onSelectItem]);

  const openInTab = (id: string): void => {
    controller.openItem(id, "world");
    closeWbWorkspace();
  };

  // ---------------------------------------------------------------- filtres
  const allIds = Object.keys(world).filter((id) => Boolean(world[id]));
  const allItems = allIds.map((id) => world[id]);
  const typeSlugs = wbTypeSlugs(registry, allItems);
  const allTags = wbAllTags(allItems);
  const activeType = typeSlugs.includes(filterType) ? filterType : ALL;
  const activeTag = allTags.includes(filterTag) ? filterTag : ALL;
  const needle = foldText(query.trim());
  const filtered = needle !== "" || activeType !== ALL || activeTag !== ALL;

  // Fiches affichees, avec ce qui correspond a la recherche.
  const hits = new Map<string, string>();
  for (const id of allIds) {
    const item = world[id];
    if (activeType !== ALL && item.wbType !== activeType) continue;
    if (activeTag !== ALL && !wbTagsOf(item).includes(activeTag)) continue;
    const hit = wbSearchHit(registry, world, item, needle);
    if (hit !== null) hits.set(id, hit);
  }

  const parentOf = (folder: WbFolder): string | null =>
    folder.parentId && folders.some((entry) => entry.id === folder.parentId) ? folder.parentId : null;
  const folderOf = (id: string): string | null => {
    const folderId = world[id]?.folderId;
    return folderId && folders.some((entry) => entry.id === folderId) ? folderId : null;
  };
  const childFolders = (parentId: string | null): WbFolder[] =>
    folders
      .filter((folder) => parentOf(folder) === parentId)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  const childItems = (parentId: string | null): string[] => Array.from(hits.keys()).filter((id) => folderOf(id) === parentId);
  const countIn = (folderId: string): number =>
    childItems(folderId).length + childFolders(folderId).reduce((sum, folder) => sum + countIn(folder.id), 0);

  // ----------------------------------------------------------- glisser-deposer
  const resetDrag = (): void => {
    setDragged(null);
    setOverId(null);
  };

  const dropInto = (target: string | null): void => {
    if (dragged) controller.moveWbEntries(dragged.folder ? [] : [dragged.id], dragged.folder ? [dragged.id] : [], target);
    resetDrag();
  };

  // Deposer sur une fiche : meme dossier, juste a cette place.
  const dropOnItem = (targetId: string): void => {
    const source = dragged;
    resetDrag();
    if (!source || source.id === targetId) return;
    const target = folderOf(targetId);
    if (source.folder) {
      controller.moveWbEntries([], [source.id], target);
      return;
    }
    const order = Object.keys(world);
    const to = order.indexOf(targetId);
    order.splice(order.indexOf(source.id), 1);
    order.splice(to, 0, source.id);
    controller.wbBatch(folderOf(source.id) === target ? "wbHistItemReorder" : "wbHistFolderMove", () => {
      controller.moveWbEntries([source.id], [], target);
      controller.reorderSidebar("world", order);
    });
  };

  const dragProps = (id: string, folder: boolean): React.HTMLAttributes<HTMLElement> & { draggable: boolean } => ({
    draggable: !needle,
    onDragStart: (event) => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
      // Apres le demarrage : la zone de sortie qui apparait ne coupe pas le glissement.
      window.setTimeout(() => setDragged({ id, folder }), 0);
    },
    onDragEnd: resetDrag
  });

  const dropProps = (key: string, onDrop: () => void): React.HTMLAttributes<HTMLElement> => ({
    onDragOver: (event) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      if (overId !== key) setOverId(key);
    },
    onDragLeave: () => setOverId((current) => (current === key ? null : current)),
    onDrop: (event) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      onDrop();
    }
  });

  const draggedParent = !dragged
    ? null
    : dragged.folder
      ? folders.find((folder) => folder.id === dragged.id)?.parentId ?? null
      : folderOf(dragged.id);

  // ------------------------------------------------------------------ lignes
  const duplicate = (id: string): void => {
    const newId = controller.duplicateWbItem(id);
    if (newId) onSelectItem(newId);
  };

  const removeItem = (id: string): void => void controller.deleteWbEntries([id], []);

  const renderItem = (id: string): React.ReactElement => {
    const item = world[id];
    const hit = hits.get(id) ?? "";
    const rowClass = "wb-side-panel-row" +
      (activeWbId === id ? " current" : "") +
      (overId === id && dragged?.id !== id ? " drag-over" : "") +
      (dragged?.id === id ? " dragging" : "");
    return (
      <li key={id} className={rowClass} {...dragProps(id, false)} {...dropProps(id, () => dropOnItem(id))}>
        <button
   type="button"
          className="wb-side-panel-item"
   style={{ borderLeftColor: registry.colorFor(item) }}
   title={item.name}
   onClick={(event) => {
     if (event.ctrlKey || event.metaKey) openInTab(id);
     else if (activeWbId === id && !isWbWorkspaceOpen()) return;
     else onSelectItem(id);
          }}
          onAuxClick={(event) => {
     if (event.button !== 1) return;
     event.preventDefault();
     openInTab(id);
          }}
          onMouseDown={(event) => { if (event.button === 1) event.preventDefault(); }}
   onKeyDown={(event) => {
     if (event.key === "Delete") { event.preventDefault(); removeItem(id); }
     if (event.key === "F2" && onRenameItem) { event.preventDefault(); onRenameItem(id); }
   }}
        >
          <span className="wb-side-panel-item-icon"><WbIconContent icon={registry.iconFor(item)} image={item.iconImage} /></span>
          <span className="wb-side-panel-item-text">
     <span className="wb-side-panel-item-name">{item.name}</span>
            <span className="wb-side-panel-item-type">{hit || registry.labelFor(item.wbType)}</span>
   </span>
        </button>
        <span className="wb-side-panel-row-actions">
          <PopMenu
     label={say("Actions de la fiche", "Sheet actions")}
            className="wb-side-panel-menu"
     entries={[
       { label: t("wbPanelOpenInTab"), icon: "externalLink", action: () => openInTab(id) },
...(onRenameItem ? [{ label: t("renameItemTitle"), icon: "pencil" as const, action: () => onRenameItem(id) }] : []),
       { label: t("wbDuplicateTitle"), icon: "copy", className: "wb-side-panel-duplicate", action: () => duplicate(id) },
       { label: t("wbFolderMove"), icon: "wbFolder", className: "wb-folder-move", action: () => setFolderRequest({ mode: "move", itemId: id }) },
{ label: t("deleteItemTitle"), icon: "trash", danger: true, className: "wb-side-panel-delete", action: () => removeItem(id) }
     ]}
          />
        </span>
      </li>
    );
  };

  const renderFolder = (folder: WbFolder): React.ReactElement | null => {
    const count = countIn(folder.id);
    if (filtered && count === 0) return null;
    const open = filtered || !folder.collapsed;
    const rename = (): void => setFolderRequest({ mode: "rename", folderId: folder.id, name: folder.name });
    const remove = (): void => void controller.deleteWbEntries([], [folder.id]);
    const headClass = "wb-folder-head" +
      (overId === folder.id && dragged?.id !== folder.id ? " is-over" : "") +
      (dragged?.id === folder.id ? " dragging" : "");
    return (
      <li key={folder.id} className="wb-folder-row">
        <div className={headClass} {...dragProps(folder.id, true)} {...dropProps(folder.id, () => dropInto(folder.id))}>
   <button
     type="button"
     className="wb-folder-toggle"
     aria-expanded={open}
     title={folder.name}
     onClick={() => controller.toggleWbFolder(folder.id)}
     onKeyDown={(event) => {
if (event.key === "Delete") { event.preventDefault(); remove(); }
       if (event.key === "F2") { event.preventDefault(); rename(); }
            }}
          >
     <Icon name={open ? "chevronDown" : "chevronRight"} size={12} />
     <Icon name="wbFolder" size={14} />
     <span className="wb-folder-name">{folder.name}</span>
     <span className="wb-side-panel-count">{count}</span>
   </button>
   <span className="wb-side-panel-row-actions">
     <PopMenu
label={say("Actions du dossier", "Folder actions")}
       className="wb-folder-menu"
       entries={[
         { label: say("Nouveau sous-dossier", "New subfolder"), icon: "plus", className: "wb-folder-sub", action: () => setFolderRequest({ mode: "new", parentId: folder.id }) },
         { label: t("wbFolderRename"), icon: "pencil", className: "wb-folder-rename", action: rename },
  { label: t("wbFolderDelete"), icon: "trash", danger: true, className: "wb-folder-delete", action: remove }
       ]}
            />
          </span>
        </div>
        {open && <ul className="wb-folder-list">{renderLevel(folder.id)}</ul>}
      </li>
    );
  };

  function renderLevel(parentId: string | null): React.ReactNode[] {
    return [...childFolders(parentId).map(renderFolder), ...childItems(parentId).map(renderItem)];
  }

  // ------------------------------------------------------------------- liste
  const filterCount = (activeType === ALL ? 0 : 1) + (activeTag === ALL ? 0 : 1);
  const showFilters = filtersOpen || filterCount > 0;
  const filtersLabel = say("Filtres", "Filters");
  const isEmpty = allIds.length === 0 && folders.length === 0;

  const renderList = (): React.ReactElement => (
    <>
      {!isEmpty && (
        <div className="wb-side-panel-list-tools">
          <div className="wb-side-panel-filter-row">
            <input
type="search"
       className="wb-side-panel-search"
       placeholder={t("wbPanelSearchPlaceholder")}
       aria-label={t("wbPanelSearchPlaceholder")}
       value={query}
onChange={(event) => setQuery(event.target.value)}
       onKeyDown={(event) => {
  if (event.key !== "Escape" || !query) return;
         event.preventDefault();
         event.stopPropagation();
         setQuery("");
       }}
     />
     <button
       type="button"
       className={"wb-side-panel-tool wb-side-panel-filters-btn" + (filterCount > 0 ? " is-active" : "")}
       title={filtersLabel}
       aria-label={filtersLabel}
       aria-expanded={showFilters}
       onClick={() => {
  // Refermer retire aussi les filtres : rien n est cache sans etre visible.
         if (showFilters) { setFilterType(ALL); setFilterTag(ALL); }
         setFiltersOpen(!showFilters);
       }}
     >
       <Icon name="filter" size={14} />
     </button>
     <button
type="button"
       className="wb-side-panel-tool wb-folder-new"
       title={t("wbFolderNew")}
       aria-label={t("wbFolderNew")}
onClick={() => setFolderRequest({ mode: "new", parentId: null })}
     >
<Icon name="wbFolder" size={14} />
     </button>
   </div>
          {showFilters && (
     <>
       <Select
  block
         ariaLabel={t("wbPanelFilterAll")}
  value={activeType}
  onChange={setFilterType}
  options={[
    { value: ALL, label: t("wbPanelFilterAll") },
    ...typeSlugs.map((slug) => ({ value: slug, label: registry.labelFor(slug), icon: registry.iconFor(slug) }))
  ]}
       />
       {allTags.length > 0 && (
  <Select
    block
    ariaLabel={t("wbCardsTagLabel")}
    value={activeTag}
    onChange={setFilterTag}
           options={[{ value: ALL, label: t("wbCardsTagAll") }, ...allTags.map((tag) => ({ value: tag, label: tag }))]}
  />
       )}
            </>
   )}
   {filtered && <div className="wb-side-panel-total">{hits.size} / {allIds.length}</div>}
 </div>
      )}

      {filtered && hits.size === 0 && <div className="wb-side-panel-empty">{t("wbPanelNoResults")}</div>}
      {isEmpty && <div className="wb-side-panel-empty">{t("wbPanelNoSheets")}</div>}
      {!isEmpty && <ul className="wb-side-panel-list">{renderLevel(null)}</ul>}

      {dragged && draggedParent !== null && (
        <div className={"wb-folder-out" + (overId === OUT ? " is-over" : "")} {...dropProps(OUT, () => dropInto(null))}>
   {say("Sortir du dossier", "Move out of the folder")}
        </div>
      )}

      {allIds.length === 0 && (
        <div className="wb-side-panel-list-tools">
   {onCreateItem && (
            <button type="button" className="wb-side-panel-create-btn" onClick={() => onCreateItem(null)}>
       <Icon name="plus" size={14} /> {t("addWBTitle")}
     </button>
          )}
          <div className="wb-side-panel-hint">{t("wbPanelEmpty")}</div>
        </div>
      )}
    </>
  );

  return (
    <div className="wb-section wb-section-panel" role="region" aria-label={t("wbPanelTitle")}>
      {currentId && (
 <div className="wb-side-panel-actions">
          <button type="button" className="wb-side-panel-action-btn" onClick={() => onSelectItem(null)}>
     <Icon name="arrowLeft" size={14} /> {t("wbPanelBackToList")}
   </button>
   <button type="button" className="wb-side-panel-action-btn" onClick={() => openInTab(currentId)}>
     <Icon name="externalLink" size={14} /> {t("wbPanelOpenInTab")}
          </button>
        </div>
      )}
      <div className="wb-side-panel-body" key={currentId ?? "liste"}>
 {currentId ? <WbSheet key={currentId} controller={controller} name={currentId} compact /> : renderList()}
      </div>
      <WbFolderDialog controller={controller} request={folderRequest} onChange={setFolderRequest} />
    </div>
  );
}
