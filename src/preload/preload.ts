// src/preload/preload.ts
// Pont sécurisé entre le renderer React et le processus principal.
//
// Le renderer n'accède jamais directement à Node.js, au système de fichiers
// ou à Electron. Seules les méthodes explicitement déclarées ici sont
// accessibles via window.api.

import {
  contextBridge,
  ipcRenderer
} from 'electron';

import type {
  EditorPrefs,
  GrammarInstallProgress,
  GrammarPrefs,
  LanguageCode,
  LegacyData,
  OpenDialogOptions,
  ProjectData,
  ProjectsMap,
  SaveDialogOptions,
  ScriptoriumApi,
  ThemeName,
  UiState,
  WritingStats
} from '../shared/types';

/**
 * Tâches à terminer avant la fermeture de la fenêtre (enregistrement).
 * Le processus principal attend la réponse "app:close-ready".
 */
const beforeCloseHandlers = new Set<() => Promise<void> | void>();

ipcRenderer.on('app:before-close', () => {
  const tasks = Array.from(beforeCloseHandlers, (handler) =>
    Promise.resolve()
      .then(handler)
      .catch((error: unknown) => {
        console.error('[fermeture]', error);
      })
  );

  // Chaque tâche attrape déjà ses propres erreurs : Promise.all ne peut donc
  // pas échouer. Le catch reste une sécurité : la réponse part toujours.
  void Promise.all(tasks)
    .catch((error: unknown) => {
      console.error('[fermeture]', error);
    })
    .finally(() => {
      ipcRenderer.send('app:close-ready');
    });
});

