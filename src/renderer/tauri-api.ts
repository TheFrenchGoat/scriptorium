// src/renderer/tauri-api.ts
// Lot T5c : window.api sous Tauri (projets et reglages). Les fonctions pas
// encore converties sont refusees avec un message clair.

import { createProjectStorage, type ProjectDisk } from "../shared/project-storage";
import { createSettingsStore } from "../shared/settings-store";
import { createBackupStorage } from "../shared/backup-storage";
import { mainMessage, mainText, setMainLanguageSource } from "../shared/main-texts";
import { sanitizeChapterHtml } from "../shared/sanitize";
import { createExportApi } from "./tauri-exports";
import { createImportApi } from "./tauri-imports";
import { createGrammarApi } from "./tauri-grammar";
import { createUpdateApi } from "./tauri-updates";
import type { ProjectData, ProjectGoal } from "../shared/types";
import type { EditorPrefs, GrammarPrefs, LanguageCode, LegacyData, ProjectsMap, ScriptoriumApi, ThemeName, UiState, WritingStats } from "../shared/types";

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

function invoke(command: string, args?: Record<string, unknown>): Promise<unknown> {
  const internals = (window as unknown as { __TAURI_INTERNALS__: { invoke: Invoke } }).__TAURI_INTERNALS__;
  return internals.invoke(command, args);
}

const disk: ProjectDisk = {
  readText: async (path) => (await invoke("data_read_text", { path })) as string | null,
  writeText: async (path, content) => {
    await invoke("data_write_text", { path, content });
  },
  list: async (path) => (await invoke("data_list", { path })) as { name: string; isFile: boolean }[],
  exists: async (path) => (await invoke("data_exists", { path })) as boolean,
  mkdir: async (path) => {
    await invoke("data_mkdir", { path });
  },
  rename: async (from, to) => {
    await invoke("data_rename", { from, to });
  }
};

