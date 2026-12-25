import { hasEntry } from '../../../../shared/scene-keys';
// src/renderer/components/editor/controller/chapter-meta-actions.ts
// Notes, métadonnées et commentaires de chapitre (sortis de useEditorController, étape 4c-4).

import type { ChapterComment, ChapterMeta, ChapterMetaPatch, ChapterVersion } from '../../../../shared/types';
import { applyChapterMetaPatch } from '../../../lib/chapter-status';
import {
  isCommentId,
  newCommentId,
  rangeTouchesComment,
  unwrapComment,
  unwrapCommentInHtml,
  wrapRangeWithComment,
} from '../../../lib/comments';
import type { EditorController, MutableState } from './types';
import type { EditHistory } from '../../../lib/edit-history';
import type { ProjectHistory } from '../../../lib/project-history';

export interface ChapterMetaActionsContext {
  s: MutableState;
  bump: () => void;
  setSaveStatus: (state: 'saved' | 'pending' | 'error') => void;
  saveAll: () => Promise<void>;
  flushPendingHistoryCommit: () => void;
  /** Relais vers ctrl, qui n’existe pas encore quand ces actions sont créées. */
  ctrl: Pick<EditorController, 'handleInput' | 'updateScreenplay'>;
  /** Historique du texte : resynchronise sans creer d'etape quand un marquage est retire. */
  history: EditHistory;
  /** Historique des actions de projet : la suppression d'un commentaire peut etre annulee. */
  projectHistory: ProjectHistory;
  scheduleChapterSave: (chapterName: string, html: string) => void;
}

export type ChapterMetaActions = Pick<
  EditorController,
  | 'getChapterMeta'
  | 'setChapterMeta'
  | 'setPlotColumns'
  | 'setPlannedChapters'
  | 'commitTyping'
  | 'getVersions'
  | 'saveVersion'
  | 'deleteVersion'
  | 'restoreVersion'
  | 'setFragments'
  | 'getChapterNote'
  | 'setChapterNote'
  | 'getChapterComments'
  | 'addChapterComment'
  | 'updateChapterComment'
  | 'deleteChapterComment'
>;

/** Versions gardées à la main, au maximum, par chapitre. */
export const MAX_VERSIONS = 30;

