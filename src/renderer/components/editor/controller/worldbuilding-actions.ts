// Actions Worldbuilding du contrôleur d'édition : champs, icône, image,
// couleur et alias d'une fiche, mode lecture, chapitres et scènes qui
// mentionnent une fiche, types personnalisés.
// Code déplacé tel quel depuis useEditorController.ts (étape 4c-7) ; les valeurs
// du hook arrivent par le contexte et sont déstructurées au début de
// createWorldbuildingActions pour que le code reste identique.

import { pushWbHistory } from "../../../lib/wb-history";
import { wbFolderPath } from "../../../../shared/wb-folders";
import type { WbCategoryDef, WbItem, WbRelation } from '../../../../shared/types';
import { getSceneDisplayTitle } from '../../../lib/screenplay';
import { cloneWbData } from '../../../lib/wb-history';
import type { WbHistoryEntry } from '../../../lib/wb-history';
import { wbFieldLabel } from '../../../lib/wb-view';
import type { MentionIndex } from '../../../lib/mention-index';
import type { WbRegistry } from '../../../lib/wb-registry';
import { t } from '../../../i18n';
import { isScreenplayData, slugify, touchWbItem } from './utils';
import { createWbId } from '../../../lib/wb-migration';
import type { EditorController, EditorControllerDeps, MutableState } from './types';

/**
 * Ce dont les actions Worldbuilding ont besoin ; fourni par useEditorController.
 * ctrl est un relais : il n'est appelé qu'à la suppression d'un type
 * personnalisé, quand le contrôleur est entièrement construit.
 */
export interface WorldbuildingActionsContext {
  showInfo: EditorControllerDeps['showInfo'];
  showConfirm: EditorControllerDeps['showConfirm'];
  bump: () => void;
  s: MutableState;
  registry: WbRegistry;
  mentionIndex: MentionIndex;
  setSaveStatus: (state: 'saved' | 'pending' | 'error') => void;
  saveAll: () => Promise<void>;
  scheduleWbSave: () => void;
  highlight: () => boolean;
  flushPendingHistoryCommit: () => void;
  activeChapterEditor: () => { name: string; editor: HTMLElement } | null;
  takeWbSnapshot: () => Record<string, unknown>;
  recordWbChange: (
    labelKey: WbHistoryEntry['labelKey'],
    before: Record<string, unknown>,
    extras?: { undoExtra?: () => void; redoExtra?: () => void },
  ) => void;
  recordWbItemChange: (
    labelKey: WbHistoryEntry['labelKey'],
    itemId: string,
    before: WbItem,
    mergeKey?: string,
  ) => void;
  runWbBatch: (labelKey: WbHistoryEntry['labelKey'], action: () => void) => void;
  projectName: string;
  resyncChapters: (changedChapters: string[], openChapter: string | null) => void;
  ctrl: Pick<EditorController, 'itemsUsingType' | 'openItem' | 'deleteItem'>;
}

/** Les 11 méthodes Worldbuilding du contrôleur. */
export type WorldbuildingActions = Pick<
  EditorController,
  | 'updateWbField'
  | 'deleteWbEntries'
  | 'wbBatch'
  | 'setWbType'
  | 'setWbDetailed'
  | 'otherProjectTypes'
  | 'touchProject'
  | 'updateWbRelation'
  | "addWbFolder"
  | "moveWbEntries"
  | "createWbFolder"
  | "renameWbFolder"
  | "deleteWbFolder"
  | "toggleWbFolder"
  | "setWbItemFolder"
  | 'setWbIcon'
  | 'setWbIconImage'
  | 'setWbImage'
  | 'setWbColor'
  | 'setWbAliases'
  | 'setWbTags'
  | "setWbStates"
  | 'addWbRelation'
  | 'removeWbRelation'
  | 'setWbMapImage'
  | 'setWbPin'
  | 'toggleReadMode'
  | 'chaptersContaining'
  | 'scenesContaining'
  | 'mentionCountInChapter'
  | 'mentionCountInScene'
  | 'itemsUsingType'
  | 'saveCustomType'
  | 'deleteCustomType'
>;