export function installTauriApi(): void {
  const settings = createSettingsStore(disk);
  const projects = createProjectStorage(disk, settings);
  const backups = createBackupStorage({
    ...disk,
    deleteFile: async (path) => {
      await invoke("data_delete_backup", { path });
    },
    removeDir: async (path) => {
      await invoke("data_remove_backup_dir", { path });
    }
  });
  // Langue des messages d erreur.
  let language: LanguageCode = "fr";
  setMainLanguageSource(() => language);
  const read = async <T>(key: string): Promise<T> => (await settings.get(key)) as T;
  const write = async (key: string, value: unknown): Promise<boolean> => {
    await settings.set({ [key]: value });
    return true;
  };

  // Lot T9b : libelle du menu et correcteur natif.
  const useLanguage = async (value: LanguageCode): Promise<LanguageCode> => {
    language = value;
    await invoke("set_comment_label", { label: mainText("ctxAddComment", value) });
    return value;
  };
  let spellOn = true;
  const turnOff = (element: Element): void => {
    if (!(element instanceof HTMLElement) || !element.spellcheck) return;
    element.setAttribute("data-spell-off", "1");
    element.spellcheck = false;
  };
  const applySpell = (enabled: boolean): boolean => {
    spellOn = enabled;
    if (enabled) {
      document.querySelectorAll<HTMLElement>("[data-spell-off]").forEach((element) => {
        element.removeAttribute("data-spell-off");
        element.spellcheck = true;
      });
    } else if (document.activeElement) {
      turnOff(document.activeElement);
    }
    return enabled;
  };
  document.addEventListener("focusin", (event) => {
    if (!spellOn && event.target instanceof Element) turnOff(event.target);
  });

  // Taches a terminer avant la fermeture (lot T5d).
  const handlers = new Set<() => Promise<void> | void>();

  // Lot T11c2: tout est enregistre avant d installer une mise a jour.
  // En cas de doute, l installation est refusee.
  const saveBeforeInstall = async (): Promise<void> => {
    const tasks = Array.from(handlers, (handler) => Promise.resolve().then(handler));
    const late = new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error("enregistrement trop long")), 10000));
    await Promise.race([Promise.all(tasks), late]);
    await projects.waitForWrites(10000);
    if (projects.hasPendingWrites()) throw new Error("enregistrement non termine");
    await settings.get("language");
  };

  const done: Partial<ScriptoriumApi> = {
    ...createUpdateApi(invoke, saveBeforeInstall),
    ...createExportApi(invoke),
    ...createImportApi(invoke),
    ...createGrammarApi(invoke, settings),
    getProjects: () => projects.getAllProjects(),
    saveProjects: async (all: ProjectsMap) => {
      await projects.saveAllProjects(all);
      return true;
    },
    saveProjectChapter: async (name: string, chapter: string, html: string) => {
      await projects.saveProjectChapter(name, chapter, html);
      return true;
    },
    getUiState: () => read<UiState>("uiState"),
    saveUiState: (value: UiState) => write("uiState", value),
    getTheme: () => read<ThemeName>("theme"),
    saveTheme: (value: ThemeName) => write("theme", value),
    getLanguage: async () => useLanguage(await read<LanguageCode>("language")),
    saveLanguage: async (value: LanguageCode) => write("language", await useLanguage(value)),
    getEditorPrefs: () => read<EditorPrefs>("editorPrefs"),
    saveEditorPrefs: (value: EditorPrefs) => write("editorPrefs", value),
    getWritingStats: () => read<WritingStats>("writingStats"),
    saveWritingStats: (value: WritingStats) => write("writingStats", value),
    getGlobalGoals: async () => {
      const list = await read<unknown>("globalGoals");
      if (!Array.isArray(list)) return [];
      return (list as ProjectGoal[]).filter((goal) => goal && typeof goal.id === "string" && typeof goal.title === "string");
    },
    saveGlobalGoals: (goals: ProjectGoal[]) => write("globalGoals", goals),
    getNativeSpellcheck: async () => applySpell(await read<boolean>("nativeSpellcheckEnabled")),
    setNativeSpellcheck: async (enabled: boolean) => {
      await write("nativeSpellcheckEnabled", enabled);
      applySpell(enabled);
      return enabled;
    },
    getCurrentProject: () => read<string | null>("currentProject"),
    setCurrentProject: (name: string) => write("currentProject", name),
    clearCurrentProject: () => write("currentProject", null),
    getGrammarPrefs: () => read<GrammarPrefs>("grammarPrefs"),
    saveGrammarPrefs: async (prefs: Partial<GrammarPrefs>) => {
      const next = { ...(await read<GrammarPrefs>("grammarPrefs")), ...prefs };
      await write("grammarPrefs", next);
      return next;
    },
    migrateFromLocalStorage: async (legacy: LegacyData) => {
      const existing = await projects.getAllProjects();
      if (Object.keys(existing).length > 0 || !legacy || !legacy.projects) return false;
      await projects.saveAllProjects(legacy.projects);
      if (legacy.uiState) await write("uiState", legacy.uiState);
      if (legacy.theme) await write("theme", legacy.theme);
      if (legacy.currentProject) await write("currentProject", legacy.currentProject);
      return true;
    },
    createBackup: (name: string, data: ProjectData) => backups.create(name, data),
    createNamedVersion: (name: string, data: ProjectData, label: string) => backups.createVersion(name, data, label),
    listBackups: (name: string) => backups.list(name),
    restoreBackup: (name: string, fileName: string) => backups.read(name, fileName),
    readBackup: (name: string, fileName: string) => backups.read(name, fileName),
    deleteNamedVersion: (name: string, fileName: string) => backups.deleteVersion(name, fileName),
    renameProjectBackups: (oldName: string, newName: string) => backups.renameProject(oldName, newName),
    sanitizeHtml: async (html: string) => sanitizeChapterHtml(html),
    getAppVersion: async () => (await invoke("app_version")) as string,
    usageActive: async () => (await invoke("usage_active")) as boolean,
    sendUsage: async (events: string[], stamp: string, session: string) => {
      await invoke("usage_send", { events, stamp, session });
    },
    // Lot T9a : plein ecran et liens externes.
    setFullScreen: async (enabled: boolean) => {
      await invoke("set_full_screen", { enabled });
    },
    openExternalLink: async (url: string) => {
      await invoke("open_external", { url });
    },
    onAddCommentRequest: (callback: () => void) => {
      const target = window as unknown as { __scriptoriumAddComment?: () => void };
      const listener = (): void => {
        const active = document.activeElement;
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
        callback();
      };
      target.__scriptoriumAddComment = listener;
      return () => {
        if (target.__scriptoriumAddComment === listener) delete target.__scriptoriumAddComment;
      };
    },
    onBeforeClose: (handler: () => Promise<void> | void) => {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    }
  };

  // Rust appelle cette fonction quand la fenetre doit se fermer.
  (window as unknown as { __scriptoriumBeforeClose: () => Promise<void> }).__scriptoriumBeforeClose = async () => {
    const tasks = Array.from(handlers, (handler) =>
      Promise.resolve()
        .then(handler)
        .catch((error: unknown) => {
          console.error("[fermeture]", error);
        })
    );
    try {
      await Promise.race([Promise.all(tasks), new Promise((resolve) => setTimeout(resolve, 5000))]);
      await projects.waitForWrites(10000);
      // La lecture passe apres les ecritures de reglages en attente.
      await settings.get("language");
    } catch (error) {
      console.error("[fermeture]", error);
    }
    await invoke("close_ready");
  };

  // Projets abimes ou illisibles : prevenir, comme la version Electron.
  void projects
    .start()
    .then(async (report) => {
      if (!report.unavailable && report.damaged.length === 0) return;
      language = await read<LanguageCode>("language");
      const message = report.unavailable
        ? mainMessage("projectFilesUnavailable")
        : mainMessage("projectFilesDamaged", { files: report.damaged.join(", ") });
      await invoke("warn_user", { message });
    })
    .catch((error: unknown) => console.error("[projets]", error));

  window.api = new Proxy(done, {
    get(target, name) {
      const known: unknown = Reflect.get(target, name);
      if (known !== undefined) return known;
      // Abonnements a des evenements : rien a ecouter pour le moment.
      if (String(name).startsWith("on")) return () => () => undefined;
      return () => Promise.reject(new Error("Pas encore disponible dans la version Tauri : " + String(name)));
    }
  }) as unknown as ScriptoriumApi;
}
