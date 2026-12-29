import { renameWbStateChapter } from "../../../../shared/wb-states";
import { renameWbAlertChapter } from "../../../../shared/wb-alerts";
// Actions sur les éléments du projet : chapitres, scènes du scénario,
// fiches du Worldbuilding et ordre de la barre latérale.
// Code déplacé tel quel depuis useEditorController.ts (étape 4c-8 du découpage).
// Les valeurs du hook arrivent par le contexte ; les appels ctrl.xxx passent par des relais.

import type { ProjectData, ScreenplayScene } from '../../../../shared/types';
import { renameTypoIgnoredChapter } from '../../../../shared/typography-project';
import { t } from '../../../i18n';
import type { EditHistory } from '../../../lib/edit-history';
import {
  removeMentionsAcrossChapters,
  removeMentionsIn,
  renameMentionsIn,
  renameWorldMentionsAcrossChapters,
} from '../../../lib/highlight';
import { transformScenesHtml } from '../../../lib/mention-index';
import type { MentionIndex } from '../../../lib/mention-index';
import { invalidateProjectWordCache } from '../../../lib/project-word-cache';
import {
  captureChapter,
  chapterOrder,
  isHtmlBlank,
  removeSceneItem,
  sceneOrder,
  type ChapterStore,
  type ProjectHistory,
  type ProjectHistoryDirection,
  type ProjectHistoryResult,
  type ProjectHistoryTarget,
  type SceneAccess,
} from '../../../lib/project-history';
import { createScreenplayScene, getSceneDisplayTitle } from '../../../lib/screenplay';
import { withPreservedSelection } from '../../../lib/selection';
import type { WbHistoryEntry } from '../../../lib/wb-history';
import { createWbItemRecord, findWbItemByName } from '../../../lib/wb-migration';
import type { WbRegistry } from '../../../lib/wb-registry';
import { detachWbItem, isScreenplayData, touchWbItem } from './utils';
import type {
  EditorController,
  EditorControllerDeps,
  MutableState,
  PendingHistoryCommit,
} from './types';

export interface ItemActionsContext {
  projectName: EditorControllerDeps['projectName'];
  showInfo: EditorControllerDeps['showInfo'];
  showConfirm: EditorControllerDeps['showConfirm'];
  bump: () => void;
  s: MutableState;
  historyTimerRef: { current: ReturnType<typeof setTimeout> | null };
  pendingHistoryRef: { current: PendingHistoryCommit | null };
  history: EditHistory;
  registry: WbRegistry;
  mentionIndex: MentionIndex;
  setSaveStatus: (state: 'saved' | 'pending' | 'error') => void;
  updateUndoRedo: () => void;
  updateStats: () => void;
  // Compteur de mots regroupe pendant la frappe (lot E3).
  scheduleTypingStats: () => void;
  cancelPendingChapterSave: (chapterName: string) => void;
  saveAll: () => Promise<void>;
  scheduleScreenplaySave: () => void;
  highlight: () => boolean;
  flushPendingHistoryCommit: () => void;
  activeChapterEditor: () => { name: string; editor: HTMLElement } | null;
  takeWbSnapshot: () => Record<string, unknown>;
  renameWbMentionsEverywhere: (key: string, fromName: string, toName: string) => void;
  recordWbChange: (
    labelKey: WbHistoryEntry['labelKey'],
    before: Record<string, unknown>,
    extras?: { undoExtra?: () => void; redoExtra?: () => void },
  ) => void;
  resyncChapters: (changedChapters: string[], openChapter: string | null) => void;
  /** Historique des actions de projet (chapitres et scènes). */
  projectHistory: ProjectHistory;
  ctrl: Pick<EditorController, 'deleteItem' | 'openItem' | 'renameScene' | 'reorderSidebar'>;
}

export type ItemActions = Pick<
  EditorController,
  | 'createChapter'
  | 'createScene'
  | 'updateScreenplay'
  | 'renameScene'
  | 'deleteScene'
  | 'reorderScenes'
  | 'createWbItem'
  | 'duplicateWbItem'
  | 'deleteItem'
  | 'renameItem'
  | 'reorderSidebar'
  | 'undoProjectAction'
  | 'redoProjectAction'
  | 'projectHistoryTick'
>;

/** Scènes créées par l'application et jamais modifiées depuis (même objet). */
const untouchedScenes = new WeakSet<ScreenplayScene>();

