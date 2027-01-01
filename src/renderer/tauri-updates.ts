// src/renderer/tauri-updates.ts
// Lot T11c2: mises a jour sous Tauri, meme comportement que la version
// Electron (src/main/updater.ts): rien n est telecharge sans accord.
import { mainMessage } from "../shared/main-texts";
import type { PendingUpdateInfo, ScriptoriumApi, UpdateDownloadProgress, UpdateErrorPhase } from "../shared/types";

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

const FIRST_CHECK_MS = 5000;
const NEXT_CHECK_MS = 4 * 60 * 60 * 1000;

function register<T>(set: Set<T>, callback: T): () => void {
  set.add(callback);
  return () => {
    set.delete(callback);
  };
}

function shortMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.length > 300 ? text.slice(0, 300) + "..." : text;
}

export function createUpdateApi(invoke: Invoke, save: () => Promise<void>): Partial<ScriptoriumApi> {
  const available = new Set<(info: { version: string }) => void>();
  const none = new Set<() => void>();
  const progress = new Set<(info: UpdateDownloadProgress) => void>();
  const downloaded = new Set<(info: { version: string }) => void>();
  const failed = new Set<(message: string, during: UpdateErrorPhase) => void>();
  let pending: PendingUpdateInfo | null = null;
  let installing = false;

  const busy = (): boolean => pending !== null && pending.state !== "available";
  const fail = (message: string, during: UpdateErrorPhase): void => {
    failed.forEach((callback) => callback(message, during));
  };
  const resend = (): void => {
    if (!pending) return;
    const version = pending.version;
    const percent = pending.percent;
    if (pending.state === "downloading") progress.forEach((callback) => callback({ version, percent }));
    if (pending.state === "downloaded") downloaded.forEach((callback) => callback({ version }));
  };

  // Une recherche automatique reste silencieuse sauf si une version est trouvee.
  const check = async (manual: boolean): Promise<void> => {
    if (busy()) {
      if (manual) resend();
      return;
    }
    try {
      const version = (await invoke("update_check")) as string | null;
      if (busy()) return;
      if (!version) {
        pending = null;
        if (manual) none.forEach((callback) => callback());
        return;
      }
      if (!manual && pending && pending.version === version) return;
      pending = { version, state: "available", percent: 0 };
      available.forEach((callback) => callback({ version }));
    } catch (error) {
      console.error("[mise a jour]", error);
      if (manual) fail(error === "dev" ? mainMessage("updaterDevOnly") : shortMessage(error), "check");
    }
  };

  const download = async (): Promise<void> => {
    if (!pending) return;
    if (busy()) {
      resend();
      return;
    }
    const version = pending.version;
    pending = { version, state: "downloading", percent: 0 };
    resend();
    const timer = window.setInterval(() => {
      void invoke("update_progress").then((value) => {
        const percent = Number(value);
        if (!pending || pending.state !== "downloading" || percent === pending.percent) return;
        pending = { version, state: "downloading", percent };
        resend();
      }).catch((error: unknown) => { console.warn("[mise a jour] progression", error); });
    }, 300);
    try {
      await invoke("update_download");
      window.clearInterval(timer);
      pending = { version, state: "downloaded", percent: 100 };
      resend();
    } catch (error) {
      window.clearInterval(timer);
      pending = { version, state: "available", percent: 0 };
      fail(shortMessage(error), "download");
    }
  };

  window.setTimeout(() => void check(false), FIRST_CHECK_MS);
  window.setInterval(() => void check(false), NEXT_CHECK_MS);

  return {
    checkForUpdates: () => check(true),
    getPendingUpdate: async () => (pending ? { ...pending } : null),
    confirmUpdateDownload: () => download(),
    quitAndInstall: async () => {
      if (installing || pending?.state !== "downloaded") return;
      installing = true;
      try {
        await save();
        await invoke("update_install");
      } catch (error) {
        fail(shortMessage(error), "download");
      } finally {
        installing = false;
      }
    },
    onUpdateAvailable: (callback) => register(available, callback),
    onUpdateNotAvailable: (callback) => register(none, callback),
    onUpdateDownloadProgress: (callback) => register(progress, callback),
    onUpdateDownloaded: (callback) => register(downloaded, callback),
    onUpdateError: (callback) => register(failed, callback)
  };
}