const api: ScriptoriumApi = {
  // Lot 1.6.1 : reglages de l interface recopies dans un fichier (pour la 1.7).
  saveInterfaceSettings: (values: Record<string, string>) =>
    ipcRenderer.invoke("interface:save-settings", values) as Promise<void>,

  // -----------------------------------------------------------------------
  // PERSISTANCE DES PROJETS
  // -----------------------------------------------------------------------

  getProjects: () =>
    ipcRenderer.invoke(
      'store:get-projects'
    ),

  saveProjects: (
    projects: ProjectsMap
  ) =>
    ipcRenderer.invoke(
      'store:save-projects',
      projects
    ),

  /**
   * Sauvegarde uniquement le contenu d'un chapitre.
   *
   * Cela évite d'envoyer tous les projets depuis le renderer à chaque
   * modification du texte.
   */
  saveProjectChapter: (
    projectName: string,
    chapterName: string,
    html: string
  ) =>
    ipcRenderer.invoke(
      'store:save-project-chapter',
      {
        projectName,
        chapterName,
        html
      }
    ),

  // -----------------------------------------------------------------------
  // ÉTAT D'INTERFACE
  // -----------------------------------------------------------------------

  getUiState: () =>
    ipcRenderer.invoke(
      'store:get-ui-state'
    ),

  saveUiState: (
    uiState: UiState
  ) =>
    ipcRenderer.invoke(
      'store:save-ui-state',
      uiState
    ),

  // -----------------------------------------------------------------------
  // THÈME ET LANGUE
  // -----------------------------------------------------------------------

  getTheme: () =>
    ipcRenderer.invoke(
      'store:get-theme'
    ),

  saveTheme: (
    theme: ThemeName
  ) =>
    ipcRenderer.invoke(
      'store:save-theme',
      theme
    ),

  getLanguage: () =>
    ipcRenderer.invoke(
      'store:get-language'
    ),

  saveLanguage: (
    lang: LanguageCode
  ) =>
    ipcRenderer.invoke(
      'store:save-language',
      lang
    ),

  // -----------------------------------------------------------------------
  // PRÉFÉRENCES DE L'ÉDITEUR
  // -----------------------------------------------------------------------

  getEditorPrefs: () =>
    ipcRenderer.invoke(
      'store:get-editor-prefs'
    ),

  saveEditorPrefs: (
    prefs: EditorPrefs
  ) =>
    ipcRenderer.invoke(
      'store:save-editor-prefs',
      prefs
    ),

  // -----------------------------------------------------------------------
  // STATISTIQUES HISTORIQUES
  // -----------------------------------------------------------------------

  getWritingStats: () =>
    ipcRenderer.invoke(
      'store:get-writing-stats'
    ),

  saveWritingStats: (
    stats: WritingStats
  ) =>
    ipcRenderer.invoke(
      'store:save-writing-stats',
      stats
    ),

  // -----------------------------------------------------------------------
  // CORRECTEUR ORTHOGRAPHIQUE NATIF
  // -----------------------------------------------------------------------

  getNativeSpellcheck: () =>
    ipcRenderer.invoke(
      'store:get-native-spellcheck'
    ),

  setNativeSpellcheck: (
    enabled: boolean
  ) =>
    ipcRenderer.invoke(
      'store:set-native-spellcheck',
      enabled
    ),

  // -----------------------------------------------------------------------
  // PROJET COURANT
  // -----------------------------------------------------------------------

  getCurrentProject: () =>
    ipcRenderer.invoke(
      'store:get-current-project'
    ),

  setCurrentProject: (
    name: string
  ) =>
    ipcRenderer.invoke(
      'store:set-current-project',
      name
    ),

  clearCurrentProject: () =>
    ipcRenderer.invoke(
      'store:clear-current-project'
    ),

  // -----------------------------------------------------------------------
  // MIGRATION DEPUIS LOCALSTORAGE
  // -----------------------------------------------------------------------

  migrateFromLocalStorage: (
    legacyData: LegacyData
  ) =>
    ipcRenderer.invoke(
      'store:migrate',
      legacyData
    ),

  // -----------------------------------------------------------------------
  // DIALOGUES NATIFS
  // -----------------------------------------------------------------------

  showSaveDialog: (
    options: SaveDialogOptions
  ) =>
    ipcRenderer.invoke(
      'dialog:show-save',
      options
    ),

  showOpenDialog: (
    options: OpenDialogOptions
  ) =>
    ipcRenderer.invoke(
      'dialog:show-open',
      options
    ),

  // -----------------------------------------------------------------------
  // EXPORTS
  // -----------------------------------------------------------------------

  exportTxt: (
    filePath: string,
    text: string
  ) =>
    ipcRenderer.invoke(
      'export:txt',
      {
        filePath,
        text
      }
    ),

  exportDocumentOdt: (
    filePath: string,
    doc: import('../shared/export-document').ExportDocument
  ) =>
    ipcRenderer.invoke('export:document-odt', { filePath, doc }),

  exportScreenplayDocx: (
    filePath: string,
    doc: import('../shared/screenplay-export').ScreenplayExportDocument
  ) =>
    ipcRenderer.invoke('export:screenplay-docx', { filePath, doc }),

  exportScreenplayOdt: (
    filePath: string,
    doc: import('../shared/screenplay-export').ScreenplayExportDocument
  ) =>
    ipcRenderer.invoke('export:screenplay-odt', { filePath, doc }),

  exportDocumentDocx: (
    filePath: string,
    doc: import('../shared/export-document').ExportDocument
  ) =>
    ipcRenderer.invoke(
      'export:document-docx',
      {
        filePath,
        doc
      }
    ),

  exportDocumentEpub: (
    filePath: string,
    doc: import('../shared/export-document').ExportDocument,
    options: import('../shared/types').EpubExportOptions
  ) =>
    ipcRenderer.invoke('export:document-epub', { filePath, doc, options }),

  pickEpubCover: (title: string) =>
    ipcRenderer.invoke('export:pick-epub-cover', { title }),

  readEpubCover: (filePath: string) =>
    ipcRenderer.invoke('export:read-epub-cover', { filePath }),

  exportPdf: (
    filePath: string,
    htmlContent: string
  ) =>
    ipcRenderer.invoke(
      'export:pdf',
      {
        filePath,
        htmlContent
      }
    ),

  // -----------------------------------------------------------------------
  // IMPORT / EXPORT DE PROJETS
  // -----------------------------------------------------------------------

  exportProject: (
    filePath: string,
    projectName: string,
    projectData: ProjectData
  ) =>
    ipcRenderer.invoke(
      'project:export',
      {
        filePath,
        projectName,
        projectData
      }
    ),

  importProject: (
    filePath: string,
    options?: { rejoinLines?: boolean }
  ) =>
    ipcRenderer.invoke(
      'project:import',
      filePath,
      options
    ),

  // -----------------------------------------------------------------------
  // SAUVEGARDES HORODATÉES
  // -----------------------------------------------------------------------

  createBackup: (
    projectName: string,
    projectData: ProjectData
  ) =>
    ipcRenderer.invoke(
      'backup:create',
      {
        projectName,
        projectData
      }
    ),

  listBackups: (
    projectName: string
  ) =>
    ipcRenderer.invoke(
      'backup:list',
      projectName
    ),

  restoreBackup: (
    projectName: string,
    fileName: string
  ) =>
    ipcRenderer.invoke(
      'backup:restore',
      {
        projectName,
        fileName
      }
    ),

  renameProjectBackups: (
    oldName: string,
    newName: string
  ) =>
    ipcRenderer.invoke(
      'backup:rename-project',
      {
        oldName,
        newName
      }
    ),

  readBackup: (
    projectName: string,
    fileName: string
  ) =>
    ipcRenderer.invoke(
      'backup:read',
      {
        projectName,
        fileName
      }
    ),

  createNamedVersion: (
    projectName: string,
    projectData: ProjectData,
    label: string
  ) =>
    ipcRenderer.invoke(
      'backup:create-version',
      {
        projectName,
        projectData,
        label
      }
    ),

  deleteNamedVersion: (
    projectName: string,
    fileName: string
  ) =>
    ipcRenderer.invoke(
      'backup:delete-version',
      {
        projectName,
        fileName
      }
    ),

  // -----------------------------------------------------------------------
  // DÉSINFECTION HTML
  // -----------------------------------------------------------------------

  sanitizeHtml: (
    html: string
  ) =>
    ipcRenderer.invoke(
      'sanitize:html',
      html
    ),

  // -----------------------------------------------------------------------
  // CORRECTEUR DE GRAMMAIRE LANGUAGETOOL
  // -----------------------------------------------------------------------

  getGrammarPrefs: () =>
    ipcRenderer.invoke(
      'store:get-grammar-prefs'
    ),

  saveGrammarPrefs: (
    prefs: Partial<GrammarPrefs>
  ) =>
    ipcRenderer.invoke(
      'store:save-grammar-prefs',
      prefs
    ),

  selectLanguageToolFolder: () =>
    ipcRenderer.invoke(
      'dialog:select-languagetool-folder'
    ),

  checkJavaAvailable: () =>
    ipcRenderer.invoke(
      'grammar:check-java'
    ),

  startGrammarServer: () =>
    ipcRenderer.invoke(
      'grammar:start-server'
    ),

  checkGrammar: (
    text: string,
    language: string
  ) =>
    ipcRenderer.invoke(
      'grammar:check-text',
      {
        text,
        language
      }
    ),

  installLanguageToolAuto: () =>
    ipcRenderer.invoke(
      'grammar:auto-install'
    ),

  onGrammarInstallProgress: (
    callback: (
      data: GrammarInstallProgress
    ) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      data: GrammarInstallProgress
    ): void => {
      callback(data);
    };

    ipcRenderer.on(
      'grammar:install-progress',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'grammar:install-progress',
        listener
      );
    };
  },

  onAddCommentRequest: (
    callback: () => void
  ) => {
    const listener = (): void => {
      callback();
    };

    ipcRenderer.on('comments:add-request', listener);

    return () => {
      ipcRenderer.removeListener('comments:add-request', listener);
    };
  },

  onGrammarServerStopped: (
    callback: () => void
  ) => {
    const listener = (): void => {
      callback();
    };

    ipcRenderer.on(
      'grammar:server-stopped',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'grammar:server-stopped',
        listener
      );
    };
  },

  openExternalLink: (
    url: string
  ) =>
    ipcRenderer.invoke(
      'shell:open-external',
      url
    ),

  // -----------------------------------------------------------------------
  // MISES À JOUR AUTOMATIQUES
  // -----------------------------------------------------------------------

    checkForUpdates: () =>
    ipcRenderer.invoke(
      'updater:check'
    ),

  getPendingUpdate: () =>
    ipcRenderer.invoke(
      'updater:get-pending'
    ),

  getAppVersion: () =>
    ipcRenderer.invoke(
      'updater:get-version'
    ),

  confirmUpdateDownload: () =>
    ipcRenderer.invoke(
      'updater:confirm-download'
    ),

  quitAndInstall: () =>
    ipcRenderer.invoke(
      'updater:quit-and-install'
    ),

  onUpdateAvailable: (
    callback: (info: {
      version: string;
    }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      info: {
        version: string;
      }
    ): void => {
      callback(info);
    };

    ipcRenderer.on(
      'updater:update-available',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'updater:update-available',
        listener
      );
    };
  },

  onUpdateNotAvailable: (
    callback: () => void
  ) => {
    const listener = (): void => {
      callback();
    };

    ipcRenderer.on(
      'updater:update-not-available',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'updater:update-not-available',
        listener
      );
    };
  },

  onUpdateDownloadProgress: (
    callback: (info: {
      version: string;
      percent: number;
    }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      info: {
        version: string;
        percent: number;
      }
    ): void => {
      callback(info);
    };

    ipcRenderer.on(
      'updater:download-progress',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'updater:download-progress',
        listener
      );
    };
  },

  onUpdateDownloaded: (
    callback: (info: {
      version: string;
    }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      info: {
        version: string;
      }
    ): void => {
      callback(info);
    };

    ipcRenderer.on(
      'updater:update-downloaded',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'updater:update-downloaded',
        listener
      );
    };
  },

  onUpdateError: (
    callback: (
      message: string,
      during: 'check' | 'download'
    ) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      message: string,
      during?: 'check' | 'download'
    ): void => {
      callback(message, during ?? 'check');
    };

    ipcRenderer.on(
      'updater:error',
      listener
    );

    return () => {
      ipcRenderer.removeListener(
        'updater:error',
        listener
      );
    };
  },

  setFullScreen: (enabled: boolean) => ipcRenderer.invoke('window:set-fullscreen', enabled) as Promise<void>,
  onBeforeClose: (
    handler: () => Promise<void> | void
  ) => {
    beforeCloseHandlers.add(handler);

    return () => {
      beforeCloseHandlers.delete(handler);
    };
  }
};

contextBridge.exposeInMainWorld(
  'api',
  api
);