export function createItemActions(ctx: ItemActionsContext): ItemActions {
  const {
    projectName,
    showInfo,
    showConfirm,
    bump,
    s,
    historyTimerRef,
    pendingHistoryRef,
    history,
    registry,
    mentionIndex,
    setSaveStatus,
    updateUndoRedo,
    updateStats,
    scheduleTypingStats,
    cancelPendingChapterSave,
    saveAll,
    scheduleScreenplaySave,
    highlight,
    flushPendingHistoryCommit,
    activeChapterEditor,
    takeWbSnapshot,
    renameWbMentionsEverywhere,
    recordWbChange,
    resyncChapters,
    projectHistory,
    ctrl,
  } = ctx;

  // ----- Historique des actions de projet (chapitres) -----

  /** Les chapitres du projet, vus par l'historique des actions. */
  function chapterStore(): ChapterStore {
    return s.projectData as unknown as ChapterStore;
  }

  function sameOrder(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((name, i) => name === b[i]);
  }

  // ----- Historique des actions de projet (scènes) -----

  /** Les scènes du scénario (liste vide pour un roman). */
  function screenplayScenes(): ScreenplayScene[] {
    return isScreenplayData(s.projectData) ? s.projectData.screenplay.scenes : [];
  }

  function conventionLanguage(): 'fr' | 'en' {
    return isScreenplayData(s.projectData)
      ? s.projectData.screenplay.settings.conventionLanguage
      : 'fr';
  }

  /** Scène vide qui remplace la dernière scène supprimée. */
  function createReplacementScene(): ScreenplayScene {
    const scene = createScreenplayScene({
      interiorExterior: 'INT.',
      time: conventionLanguage() === 'en' ? 'DAY' : 'JOUR'
    });

    untouchedScenes.add(scene);

    return scene;
  }

  /** Vrai si la scène n'a ni titre de travail, ni lieu, ni texte. */
  function isSceneBlank(scene: ScreenplayScene): boolean {
    if ((scene.workingTitle || '').trim()) {
      return false;
    }

    const heading = scene.heading;

    if (heading && heading.mode === 'free') {
      if (!isHtmlBlank(heading.html)) {
        return false;
      }
    } else if (
      heading &&
      ((heading.location || '').trim() || (heading.customInteriorExterior || '').trim())
    ) {
      return false;
    }

    return (scene.elements || []).every((element) => isHtmlBlank(element.html));
  }

  /** Les scènes, vues par l'historique des actions. */
  function sceneAccess(): SceneAccess<ScreenplayScene> {
    return {
      get: () => screenplayScenes(),
      set: (scenes) => {
        if (!isScreenplayData(s.projectData)) {
          return;
        }

        s.projectData.screenplay = {
          ...s.projectData.screenplay,
          scenes
        };
      },
      isPristine: (scene) => untouchedScenes.has(scene) || isSceneBlank(scene),
      makeReplacement: () => createReplacementScene(),
    };
  }

  /** Nom de la scène tel qu'il est affiché dans la barre latérale. */
  function sceneLabel(id: string): string {
    const scenes = screenplayScenes();
    const index = scenes.findIndex((scene) => scene.id === id);
    const scene = index >= 0 ? scenes[index] : undefined;

    return scene ? getSceneDisplayTitle(scene, index, conventionLanguage()) : '';
  }

  /** Ferme les onglets des scènes disparues et garde une scène affichée. */
  function syncSceneTabs(activeIndexBefore: number): void {
    const scenes = screenplayScenes();
    const ids = new Set(scenes.map((scene) => scene.id));

    s.openTabs = s.openTabs.filter(
      (tab) => tab.type !== 'scene' || ids.has(tab.name)
    );

    if (s.activeType !== 'scene' || (s.activeTab !== null && ids.has(s.activeTab))) {
      return;
    }

    if (scenes.length === 0) {
      s.activeTab = null;
      return;
    }

    const next = scenes[Math.max(0, Math.min(activeIndexBefore, scenes.length - 1))];

    s.activeTab = next.id;
    s.activeType = 'scene';

    if (!s.openTabs.some((tab) => tab.type === 'scene' && tab.name === next.id)) {
      s.openTabs = [...s.openTabs, { name: next.id, type: 'scene' }];
    }
  }

  /** Oublie l'instantané d'historique de frappe en attente pour ce chapitre. */
  function dropPendingHistory(name: string): void {
    if (pendingHistoryRef.current?.name !== name) {
      return;
    }

    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }

    pendingHistoryRef.current = null;
  }

  /** Ferme l'onglet d'un chapitre retiré ; s'il était affiché, le précédent prend sa place. */
  function closeChapterTab(name: string): void {
    const wasActive = s.activeTab === name && s.activeType === 'chapter';

    if (wasActive) {
      s.activeTab = null;
    }

    const index = s.openTabs.findIndex(
      (tab) => tab.name === name && tab.type === 'chapter'
    );

    if (index === -1) {
      return;
    }

    const nextTabs = s.openTabs.slice();
    nextTabs.splice(index, 1);

    s.openTabs = nextTabs;

    if (wasActive && nextTabs.length > 0) {
      const next = nextTabs[Math.max(0, index - 1)];

      s.activeTab = next.name;
      s.activeType = next.type;
    }
  }

  /**
   * Annule ou rétablit la dernière action de projet. Si l'action demande
   * une confirmation ou ne peut pas être défaite, rien n'est modifié :
   * le résultat est simplement renvoyé.
   */
  function runProjectHistory(
    direction: ProjectHistoryDirection,
    confirmed: boolean
  ): ProjectHistoryResult {
    const novel = !isScreenplayData(s.projectData);

    if (novel && projectHistory.peek(direction)) {
      // Le texte affiché passe d'abord dans les données.
      flushPendingHistoryCommit();

      const open = activeChapterEditor();

      if (open && s.projectData.chapters[open.name] !== undefined) {
        s.projectData.chapters[open.name] = open.editor.innerHTML;
      }
    }

    const activeSceneIndex =
      s.activeType === 'scene'
        ? screenplayScenes().findIndex((scene) => scene.id === s.activeTab)
        : -1;

    const target: ProjectHistoryTarget<ScreenplayScene> = {
      chapters: novel ? chapterStore() : null,
      scenes: novel ? null : sceneAccess(),
    };

    const result =
      direction === 'undo'
        ? projectHistory.undo(target, confirmed)
        : projectHistory.redo(target, confirmed);

    const entry = result.entry;

    if (result.status !== 'ok' || !entry) {
      return result;
    }

    const undo = direction === 'undo';
    let reopen: { name: string; type: 'chapter' | 'scene' } | null = null;

    switch (entry.kind) {
      case 'chapter-delete':
      case 'chapter-create': {
        const restored = (entry.kind === 'chapter-delete') === undo;

        cancelPendingChapterSave(entry.name);
        dropPendingHistory(entry.name);
        // L'historique de frappe de ce chapitre repart de zéro.
        history.remove(entry.name);

        if (restored) {
          mentionIndex.rebuildChapterOrder();
          mentionIndex.rebuildAll();
          reopen = { name: entry.name, type: 'chapter' };
        } else {
          mentionIndex.removeChapter(entry.name);
          closeChapterTab(entry.name);
        }
        break;
      }

      case 'chapter-rename': {
        const from = undo ? entry.to : entry.from;
        const to = undo ? entry.from : entry.to;

        cancelPendingChapterSave(from);
        dropPendingHistory(from);
        history.rename(from, to);
        mentionIndex.renameChapter(from, to);
        // Lot W6 : la frise suit le chapitre renomme (annuler et retablir).
        if (Array.isArray(s.projectData.wbTimeline)) {
          s.projectData.wbTimeline = s.projectData.wbTimeline.map((event) =>
            event.chapterNames.includes(from)
              ? { ...event, chapterNames: event.chapterNames.map((name) => (name === from ? to : name)) }
              : event
          );
        }
        if (s.projectData.typography) {
          s.projectData.typography = renameTypoIgnoredChapter(s.projectData.typography, from, to);
        }

        s.openTabs = s.openTabs.map((tab) =>
          tab.name === from && tab.type === 'chapter'
            ? { ...tab, name: to }
            : tab
        );

        if (s.activeTab === from && s.activeType === 'chapter') {
          s.activeTab = to;
        }
        break;
      }

      case 'chapter-reorder':
        mentionIndex.rebuildChapterOrder();
        break;

      case 'chapter-text': {
        const shown = activeChapterEditor();

        for (const change of entry.changes) {
          const previous = undo ? change.after : change.before;
          const current = s.projectData.chapters[change.name];

          if (typeof current !== 'string') {
            continue;
          }

          cancelPendingChapterSave(change.name);
          dropPendingHistory(change.name);
          history.sync(change.name, previous);

          let finalHtml = current;

          if (shown && shown.name === change.name) {
            shown.editor.innerHTML = current;
            highlight();
            finalHtml = shown.editor.innerHTML;
            s.projectData.chapters[change.name] = finalHtml;
          }

          history.commit(change.name, finalHtml);
        }

        mentionIndex.rebuildAll();
        break;
      }

      case 'comment-delete': {
        // Le chapitre affiche reprend le texte remis en place (marquage du passage).
        const shown = activeChapterEditor();
        const html = s.projectData.chapters[entry.chapter];

        if (typeof html === 'string' && shown && shown.name === entry.chapter && shown.editor.innerHTML !== html) {
          cancelPendingChapterSave(entry.chapter);
          dropPendingHistory(entry.chapter);
          shown.editor.innerHTML = html;
          highlight();
          const finalHtml = shown.editor.innerHTML;
          s.projectData.chapters[entry.chapter] = finalHtml;
          history.resyncOnly(entry.chapter, finalHtml);
        }
        break;
      }
      case 'scene-delete':
      case 'scene-create': {
        const restored = (entry.kind === 'scene-delete') === undo;

        syncSceneTabs(activeSceneIndex);

        if (restored) {
          reopen = { name: entry.id, type: 'scene' };
        }
        break;
      }

      case 'scene-rename':
      case 'scene-reorder':
        break;

      default:
        break;
    }

    if (novel) {
      invalidateProjectWordCache(s.projectData);
    }

    s.projects[projectName] = s.projectData;
    s.hasUnsavedChangesSinceLastBackup = true;

    setSaveStatus('pending');
    updateStats();
    updateUndoRedo();
    bump();

    void saveAll();

    if (reopen) {
      ctrl.openItem(reopen.name, reopen.type);
    }

    return result;
  }

  return {
    createChapter(name) {
      if (isScreenplayData(s.projectData)) {
        return false;
      }

      const trimmed = name.trim();

      if (!trimmed || s.projectData.chapters[trimmed] !== undefined) {
        return false;
      }

      s.projectData.chapters[trimmed] = '';

      projectHistory.record({ kind: 'chapter-create', name: trimmed, snap: null });

      mentionIndex.rebuildChapterOrder();

      setSaveStatus('pending');

      void saveAll();

      ctrl.openItem(trimmed, 'chapter');

      return true;
    },

    createScene(options = {}) {
      if (!isScreenplayData(s.projectData)) {
        return null;
      }

      const scene = createScreenplayScene(options);

      s.projectData.screenplay = {
        ...s.projectData.screenplay,
        scenes: [...s.projectData.screenplay.scenes, scene]
      };

      untouchedScenes.add(scene);

      projectHistory.record({
        kind: 'scene-create',
        id: scene.id,
        label: sceneLabel(scene.id),
        snap: null,
        replacementId: null,
      });

      s.projects[projectName] = s.projectData;
      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      ctrl.openItem(scene.id, 'scene');

      bump();

      void saveAll();

      return scene.id;
    },

    updateScreenplay(screenplay) {
      if (s.projectData.projectType !== 'screenplay') {
        return;
      }

      s.projectData.screenplay = screenplay;
      s.projects[projectName] = s.projectData;
      s.hasUnsavedChangesSinceLastBackup = true;

      setSaveStatus('pending');

      // Compteur de mots regroupe pendant la frappe (lot E3).
      scheduleTypingStats();
      scheduleScreenplaySave();

      bump();
    },

    renameScene(sceneId, workingTitle) {
      if (!isScreenplayData(s.projectData)) {
        return false;
      }

      const existing = s.projectData.screenplay.scenes.find(
        (scene) => scene.id === sceneId
      );

      if (!existing) {
        return false;
      }

      const previousTitle = existing.workingTitle || '';
      const nextTitle = workingTitle.trim();

      s.projectData.screenplay = {
        ...s.projectData.screenplay,
        scenes: s.projectData.screenplay.scenes.map((scene) =>
          scene.id === sceneId
            ? { ...scene, workingTitle: nextTitle }
            : scene
        )
      };

      if (previousTitle !== nextTitle) {
        projectHistory.record({ kind: 'scene-rename', id: sceneId, from: previousTitle, to: nextTitle });
      }

      s.projects[projectName] = s.projectData;

      setSaveStatus('pending');

      bump();

      void saveAll();

      return true;
    },

    async deleteScene(sceneId) {
      await ctrl.deleteItem(sceneId, 'scene');
    },

    reorderScenes(sceneIds) {
      ctrl.reorderSidebar('scene', sceneIds);
    },

    createWbItem(name, type, open = true, folderId = null) {
      const trimmed = name.trim();

      if (!trimmed) {
        return null;
      }

      if (findWbItemByName(s.projectData.world, trimmed)) {
        return null;
      }

      const item = createWbItemRecord(
        trimmed,
        type,
        registry.cloneCategoryDefinitions()[type] ?? { ...registry.categoryFor(type), builtin: undefined }
      );

      if (folderId) item.folderId = folderId;

      const wbBefore = takeWbSnapshot();

      s.projectData.world[item.id] = item;

      recordWbChange('wbHistItemCreate', wbBefore);

      mentionIndex.refreshItem(item.id);
      registry.bumpVersion();

      setSaveStatus('pending');

      void saveAll();

      if (open) ctrl.openItem(item.id, 'world');
      else bump();

      return item.id;
    },

    // Lot I2 : copie d une fiche, placee juste apres l originale. Les alias ne
    // sont pas copies : ils designeraient deux fiches dans le texte. Ctrl+Z l annule.
    duplicateWbItem(itemId) {
      const source = s.projectData.world[itemId];

      if (!source) {
        return null;
      }

      const base = t("wbCopyName", { name: source.name });
      let copyName = base;
      let index = 2;

      while (findWbItemByName(s.projectData.world, copyName)) {
        copyName = base + " " + index;
        index += 1;
      }

      const copy = createWbItemRecord(copyName, source.wbType, undefined);
      copy.content = { ...source.content };
      copy.tags = Array.isArray(source.tags) ? source.tags.slice() : [];
      copy.folderId = source.folderId;
      if (source.icon) copy.icon = source.icon;
      if (source.iconImage) copy.iconImage = source.iconImage;
      if (source.image) copy.image = source.image;
      if (source.color) copy.color = source.color;
      if (source.detailed) copy.detailed = true;
      if (source.states) copy.states = source.states.map((state) => ({ ...state }));

      const wbBefore = takeWbSnapshot();
      const nextWorld: ProjectData["world"] = {};

      Object.keys(s.projectData.world).forEach((key) => {
        nextWorld[key] = s.projectData.world[key];
        if (key === itemId) {
          nextWorld[copy.id] = copy;
        }
      });

      s.projectData.world = nextWorld;

      recordWbChange("wbHistItemCreate", wbBefore);

      mentionIndex.refreshItem(copy.id);
      registry.bumpVersion();

      s.hasUnsavedChangesSinceLastBackup = true;
      setSaveStatus("pending");

      void saveAll();
      bump();

      return copy.id;
    },

    async deleteItem(key, type, confirmed = false) {
      let displayName = key;

      if (type === 'world') {
        const item = s.projectData.world[key];

        if (!item) {
          return;
        }

        displayName = item.name;
      } else if (type === 'scene' && isScreenplayData(s.projectData)) {
        const sceneIndex = s.projectData.screenplay.scenes.findIndex(
          (scene) => scene.id === key
        );

        const scene = s.projectData.screenplay.scenes[sceneIndex];

        if (scene) {
          displayName = getSceneDisplayTitle(
            scene,
            sceneIndex,
            s.projectData.screenplay.settings.conventionLanguage
          );
        }
      }

      if (!confirmed && !(await showConfirm(t('confirmDeleteItem', { name: displayName })))) {
        return;
      }

      if (type === 'scene') {
        if (!isScreenplayData(s.projectData)) {
          return;
        }

        const currentScenes = s.projectData.screenplay.scenes;

        const sceneIndex = currentScenes.findIndex(
          (scene) => scene.id === key
        );

        if (sceneIndex < 0) {
          return;
        }

        const label = sceneLabel(key);
        const removed = removeSceneItem(currentScenes, key);

        if (!removed) {
          return;
        }

        let nextScenes = removed.scenes;
        let replacementId: string | null = null;

        if (nextScenes.length === 0) {
          const replacementScene = createReplacementScene();

          nextScenes = [replacementScene];
          replacementId = replacementScene.id;
        }

        s.projectData.screenplay = {
          ...s.projectData.screenplay,
          scenes: nextScenes
        };

        projectHistory.record({
          kind: 'scene-delete',
          id: key,
          label,
          snap: removed.snap,
          replacementId,
        });

        s.openTabs = s.openTabs.filter(
          (tab) => !(tab.type === 'scene' && tab.name === key)
        );

        if (s.activeType === 'scene' && s.activeTab === key) {
          const nextScene =
            nextScenes[Math.min(sceneIndex, nextScenes.length - 1)];

          s.activeTab = nextScene.id;
          s.activeType = 'scene';

          if (
            !s.openTabs.some(
              (tab) => tab.type === 'scene' && tab.name === nextScene.id
            )
          ) {
            s.openTabs = [...s.openTabs, { name: nextScene.id, type: 'scene' }];
          }
        }

        setSaveStatus('pending');

        updateStats();
        bump();

        await saveAll();
        return;
      }

      if (type === 'chapter') {
        // Photo du chapitre avant suppression (avec le texte affiché), pour l'annulation.
        const shown = activeChapterEditor();
        let snap = captureChapter(chapterStore(), key);

        if (snap && shown && shown.name === key) {
          snap = { ...snap, html: shown.editor.innerHTML };
        }

        if (s.activeTab === key && s.activeType === 'chapter') {
          s.activeTab = null;
        }

        cancelPendingChapterSave(key);

        if (pendingHistoryRef.current?.name === key) {
          if (historyTimerRef.current) {
            clearTimeout(historyTimerRef.current);
            historyTimerRef.current = null;
          }

          pendingHistoryRef.current = null;
        }

        delete s.projectData.chapters[key];

        history.remove(key);
        if (s.projectData.chapterMeta) delete s.projectData.chapterMeta[key];
        if (s.projectData.chapterNotes) delete s.projectData.chapterNotes[key];
        if (s.projectData.chapterComments) delete s.projectData.chapterComments[key];
 if (s.projectData.chapterVersions) delete s.projectData.chapterVersions[key];
        mentionIndex.removeChapter(key);

        if (snap) {
          projectHistory.record({ kind: 'chapter-delete', name: key, snap });
        }
      } else {
        const wbBefore = takeWbSnapshot();

        // Fiche : les mentions deviennent du texte simple partout.
        flushPendingHistoryCommit();

        const open = activeChapterEditor();

        if (open) {
          s.projectData.chapters[open.name] = open.editor.innerHTML;
        }

        if (s.activeTab === key && s.activeType === 'world') {
          s.activeTab = null;
        }

        delete s.projectData.world[key];

        detachWbItem(s.projectData, key);

        recordWbChange('wbHistItemDelete', wbBefore);

        const changedChapters = removeMentionsAcrossChapters(
          s.projectData,
          key
        );

        if (open) {
          withPreservedSelection(open.editor, () => {
            removeMentionsIn(open.editor, key);
          });

          s.projectData.chapters[open.name] = open.editor.innerHTML;
        }

        resyncChapters(changedChapters, open?.name ?? null);

        // Les mentions de la fiche deviennent du texte simple dans les scènes.
        if (isScreenplayData(s.projectData)) {
          const nextScenes = transformScenesHtml(
            s.projectData.screenplay.scenes,
            (container) => removeMentionsIn(container, key)
          );

          if (nextScenes) {
            s.projectData.screenplay = {
              ...s.projectData.screenplay,
              scenes: nextScenes
            };
            s.projects[projectName] = s.projectData;
            scheduleScreenplaySave();
          }
        }
        mentionIndex.removeItem(key);
        registry.bumpVersion();
      }

      const index = s.openTabs.findIndex(
        (tab) => tab.name === key && tab.type === type
      );

      if (index !== -1) {
        const nextTabs = s.openTabs.slice();
        nextTabs.splice(index, 1);

        s.openTabs = nextTabs;

        if (!s.activeTab && nextTabs.length > 0) {
          const next = nextTabs[Math.max(0, index - 1)];

          s.activeTab = next.name;
          s.activeType = next.type;
        }
      }

      setSaveStatus('pending');

      updateStats();
      updateUndoRedo();
      bump();

      await saveAll();
    },

    async renameItem(key, newName, type) {
      if (type === 'scene') {
        return ctrl.renameScene(key, newName);
      }

      const trimmed = newName.trim();

      if (!trimmed) {
        return false;
      }

      if (type === 'chapter') {
        if (trimmed === key) {
          return false;
        }

        if (s.projectData.chapters[trimmed] !== undefined) {
          showInfo(t('alreadyExists'));
          return false;
        }

        cancelPendingChapterSave(key);
        flushPendingHistoryCommit();

        const nextChapters: Record<string, string> = {};

        Object.keys(s.projectData.chapters).forEach((chapterKey) => {
          if (chapterKey === key) {
            nextChapters[trimmed] = s.projectData.chapters[key];
          } else {
            nextChapters[chapterKey] = s.projectData.chapters[chapterKey];
          }
        });

        s.projectData.chapters = nextChapters;

        history.rename(key, trimmed);
        if (s.projectData.chapterMeta && key !== trimmed && Object.prototype.hasOwnProperty.call(s.projectData.chapterMeta, key)) {
          s.projectData.chapterMeta[trimmed] = s.projectData.chapterMeta[key];
          delete s.projectData.chapterMeta[key];
        }
        if (s.projectData.chapterNotes && key !== trimmed && Object.prototype.hasOwnProperty.call(s.projectData.chapterNotes, key)) {
          s.projectData.chapterNotes[trimmed] = s.projectData.chapterNotes[key];
          delete s.projectData.chapterNotes[key];
        }
        if (s.projectData.chapterVersions && key !== trimmed && Object.prototype.hasOwnProperty.call(s.projectData.chapterVersions, key)) {
   s.projectData.chapterVersions[trimmed] = s.projectData.chapterVersions[key]!;
   delete s.projectData.chapterVersions[key];
        }
 if (s.projectData.chapterComments && key !== trimmed && Object.prototype.hasOwnProperty.call(s.projectData.chapterComments, key)) {
          s.projectData.chapterComments[trimmed] = s.projectData.chapterComments[key];
          delete s.projectData.chapterComments[key];
        }
        mentionIndex.renameChapter(key, trimmed);
        renameWbStateChapter(s.projectData.world, key, trimmed);
 renameWbAlertChapter(s.projectData, key, trimmed);
        // Lot W6 : la frise suit le chapitre renomme.
        if (Array.isArray(s.projectData.wbTimeline)) {
          s.projectData.wbTimeline = s.projectData.wbTimeline.map((event) =>
            event.chapterNames.includes(key)
              ? { ...event, chapterNames: event.chapterNames.map((name) => (name === key ? trimmed : name)) }
              : event
          );
        }
        if (s.projectData.typography) {
          s.projectData.typography = renameTypoIgnoredChapter(s.projectData.typography, key, trimmed);
        }

        projectHistory.record({ kind: 'chapter-rename', from: key, to: trimmed });

        s.openTabs = s.openTabs.map((tab) =>
          tab.name === key && tab.type === 'chapter'
            ? { ...tab, name: trimmed }
            : tab
        );

        if (s.activeTab === key && s.activeType === 'chapter') {
          s.activeTab = trimmed;
        }

        setSaveStatus('pending');

        bump();

        await saveAll();

        return true;
      }

      // Fiche : l'identifiant ne change pas, seul le nom change.
      const item = s.projectData.world[key];

      if (!item) {
        return false;
      }

      const oldName = item.name;

      if (trimmed === oldName) {
        return false;
      }

      const duplicate = findWbItemByName(s.projectData.world, trimmed);

      if (duplicate && duplicate.id !== key) {
        showInfo(t('alreadyExists'));
        return false;
      }

      const affectedChapters = mentionIndex.chaptersContaining(key);
      const affectedScenes = isScreenplayData(s.projectData)
        ? mentionIndex.scenesContaining(key, s.projectData.screenplay.scenes)
        : [];
      const affectedCount = affectedChapters.length + affectedScenes.length;

      if (affectedCount > 0) {
        const proceed = await showConfirm(
          t(isScreenplayData(s.projectData) ? 'renameWbMentionsWarningScenes' : 'renameWbMentionsWarning', {
            oldName,
            newName: trimmed,
            count: affectedCount
          })
        );

        if (!proceed) {
          return false;
        }
      }

      flushPendingHistoryCommit();

      const open = activeChapterEditor();

      if (open) {
        s.projectData.chapters[open.name] = open.editor.innerHTML;
      }

      const wbBefore = takeWbSnapshot();

      item.name = trimmed;
      touchWbItem(item);

      recordWbChange('wbHistItemRename', wbBefore, {
        undoExtra: () => renameWbMentionsEverywhere(key, trimmed, oldName),
        redoExtra: () => renameWbMentionsEverywhere(key, oldName, trimmed)
      });

      const changedChapters = renameWorldMentionsAcrossChapters(
        s.projectData,
        key,
        oldName,
        trimmed
      );

      if (open) {
        withPreservedSelection(open.editor, () => {
          renameMentionsIn(open.editor, key, oldName, trimmed);
        });

        s.projectData.chapters[open.name] = open.editor.innerHTML;
      }

      registry.bumpVersion();
      mentionIndex.refreshItem(key);

      // Le nouveau nom peut apparaître ailleurs dans le chapitre ouvert.
      if (open) {
        highlight();
        s.projectData.chapters[open.name] = open.editor.innerHTML;
      }

      resyncChapters(changedChapters, open?.name ?? null);

      // Met à jour les mentions de la fiche dans les paragraphes des scènes.
      if (isScreenplayData(s.projectData)) {
        const nextScenes = transformScenesHtml(
          s.projectData.screenplay.scenes,
          (container) => renameMentionsIn(container, key, oldName, trimmed)
        );

        if (nextScenes) {
          s.projectData.screenplay = {
            ...s.projectData.screenplay,
            scenes: nextScenes
          };
          s.projects[projectName] = s.projectData;
          scheduleScreenplaySave();
        }
      }

      if (!isScreenplayData(s.projectData)) {
        invalidateProjectWordCache(s.projectData);
      }

      setSaveStatus('pending');

      updateStats();
      updateUndoRedo();
      bump();

      await saveAll();

      return true;
    },

    reorderSidebar(type, newOrder) {
      if (type === 'scene') {
        if (!isScreenplayData(s.projectData)) {
          return;
        }

        const sceneOrderBefore = sceneOrder(s.projectData.screenplay.scenes);

        const sceneMap = new Map(
          s.projectData.screenplay.scenes.map((scene) => [scene.id, scene])
        );

        const orderedScenes = newOrder
          .map((sceneId) => sceneMap.get(sceneId))
          .filter((scene): scene is NonNullable<typeof scene> =>
            Boolean(scene)
          );

        s.projectData.screenplay.scenes.forEach((scene) => {
          if (!newOrder.includes(scene.id)) {
            orderedScenes.push(scene);
          }
        });

        s.projectData.screenplay = {
          ...s.projectData.screenplay,
          scenes: orderedScenes
        };

        const sceneOrderAfter = sceneOrder(orderedScenes);

        if (!sameOrder(sceneOrderBefore, sceneOrderAfter)) {
          projectHistory.record({ kind: 'scene-reorder', before: sceneOrderBefore, after: sceneOrderAfter });
        }
      } else if (type === 'chapter') {
        const orderBefore = chapterOrder(chapterStore());
        const next: Record<string, string> = {};

        newOrder.forEach((key) => {
          if (s.projectData.chapters[key] !== undefined) {
            next[key] = s.projectData.chapters[key];
          }
        });

        // Les chapitres absents de la nouvelle liste ne sont jamais perdus.
        Object.keys(s.projectData.chapters).forEach((key) => {
          if (next[key] === undefined) {
            next[key] = s.projectData.chapters[key];
          }
        });

        s.projectData.chapters = next;

        mentionIndex.rebuildChapterOrder();

        const orderAfter = Object.keys(next);

        if (!sameOrder(orderBefore, orderAfter)) {
          projectHistory.record({ kind: 'chapter-reorder', before: orderBefore, after: orderAfter });
        }
      } else {
        const next: ProjectData['world'] = {};

        newOrder.forEach((itemId) => {
          const item = s.projectData.world[itemId];

          if (item) {
            next[itemId] = item;
          }
        });

        // Les fiches absentes de la nouvelle liste ne sont jamais perdues.
        Object.keys(s.projectData.world).forEach((itemId) => {
          if (!next[itemId]) {
            next[itemId] = s.projectData.world[itemId];
          }
        });

        const wbBefore = takeWbSnapshot();

        s.projectData.world = next;

        recordWbChange('wbHistItemReorder', wbBefore);
      }

      setSaveStatus('pending');

      bump();

      void saveAll();
    },

    undoProjectAction(confirmed = false) {
      return runProjectHistory('undo', confirmed);
    },

    redoProjectAction(confirmed = false) {
      return runProjectHistory('redo', confirmed);
    },

    projectHistoryTick(direction) {
      return projectHistory.topTick(direction);
    },
  };
}