export function createWorldbuildingActions(ctx: WorldbuildingActionsContext): WorldbuildingActions {
  const {
    showInfo,
    showConfirm,
    bump,
    s,
    registry,
    mentionIndex,
    setSaveStatus,
    saveAll,
    scheduleWbSave,
    highlight,
    flushPendingHistoryCommit,
    activeChapterEditor,
    takeWbSnapshot,
    recordWbChange,
    recordWbItemChange,
    runWbBatch,
    projectName,
    resyncChapters,
    ctrl,
  } = ctx;

  const saveFolders = (): void => {
    s.hasUnsavedChangesSinceLastBackup = true;
    setSaveStatus("pending");
    void saveAll();
    bump();
  };

  // Nom deja pris par un autre dossier au meme endroit (casse ignoree).
  const folderNameTaken = (name: string, parentId: string | null, exceptId: string): boolean =>
    (s.projectData.wbFolders ?? []).some(
      (folder) => folder.id !== exceptId && (folder.parentId ?? null) === parentId &&
        folder.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );

  const insertFolder = (name: string, category: string, parentId: string | null): string | null => {
    const trimmed = name.trim().slice(0, 80);
    if (!trimmed || folderNameTaken(trimmed, parentId, "")) return null;
    const wbBefore = takeWbSnapshot();
    const id = createWbId("wbf");
    s.projectData.wbFolders = (s.projectData.wbFolders ?? []).concat([{ id, name: trimmed, category, parentId }]);
    recordWbChange("wbHistFolderCreate", wbBefore);
    saveFolders();
    return id;
  };

  // Meme relation (dans les deux sens si elle est symetrique).
  const relationTaken = (list: WbRelation[], exceptId: string, sourceId: string, targetId: string, typeId: string): boolean =>
    list.some((relation) => {
      if (relation.id === exceptId || relation.typeId !== typeId) return false;
      if (relation.sourceId === sourceId && relation.targetId === targetId) return true;
      return Boolean(registry.relationType(typeId)?.symmetric) && relation.sourceId === targetId && relation.targetId === sourceId;
    });

  // Le contenu du dossier est garde : il remonte d un niveau.
  const removeFolder = (folderId: string): void => {
    const wbBefore = takeWbSnapshot();
    const parent = (s.projectData.wbFolders ?? []).find((folder) => folder.id === folderId)?.parentId ?? null;
    s.projectData.wbFolders = (s.projectData.wbFolders ?? [])
      .filter((folder) => folder.id !== folderId)
      .map((folder) => (folder.parentId === folderId ? { ...folder, parentId: parent } : folder));
    Object.values(s.projectData.world).forEach((item) => {
      if (item.folderId === folderId) item.folderId = parent;
    });
    recordWbChange("wbHistFolderDelete", wbBefore);
    saveFolders();
  };

  return {
    wbBatch: runWbBatch,

    touchProject: saveFolders,

    async deleteWbEntries(itemIds, folderIds) {
      const items = itemIds.filter((id) => s.projectData.world[id]);
      const folders = (s.projectData.wbFolders ?? []).filter((folder) => folderIds.includes(folder.id));
      const total = items.length + folders.length;
      if (total === 0) return false;
      const name = items.length > 0 ? s.projectData.world[items[0]].name : folders[0].name;
      const question = total === 1 ? t('confirmDeleteItem', { name }) : t('wbConfirmDeleteMany', { count: total });
      const confirmed = await showConfirm(question + (folders.length > 0 ? ' ' + t('wbFolderDeleteText') : ''));
      if (!confirmed) return false;
      runWbBatch(items.length > 0 ? 'wbHistItemDelete' : 'wbHistFolderDelete', () => {
        folders.forEach((folder) => removeFolder(folder.id));
        // Deja confirme : la suppression est faite aussitot, avant la fin du groupe.
 items.forEach((id) => void ctrl.deleteItem(id, 'world', true));
      });
      return true;
    },

    // Le texte d une rubrique absente du nouveau type reste dans le projet.
    async setWbType(itemId, slug) {
      const item = s.projectData.world[itemId];
      if (!item || item.wbType === slug || !registry.hasCategory(slug)) return false;
      const next = registry.fieldsFor(slug);
      const labelKey = (type: string, field: Parameters<typeof wbFieldLabel>[2]): string => wbFieldLabel(registry, type, field).trim().toLocaleLowerCase();
      const content = { ...item.content };
      const hidden: string[] = [];
      registry.fieldsOf(item).forEach((field) => {
 const value = (item.content[field.key] ?? '').trim();
 if (!value || next.some((other) => other.key === field.key)) return;
 const twin = next.find((other) => labelKey(slug, other) === labelKey(item.wbType, field) && !(content[other.key] ?? '').trim());
        if (twin) content[twin.key] = item.content[field.key];
 else hidden.push(wbFieldLabel(registry, item.wbType, field));
      });
      if (hidden.length > 0) {
        const list = hidden.slice(0, 5).join(', ') + (hidden.length > 5 ? '\u2026' : '');
        if (!(await showConfirm(t('wbTypeChangeHidden', { type: registry.labelFor(slug), list })))) return false;
      }
      const current = s.projectData.world[itemId];
      if (!current) return false;
      const wbBefore = cloneWbData(current);
      current.wbType = slug;
      current.content = content;
      touchWbItem(current);
      recordWbItemChange('wbHistItemEdit', itemId, wbBefore);
      mentionIndex.refreshItem(itemId);
      s.wbColorVersion += 1;
      saveFolders();
      return true;
    },

    setWbDetailed(itemId, detailed) {
      const item = s.projectData.world[itemId];
      if (!item || Boolean(item.detailed) === detailed) return;
      const wbBefore = cloneWbData(item);
      if (detailed) item.detailed = true;
      else delete item.detailed;
      touchWbItem(item);
      recordWbItemChange('wbHistItemEdit', itemId, wbBefore);
      saveFolders();
    },

    otherProjectTypes() {
      return Object.entries(s.projects)
        .filter(([project, data]) => project !== projectName && Boolean(data))
        .flatMap(([project, data]) =>
          Object.entries((data.wbCategories ?? {}) as Record<string, WbCategoryDef>)
     // Une fiche de base jamais modifiee n apporte rien de plus.
     .filter(([, definition]) => Boolean(definition) && Array.isArray(definition.fields) && (!definition.builtin || definition.edited))
     .map(([slug, definition]) => ({ project, slug, definition: cloneWbData(definition) }))
 );
    },

    createWbFolder(name, category) {
      return insertFolder(name, category, null);
    },

    addWbFolder(name, parentId) {
      return insertFolder(name, "character", parentId);
    },

    // Deplace fiches et dossiers en une seule etape annulable.
    moveWbEntries(itemIds, folderIds, target) {
      const folders = s.projectData.wbFolders ?? [];
      if (target !== null && !folders.some((folder) => folder.id === target)) return;
      const items = itemIds.filter((id) => s.projectData.world[id] && (s.projectData.world[id]?.folderId ?? null) !== target);
      const above = wbFolderPath(folders, target).map((folder) => folder.id);
      const moved = folderIds.filter((id) => !above.includes(id) && folders.some((folder) => folder.id === id && (folder.parentId ?? null) !== target));
      if (items.length === 0 && moved.length === 0) return;
      const wbBefore = takeWbSnapshot();
      items.forEach((id) => {
        const item = s.projectData.world[id];
        if (!item) return;
        item.folderId = target;
        touchWbItem(item);
      });
      s.projectData.wbFolders = folders.map((folder) => (moved.includes(folder.id) ? { ...folder, parentId: target } : folder));
      recordWbChange("wbHistFolderMove", wbBefore);
      saveFolders();
    },

    renameWbFolder(folderId, name) {
      const trimmed = name.trim().slice(0, 80);
      const current = (s.projectData.wbFolders ?? []).find((folder) => folder.id === folderId);
      if (!current || !trimmed || folderNameTaken(trimmed, current.parentId ?? null, folderId)) return false;
      const wbBefore = takeWbSnapshot();
      s.projectData.wbFolders = (s.projectData.wbFolders ?? []).map((folder) =>
        folder.id === folderId ? { ...folder, name: trimmed } : folder
      );
      recordWbChange("wbHistFolderRename", wbBefore);
      saveFolders();
      return true;
    },

    deleteWbFolder: removeFolder,

    toggleWbFolder(folderId) {
      s.projectData.wbFolders = (s.projectData.wbFolders ?? []).map((folder) =>
        folder.id === folderId ? { ...folder, collapsed: !folder.collapsed } : folder
      );
      saveFolders();
    },

    setWbItemFolder(itemId, folderId) {
      const item = s.projectData.world[itemId];
      if (!item || item.folderId === folderId) return;
      const folder = (s.projectData.wbFolders ?? []).find((entry) => entry.id === folderId);
      if (folderId !== null && !folder) return;
      const wbBefore = takeWbSnapshot();
      item.folderId = folderId;
      touchWbItem(item);
      recordWbChange("wbHistFolderMove", wbBefore);
      saveFolders();
    },

    updateWbField(itemId, fieldKey, value) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      if (item.content[fieldKey] === value) {
        return;
      }

      const wbBefore = cloneWbData(item);

      item.content[fieldKey] = value;
      touchWbItem(item);

      recordWbItemChange('wbHistItemEdit', itemId, wbBefore, 'field:' + itemId + ':' + fieldKey);

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      scheduleWbSave();

      // Sans ce rafraîchissement, le champ (piloté par React) réaffiche
      // aussitôt l'ancienne valeur : la frappe semble ne rien faire.
      bump();
    },

    setWbIcon(itemId, icon) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      const wbBefore = cloneWbData(item);

      item.icon = icon;
      touchWbItem(item);

      recordWbItemChange('wbHistItemIcon', itemId, wbBefore);

      setSaveStatus('pending');

      void saveAll();
      bump();
    },

    setWbIconImage(itemId, image) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      const wbBefore = cloneWbData(item);

      if (image) { item.iconImage = image; } else { delete item.iconImage; }
      touchWbItem(item);

      recordWbItemChange('wbHistItemIcon', itemId, wbBefore);

      setSaveStatus('pending');

      void saveAll();
      bump();
    },

    // Lot I4 : portrait de la fiche (cartes, survol, export).
    setWbImage(itemId, image) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      const wbBefore = cloneWbData(item);

      if (image) { item.image = image; } else { delete item.image; }
      touchWbItem(item);

      recordWbItemChange("wbHistItemPortrait", itemId, wbBefore);

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus("pending");

      void saveAll();
      bump();
    },

    setWbColor(itemId, color) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      const wbBefore = cloneWbData(item);

      item.color = color;
      touchWbItem(item);

      recordWbItemChange('wbHistItemColor', itemId, wbBefore, 'color:' + itemId);

      s.wbColorVersion += 1;
      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      // Le selecteur envoie une couleur a chaque mouvement : un seul
      // enregistrement, quand la main s arrete.
      scheduleWbSave();
      bump();
    },

    setWbAliases(itemId, aliases) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return false;
      }

      const keyOf = (value: string): string =>
        value.normalize('NFC').trim().toLocaleLowerCase();

      // Nettoyage : sans vide, sans doublon, sans le nom de la fiche.
      const ownNameKey = keyOf(item.name);
      const seen = new Set<string>();
      const cleaned: string[] = [];

      aliases.forEach((raw) => {
        const alias = typeof raw === 'string' ? raw.trim() : '';
        const key = keyOf(alias);

        if (!alias || key === ownNameKey || seen.has(key)) {
          return;
        }

        seen.add(key);
        cleaned.push(alias);
      });

      // Un alias ne doit pas être le nom ou l'alias d'une autre fiche.
      for (const otherId of Object.keys(s.projectData.world)) {
        if (otherId === itemId) {
          continue;
        }

        const other = s.projectData.world[otherId];

        if (!other) {
          continue;
        }

        const otherKeys = new Set<string>([keyOf(other.name)]);

        if (Array.isArray(other.aliases)) {
          other.aliases.forEach((alias) => otherKeys.add(keyOf(alias)));
        }

        const conflict = cleaned.find((alias) => otherKeys.has(keyOf(alias)));

        if (conflict) {
          showInfo(
            t('wbAliasConflict', { alias: conflict, name: other.name })
          );
          return false;
        }
      }

      const previous = Array.isArray(item.aliases) ? item.aliases : [];

      const unchanged =
        previous.length === cleaned.length &&
        previous.every((alias, index) => alias === cleaned[index]);

      if (unchanged) {
        return true;
      }

      const wbBefore = cloneWbData(item);

      item.aliases = cleaned;

      recordWbItemChange('wbHistItemAliases', itemId, wbBefore);
      touchWbItem(item);

      mentionIndex.refreshItem(itemId);
      registry.bumpVersion();

      // Chapitre ouvert : les nouveaux alias sont surlignés tout de suite,
      // et les mentions d'un alias retiré redeviennent du texte simple.
      const open = activeChapterEditor();

      if (open) {
        flushPendingHistoryCommit();
        highlight();
        s.projectData.chapters[open.name] = open.editor.innerHTML;
        resyncChapters([], open.name);
      }

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      void saveAll();
      bump();

      return true;
    },

    // Lot W4 : relation creee depuis la fiche. Renvoie null, ou la raison du refus.
    addWbRelation(sourceId, targetId, typeId, note = '') {
      if (!sourceId || !targetId || !typeId) {
        return 'missing';
      }

      if (sourceId === targetId) {
        return 'same';
      }

      if (!s.projectData.world[sourceId] || !s.projectData.world[targetId]) {
        return 'missing';
      }

      const type = registry.relationType(typeId);

      if (!type) {
        return 'missing';
      }

      const existing: WbRelation[] = Array.isArray(s.projectData.wbRelations) ? s.projectData.wbRelations : [];
      if (relationTaken(existing, '', sourceId, targetId, typeId)) {
        return 'duplicate';
      }

      const wbBefore = takeWbSnapshot();

      s.projectData.wbRelations = existing.concat([{ id: createWbId('wbr'), sourceId, targetId, typeId, ...(note.trim() ? { note: note.trim() } : {}) }]);

      recordWbChange('wbHistRelCreate', wbBefore);

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      void saveAll();
      bump();

      return null;
    },

    updateWbRelation(relationId, next) {
      const existing: WbRelation[] = Array.isArray(s.projectData.wbRelations) ? s.projectData.wbRelations : [];
      const { sourceId, targetId, typeId } = next;
      if (!existing.some((relation) => relation.id === relationId) || !registry.relationType(typeId)) return 'missing';
      if (!s.projectData.world[sourceId] || !s.projectData.world[targetId]) return 'missing';
      if (sourceId === targetId) return 'same';
      if (relationTaken(existing, relationId, sourceId, targetId, typeId)) return 'duplicate';
      const wbBefore = takeWbSnapshot();
      s.projectData.wbRelations = existing.map((relation) => {
 if (relation.id !== relationId) return relation;
        const updated: WbRelation = { ...relation, sourceId, targetId, typeId };
 if (next.note.trim()) updated.note = next.note.trim();
        else delete updated.note;
        return updated;
      });
      recordWbChange('wbHistRelEdit', wbBefore);
      saveFolders();
      return null;
    },

    // Carte (1.8) : l image n entre pas dans l historique (trop lourde).
    setWbMapImage(image) {
      const before = s.projectData.wbMapImage;
      if (before === image) return;
      const apply = (value: string | undefined): void => {
        if (value) { s.projectData.wbMapImage = value; } else { delete s.projectData.wbMapImage; }
        s.hasUnsavedChangesSinceLastBackup = true;
        setSaveStatus("pending");
        void saveAll();
        bump();
      };
      apply(image);
      pushWbHistory({ tab: "map", labelKey: "wbHistMapImage", undo: () => apply(before), redo: () => apply(image) });
    },

    setWbPin(itemId, point) {
      if (!s.projectData.world[itemId]) return;
      const wbBefore = takeWbSnapshot();
      const pins = { ...(s.projectData.wbMapPins ?? {}) };
      if (point) { pins[itemId] = point; } else { delete pins[itemId]; }
      s.projectData.wbMapPins = pins;
      recordWbChange("wbHistRelMoveNode", wbBefore);
      s.hasUnsavedChangesSinceLastBackup = true;
      setSaveStatus("pending");
      void saveAll();
      bump();
    },

    // Lot W4 : relation retiree depuis la fiche (annulable avec Ctrl+Z).
    removeWbRelation(relationId) {
      const existing: WbRelation[] = Array.isArray(s.projectData.wbRelations) ? s.projectData.wbRelations : [];

      if (!existing.some((relation) => relation.id === relationId)) {
        return;
      }

      const wbBefore = takeWbSnapshot();

      s.projectData.wbRelations = existing.filter((relation) => relation.id !== relationId);

      recordWbChange('wbHistRelDelete', wbBefore);

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      void saveAll();
      bump();
    },

    /**
     * Mode lecture d'une fiche.
     *
     * - Avec un identifiant (panneau latéral, ou fiche affichée dans un
     *   onglet) : c'est cette fiche qui bascule.
     * - Sans identifiant (barre d'outils, raccourci) : la fiche de l'onglet
     *   actif, comme avant.
     */
    toggleReadMode(itemId) {
      const targetId =
        itemId ?? (s.activeType === 'world' ? s.activeTab : null);

      if (!targetId) {
        return;
      }

      const item = s.projectData.world[targetId];

      if (!item) {
        return;
      }

      item.readMode = !item.readMode;

      scheduleWbSave();
      bump();
    },

    setWbStates(itemId, states) {
      const item = s.projectData.world[itemId];
      if (!item) return;
      const wbBefore = cloneWbData(item);
      if (states.length > 0) item.states = states;
      else delete item.states;
      touchWbItem(item);
      recordWbItemChange("wbHistItemEdit", itemId, wbBefore);
      s.hasUnsavedChangesSinceLastBackup = true;
      setSaveStatus("pending");
      void saveAll();
      bump();
    },

    setWbTags(itemId, tags) {
      const item = s.projectData.world[itemId];

      if (!item) {
        return;
      }

      // Nettoyage : sans vide ni doublon (casse ignoree), 60 caracteres et 100 etiquettes au plus.
      const seen = new Set<string>();
      const cleaned: string[] = [];

      tags.forEach((raw) => {
        const tag = typeof raw === 'string' ? raw.trim().slice(0, 60) : '';
        const key = tag.normalize('NFC').toLocaleLowerCase();

        if (!tag || seen.has(key) || cleaned.length >= 100) {
          return;
        }

        seen.add(key);
        cleaned.push(tag);
      });

      const previous = Array.isArray(item.tags) ? item.tags : [];
      const unchanged =
        previous.length === cleaned.length &&
        previous.every((tag, index) => tag === cleaned[index]);

      if (unchanged) {
        return;
      }

      const wbBefore = cloneWbData(item);

      item.tags = cleaned;
      touchWbItem(item);

      recordWbItemChange('wbHistItemTags', itemId, wbBefore);

      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      void saveAll();
      bump();
    },

    chaptersContaining(itemId) {
      return mentionIndex.chaptersContaining(itemId);
    },

    scenesContaining(itemId) {
      if (!isScreenplayData(s.projectData)) {
        return [];
      }

      const screenplay = s.projectData.screenplay;
      const sceneIds = mentionIndex.scenesContaining(
        itemId,
        screenplay.scenes
      );

      return sceneIds.flatMap((sceneId) => {
        const index = screenplay.scenes.findIndex(
          (scene) => scene.id === sceneId
        );

        if (index < 0) {
          return [];
        }

        const title = getSceneDisplayTitle(
          screenplay.scenes[index],
          index,
          screenplay.settings.conventionLanguage
        );

        return [{ id: sceneId, title }];
      });
    },

    mentionCountInChapter(itemId, chapterName) {
      return mentionIndex.countInChapter(itemId, chapterName);
    },

    mentionCountInScene(itemId, sceneId) {
      if (!isScreenplayData(s.projectData)) {
        return 0;
      }

      const scene = s.projectData.screenplay.scenes.find((entry) => entry.id === sceneId);

      return scene ? mentionIndex.countInScene(itemId, scene) : 0;
    },

    itemsUsingType(slug) {
      return Object.keys(s.projectData.world).filter(
        (itemId) => s.projectData.world[itemId].wbType === slug
      );
    },

    saveCustomType(slug, definition) {
      const categories = registry.cloneCategoryDefinitions();

      let finalSlug = slug;

      if (!finalSlug) {
        const baseSlug = `custom_${slugify(definition.label, 'type')}`;

        finalSlug = baseSlug;

        let index = 2;

        while (categories[finalSlug]) {
          finalSlug = `${baseSlug}_${index}`;
          index += 1;
        }
      }

      const previous = categories[finalSlug];

      categories[finalSlug] = previous
        ? { ...previous, ...definition, builtin: previous.builtin }
        : { ...definition };

      const wbBefore = takeWbSnapshot();

      s.projectData.wbCategories = categories;

      recordWbChange(previous ? 'wbHistCategoryEdit' : 'wbHistCategoryCreate', wbBefore);

      registry.bumpVersion();

      // L'icône ou la couleur de la catégorie a pu changer.
      s.wbColorVersion += 1;

      setSaveStatus('pending');

      void saveAll();
      bump();

      return finalSlug;
    },

    async deleteCustomType(slug) {
      const label = registry.labelFor(slug);
      const usedBy = ctrl.itemsUsingType(slug);

      if (usedBy.length > 0) {
        showInfo(
          t('customTypeDeleteBlocked', {
            count: usedBy.length,
            label
          }),
          usedBy.map((itemId) => {
            const item = s.projectData.world[itemId];

            return {
              label: `${registry.iconFor(item)} ${item.name}`,
              onClick: () => {
                ctrl.openItem(itemId, 'world');
              }
            };
          })
        );

        return;
      }

      const confirmed = await showConfirm(
        t('customTypeConfirmDelete', { label })
      );

      if (!confirmed) {
        return;
      }

      const categories = registry.cloneCategoryDefinitions();

      delete categories[slug];

      const wbBefore = takeWbSnapshot();

      s.projectData.wbCategories = categories;

      recordWbChange('wbHistCategoryDelete', wbBefore);

      registry.bumpVersion();

      setSaveStatus('pending');

      bump();

      await saveAll();
    },
  };
}
