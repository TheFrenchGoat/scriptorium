// src/main/ipc/persistence.ts
// Canaux IPC de persistance.
//
// Les sauvegardes structurelles utilisent toujours `store:save-projects`
// (création, suppression, renommage, fiches World Building, sessions, etc.).
//
// Pendant la saisie d’un chapitre, le renderer peut désormais utiliser
// `store:save-project-chapter`. Seuls le nom du projet, le nom du chapitre et
// son HTML traversent alors IPC.
//
// Les projets sont rangés dans un fichier par projet (voir project-files.ts) :
// seul le fichier du projet modifié est réécrit, sans figer l'application.
// config.json ne garde que les réglages.

import { ipcMain } from 'electron';
import { store } from '../store';
import type {
  EditorPrefs,
  LanguageCode,
  LegacyData,
  ThemeName,
  UiState,
  WritingStats
} from '../../shared/types';
import { mainMessage } from '../main-texts';
import {
  getAllProjects,
  saveAllProjects,
  saveProjectChapter
} from '../project-files';

export interface NativeSpellcheckHost {
  /** Appliqué à la fenêtre courante quand la préférence change. */
  applyNativeSpellcheckPreference?: (
    enabled: boolean
  ) => void;
}

interface SaveProjectChapterPayload {
  projectName: string;
  chapterName: string;
  html: string;
}

function isSaveProjectChapterPayload(
  value: unknown
): value is SaveProjectChapterPayload {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return false;
  }

  const payload =
    value as Partial<SaveProjectChapterPayload>;

  return (
    typeof payload.projectName ===
      'string' &&
    payload.projectName.length > 0 &&
    typeof payload.chapterName ===
      'string' &&
    payload.chapterName.length > 0 &&
    typeof payload.html === 'string'
  );
}

export function registerPersistenceIpc(
  getWindow: () =>
    | NativeSpellcheckHost
    | null
): void {
  // -----------------------------------------------------------------------
  // PROJETS
  // -----------------------------------------------------------------------

  // Les projets sont rangés dans un fichier par projet (voir project-files.ts).
  // Chaque canal attend la fin de l'écriture avant de répondre.

  ipcMain.handle(
    'store:get-projects',
    () => getAllProjects()
  );

  /**
   * Sauvegarde complète de tous les projets.
   *
   * Ce canal reste nécessaire pour les opérations qui modifient la structure
   * globale : création, importation, suppression ou renommage d'un projet.
   * Seuls les projets modifiés sont réécrits ; un projet retiré de la liste
   * est déplacé dans projets/supprimes, jamais effacé.
   */
  ipcMain.handle(
    'store:save-projects',
    async (
      _event,
      projects: unknown
    ) => {
      await saveAllProjects(projects);

      return true;
    }
  );

  /**
   * Sauvegarde uniquement le contenu HTML d'un chapitre.
   *
   * Le renderer n'envoie pas tous les projets à chaque frappe : seul le
   * fichier du projet concerné est réécrit.
   */
  ipcMain.handle(
    'store:save-project-chapter',
    async (
      _event,
      payload: unknown
    ) => {
      if (
        !isSaveProjectChapterPayload(
          payload
 )
      ) {
 throw new Error(
   mainMessage('persistChapterDataInvalid')
        );
      }

      await saveProjectChapter(
        payload.projectName,
        payload.chapterName,
        payload.html
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // ÉTAT D’INTERFACE
  // -----------------------------------------------------------------------

  ipcMain.handle(
    'store:get-ui-state',
    () => store.get('uiState')
  );

  ipcMain.handle(
    'store:save-ui-state',
    (
      _event,
      uiState: UiState
    ) => {
      store.set(
        'uiState',
        uiState
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // THÈME ET LANGUE
  // -----------------------------------------------------------------------

  ipcMain.handle(
    'store:get-theme',
    () => store.get('theme')
  );

  ipcMain.handle(
    'store:save-theme',
    (
      _event,
      theme: ThemeName
    ) => {
      store.set(
        'theme',
        theme
      );

      return true;
    }
  );

  ipcMain.handle(
    'store:get-language',
    () => store.get('language')
  );

  ipcMain.handle(
    'store:save-language',
    (
      _event,
      lang: LanguageCode
    ) => {
      store.set(
        'language',
        lang
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // PRÉFÉRENCES DE L’ÉDITEUR
  // -----------------------------------------------------------------------

  ipcMain.handle(
    'store:get-editor-prefs',
    () =>
      store.get('editorPrefs')
  );

  ipcMain.handle(
    'store:save-editor-prefs',
    (
      _event,
      prefs: EditorPrefs
    ) => {
      store.set(
        'editorPrefs',
        prefs
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // STATISTIQUES HISTORIQUES
  // -----------------------------------------------------------------------

  ipcMain.handle(
    'store:get-writing-stats',
    () =>
      store.get('writingStats')
  );

  ipcMain.handle(
    'store:save-writing-stats',
    (
      _event,
      stats: WritingStats
    ) => {
      store.set(
        'writingStats',
        stats
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // CORRECTEUR ORTHOGRAPHIQUE NATIF
  // -----------------------------------------------------------------------

  /*
   * Le correcteur natif de Chromium reste indépendant de LanguageTool.
   * setSpellCheckerEnabled() prend effet immédiatement, sans recharger la
   * page.
   */
  ipcMain.handle(
    'store:get-native-spellcheck',
    () =>
      store.get(
        'nativeSpellcheckEnabled'
      )
  );

  ipcMain.handle(
    'store:set-native-spellcheck',
    (
      _event,
      enabled: boolean
    ) => {
      store.set(
        'nativeSpellcheckEnabled',
        enabled
      );

      const win = getWindow();

      win?.applyNativeSpellcheckPreference?.(
        enabled
      );

      return enabled;
    }
  );

  // -----------------------------------------------------------------------
  // PROJET COURANT
  // -----------------------------------------------------------------------

  ipcMain.handle(
    'store:get-current-project',
    () =>
      store.get('currentProject')
  );

  ipcMain.handle(
    'store:set-current-project',
    (
      _event,
      name: string
    ) => {
      store.set(
        'currentProject',
        name
      );

      return true;
    }
  );

  ipcMain.handle(
    'store:clear-current-project',
    () => {
      store.set(
        'currentProject',
        null
      );

      return true;
    }
  );

  // -----------------------------------------------------------------------
  // MIGRATION DEPUIS LOCALSTORAGE
  // -----------------------------------------------------------------------

  /*
   * Migration ponctuelle : au premier lancement de cette version, on récupère
   * les anciennes données localStorage transmises par le renderer et on les
   * range (un fichier par projet) si aucun projet n'existe encore.
   */
  ipcMain.handle(
    'store:migrate',
    async (
      _event,
      legacyData: LegacyData
    ) => {
      const projects =
        await getAllProjects();

      const hasExistingData =
        Object.keys(projects).length >
        0;

      if (
        !hasExistingData &&
        legacyData &&
        legacyData.projects
      ) {
        await saveAllProjects(
   legacyData.projects
        );

        if (legacyData.uiState) {
          store.set(
     'uiState',
     legacyData.uiState
          );
        }

        if (legacyData.theme) {
   store.set(
            'theme',
     legacyData.theme as ThemeName
          );
        }

        if (
          legacyData.currentProject
        ) {
          store.set(
     'currentProject',
     legacyData.currentProject
   );
        }

        return true;
      }

      return false;
    }
  );
}