export function createChapterMetaActions(ctx: ChapterMetaActionsContext): ChapterMetaActions {
  const { s, bump, setSaveStatus, saveAll, flushPendingHistoryCommit, ctrl, history, projectHistory, scheduleChapterSave } = ctx;
  /** Texte actuel d'un chapitre ou d'une scène, sous forme de version. */
  const snapshot = (key: string, name: string): ChapterVersion | null => {
    const data = s.projectData;
    if (!data) return null;
    const version: ChapterVersion = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim().slice(0, 100), created: Date.now() };
    const scene = data.screenplay?.scenes.find((item) => item.id === key);
    if (scene) version.elements = scene.elements.map((element) => ({ ...element }));
    else {
      const open = s.activeType === 'chapter' && s.activeTab === key ? s.editorEl : null;
      const html = open ? open.innerHTML : data.chapters[key];
      if (typeof html !== 'string') return null;
      version.html = html;
    }
    return version;
  };
  const storeVersions = (key: string, list: ChapterVersion[]): void => {
    const data = s.projectData;
    if (!data) return;
    const map = { ...(data.chapterVersions ?? {}) };
    if (list.length > 0) map[key] = list;
    else delete map[key];
    if (Object.keys(map).length > 0) data.chapterVersions = map;
    else delete data.chapterVersions;
    setSaveStatus('pending');
    bump();
    void saveAll();
  };
  return {
    commitTyping(): void {
      flushPendingHistoryCommit();
    },

    getVersions(key) {
      return s.projectData?.chapterVersions?.[key] ?? [];
    },

    saveVersion(key, name) {
      const list = s.projectData?.chapterVersions?.[key] ?? [];
      if (list.filter((item) => !item.auto).length >= MAX_VERSIONS) return false;
      const version = snapshot(key, name);
      if (!version) return false;
      storeVersions(key, [version, ...list]);
      return true;
    },

    deleteVersion(key, id) {
      storeVersions(key, (s.projectData?.chapterVersions?.[key] ?? []).filter((item) => item.id !== id));
    },

    /** Remet une version ; le texte actuel est d'abord gardé (3 gardes automatiques au plus). */
    restoreVersion(key, id, autoName) {
      const data = s.projectData;
      const list = data?.chapterVersions?.[key] ?? [];
      const wanted = list.find((item) => item.id === id);
      if (!data || !wanted) return false;
      flushPendingHistoryCommit();
      const current = snapshot(key, autoName);
      if (!current) return false;
      const screenplay = data.screenplay;
      if (wanted.elements && screenplay) {
 const elements = wanted.elements.map((element) => ({ ...element }));
        ctrl.updateScreenplay({ ...screenplay, scenes: screenplay.scenes.map((scene) => (scene.id === key ? { ...scene, elements } : scene)) });
      } else if (typeof wanted.html === 'string') {
 const open = s.activeType === 'chapter' && s.activeTab === key ? s.editorEl : null;
        data.chapters[key] = wanted.html;
        if (open) {
   open.innerHTML = wanted.html;
   ctrl.handleInput();
   flushPendingHistoryCommit();
        }
      } else return false;
      current.auto = true;
      let autos = 0;
      storeVersions(key, [current, ...list].filter((item) => !item.auto || (autos += 1) <= 3));
      return true;
    },

    setFragments(fragments) {
      const data = s.projectData;
      if (!data) return;
      if (fragments.length > 0) data.fragments = fragments;
      else delete data.fragments;
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Réglages du chapitre (copie) ; objet vide si rien n’est défini. */
    getChapterMeta(name: string): ChapterMeta {
      const meta = s.projectData?.chapterMeta?.[name];
      return meta ? { ...meta } : {};
    },

    /** Modifie l’état, la couleur ou l’objectif d’un chapitre, puis sauvegarde. */
    setChapterMeta(name: string, patch: ChapterMetaPatch): void {
      const data = s.projectData;
      if (!data || !hasEntry(data, name)) return;
      const map: Record<string, ChapterMeta> = { ...(data.chapterMeta ?? {}) };
      const next = applyChapterMetaPatch(map[name], patch);
      if (next) map[name] = next;
      else delete map[name];
      data.chapterMeta = map;
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Colonnes de la grille ; les cases d'une colonne supprimee sont effacees. */
    setPlotColumns(columns): void {
      const data = s.projectData;
      if (!data) return;
      const kept = new Set(columns.map((column) => column.id));
      const map: Record<string, ChapterMeta> = {};
      for (const [name, meta] of Object.entries(data.chapterMeta ?? {})) {
        if (!meta.plot) {
   map[name] = meta;
   continue;
        }
        const plot = Object.fromEntries(Object.entries(meta.plot).filter(([id]) => kept.has(id)));
        map[name] = { ...meta, plot };
      }
      data.chapterMeta = map;
      data.plannedChapters?.forEach((item) => {
 if (item.plot) item.plot = Object.fromEntries(Object.entries(item.plot).filter(([id]) => kept.has(id)));
      });
      if (columns.length > 0) data.plotColumns = columns;
      else delete data.plotColumns;
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Chapitres prévus de la grille (liste complète). */
    setPlannedChapters(planned): void {
      const data = s.projectData;
      if (!data) return;
      if (planned.length > 0) data.plannedChapters = planned;
      else delete data.plannedChapters;
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Note libre du chapitre (texte simple) ; vide si aucune. */
    getChapterNote(name: string): string {
      const note = s.projectData?.chapterNotes?.[name];
      return typeof note === 'string' ? note : '';
    },

    /** Modifie la note du chapitre puis sauvegarde ; un texte vide supprime la note. */
    setChapterNote(name: string, text: string): void {
      const data = s.projectData;
      if (!data || !hasEntry(data, name)) return;
      const nextText = text.trim().length > 0 ? text : '';
      const before = data.chapterNotes?.[name] ?? '';
      if (before === nextText) return;
      const map: Record<string, string> = { ...(data.chapterNotes ?? {}) };
      if (nextText) map[name] = nextText;
      else delete map[name];
      if (Object.keys(map).length > 0) data.chapterNotes = map;
      else delete data.chapterNotes;
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Commentaires du chapitre (copies), dans l'ordre de creation. */
    getChapterComments(name: string): ChapterComment[] {
      const list = s.projectData?.chapterComments?.[name];
      return Array.isArray(list) ? list.map((comment) => ({ ...comment })) : [];
    },

    /** Commente un passage du chapitre ouvert ; renvoie l'identifiant, ou null si impossible. */
    addChapterComment(name: string, range: Range, text: string, excerpt: string): string | null {
      const data = s.projectData;
      const editor = s.editorEl;
      const body = text.trim();
      // Scene : le texte reste intact, seul le commentaire est enregistre.
      if (s.activeType === 'scene') {
        if (!data || !body || s.activeTab !== name || !hasEntry(data, name) || !excerpt.trim()) return null;
        const sceneComment: ChapterComment = { id: newCommentId(), text: body, excerpt: excerpt.slice(0, 300), created: Date.now() };
        data.chapterComments = { ...(data.chapterComments ?? {}), [name]: [...(data.chapterComments?.[name] ?? []), sceneComment] };
        setSaveStatus('pending');
        bump();
        void saveAll();
        return sceneComment.id;
      }
      if (!data || !editor || !body || s.activeType !== 'chapter' || s.activeTab !== name) return null;
      if (range.collapsed || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) return null;
      if (rangeTouchesComment(editor, range)) return null;
      const id = newCommentId();
      flushPendingHistoryCommit();
      if (!wrapRangeWithComment(editor, range, id)) return null;
      const comment: ChapterComment = { id, text: body, excerpt: excerpt.slice(0, 300), created: Date.now() };
      const map: Record<string, ChapterComment[]> = { ...(data.chapterComments ?? {}) };
      map[name] = [...(map[name] ?? []), comment];
      data.chapterComments = map;
      ctrl.handleInput();
      bump();
      void saveAll();
      return id;
    },

    /** Modifie le texte ou l'etat (resolu) d'un commentaire, puis sauvegarde. */
    updateChapterComment(name: string, id: string, patch: { text?: string; resolved?: boolean }): void {
      const data = s.projectData;
      const list = data?.chapterComments?.[name];
      if (!data || !Array.isArray(list)) return;
      let changed = false;
      const next = list.map((comment) => {
        if (comment.id !== id) return comment;
        const updated: ChapterComment = { ...comment };
        const newText = typeof patch.text === 'string' ? patch.text.trim() : '';
        if (newText && newText !== comment.text) {
          updated.text = newText;
          updated.updated = Date.now();
          changed = true;
        }
        if (typeof patch.resolved === 'boolean' && patch.resolved !== (comment.resolved === true)) {
          if (patch.resolved) updated.resolved = true;
          else delete updated.resolved;
          changed = true;
        }
        return updated;
      });
      if (!changed) return;
      data.chapterComments = { ...(data.chapterComments ?? {}), [name]: next };
      setSaveStatus('pending');
      bump();
      void saveAll();
    },

    /** Supprime un commentaire et retire son marquage (le texte ne change pas) ; annulable depuis l'historique du projet. */
    deleteChapterComment(name: string, id: string): void {
      const data = s.projectData;
      const list = data?.chapterComments?.[name];
      if (!data || !Array.isArray(list)) return;
      const index = list.findIndex((comment) => comment.id === id);
      if (index === -1) return;
      const found = list[index];
      if (!found) return;
      const removed: ChapterComment = { ...found };
      if (s.activeType === 'scene') {
        const sceneMap: Record<string, ChapterComment[]> = { ...(data.chapterComments ?? {}) };
        const others = list.filter((comment) => comment.id !== id);
        if (others.length > 0) sceneMap[name] = others;
        else delete sceneMap[name];
        if (Object.keys(sceneMap).length > 0) data.chapterComments = sceneMap;
        else delete data.chapterComments;
        projectHistory.record({ kind: 'comment-delete', chapter: name, comment: removed, index, before: '', after: '', sceneData: () => s.projectData ?? data });
        setSaveStatus('pending');
        bump();
        void saveAll();
        return;
      }
      const shown = s.activeType === 'chapter' && s.activeTab === name && s.editorEl ? s.editorEl : null;
      if (shown) {
        // La frappe en attente devient d'abord une etape ; le marquage retire n'en cree pas.
        flushPendingHistoryCommit();
        data.chapters[name] = shown.innerHTML;
      }
      const before = data.chapters[name];
      const map: Record<string, ChapterComment[]> = { ...(data.chapterComments ?? {}) };
      const rest = list.filter((comment) => comment.id !== id);
      if (rest.length > 0) map[name] = rest;
      else delete map[name];
      if (Object.keys(map).length > 0) data.chapterComments = map;
      else delete data.chapterComments;
      if (isCommentId(id)) {
        if (shown) {
          if (unwrapComment(shown, id)) {
            const html = shown.innerHTML;
            data.chapters[name] = html;
            history.resyncOnly(name, html);
            scheduleChapterSave(name, html);
          }
        } else if (typeof before === 'string') {
          data.chapters[name] = unwrapCommentInHtml(before, id);
        }
      }
      const after = data.chapters[name];
      if (typeof before === 'string' && typeof after === 'string') {
        projectHistory.record({ kind: 'comment-delete', chapter: name, comment: removed, index, before, after });
      }
      setSaveStatus('pending');
      bump();
      void saveAll();
    },
  };
}
