// src/renderer/tauri-grammar.ts
// Lot T10 : correcteur LanguageTool sous Tauri (memes regles que la version
// Electron). Rust lance Java et transmet les requetes.
import { mainMessage, type MainTextKey } from "../shared/main-texts";
import type { GrammarInstallProgress, GrammarMatch, GrammarPrefs, JavaInfo, ScriptoriumApi } from "../shared/types";

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;
type Settings = { get(key: string): Promise<unknown>; set(values: Record<string, unknown>): Promise<void> };
type Event = { type: string; phase?: GrammarInstallProgress["phase"]; percent?: number };
type RawMatch = {
  offset?: number;
  length?: number;
  message?: string;
  shortMessage?: string;
  rule?: { id?: string };
  replacements?: { value: string }[];
};

const MAX_CHUNK = 20000;
const COOLDOWN_MS = 15000;

function translate(error: unknown): Error {
  const parts = String(error).split("|");
  const code = parts[0] ?? "";
  if (code === "curl") {
    const network: Record<string, MainTextKey> = {
      "6": "netNotFound", "7": "netRefused", "18": "netReset", "56": "netReset",
      "28": "netTimeout", "35": "netCertificate", "60": "netCertificate"
    };
    const key = network[parts[1] ?? ""];
    return new Error(key ? mainMessage(key) : mainMessage("ltDownloadHttp", { status: parts[2] ?? "" }));
  }
  if (code === "ltServerExited") {
    const detail = parts.slice(2).join("|");
    const more = detail ? mainMessage("ltServerDetail", { detail }) : mainMessage("ltServerNoStderr");
    return new Error(mainMessage("ltServerExited", { code: parts[1] ?? "" }) + " " + more);
  }
  if (code === "ltTarFailed") return new Error(mainMessage("ltTarFailed", { code: parts[1] ?? "" }));
  if (code.startsWith("lt")) return new Error(mainMessage(code as MainTextKey));
  return new Error(String(error));
}

// Longs textes coupes entre deux paragraphes, lignes ou phrases.
function split(text: string): { start: number; text: string }[] {
  const chunks: { start: number; text: string }[] = [];
  const newline = String.fromCharCode(10);
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + MAX_CHUNK);
    if (end < text.length) {
      const minimum = start + MAX_CHUNK / 2;
      const paragraph = text.lastIndexOf(newline + newline, end);
      const line = text.lastIndexOf(newline, end);
      const sentence = text.lastIndexOf(". ", end);
      if (paragraph > minimum) end = paragraph + 2;
      else if (line > minimum) end = line + 1;
      else if (sentence > minimum) end = sentence + 2;
    }
    chunks.push({ start, text: text.slice(start, end) });
    start = end;
  }
  return chunks;
}

export function createGrammarApi(invoke: Invoke, settings: Settings): Partial<ScriptoriumApi> {
  const prefs = async (): Promise<GrammarPrefs> => (await settings.get("grammarPrefs")) as GrammarPrefs;
  const savePath = async (folder: string): Promise<void> => {
    await settings.set({ grammarPrefs: { ...(await prefs()), languageToolPath: folder } });
  };
  const progress = new Set<(data: GrammarInstallProgress) => void>();
  const stopped = new Set<() => void>();
  let starting: Promise<{ port: number }> | null = null;
  let failure: { key: string; time: number; error: Error } | null = null;
  // Port reellement utilise, et arrets recents (pour ne pas relancer en boucle).
  let activePort: number | null = null;
  const stops: number[] = [];

  // Rust appelle cette fonction pour la progression et l arret du serveur.
  (window as unknown as { __scriptoriumGrammar: (event: Event) => void }).__scriptoriumGrammar = (event) => {
    if (event.type === "stopped") {
      activePort = null;
      stops.push(Date.now());
      stopped.forEach((callback) => callback());
    } else if (event.phase) {
      const data = { phase: event.phase, percent: event.percent ?? 0 };
      progress.forEach((callback) => callback(data));
    }
  };

  const start = async (): Promise<{ port: number }> => {
    const current = await prefs();
    const folder = current.languageToolPath;
    if (!folder) throw new Error(mainMessage("ltNoFolder"));
    const key = folder + "|" + current.port;
    if (failure && failure.key === key && Date.now() - failure.time < COOLDOWN_MS) throw failure.error;
    while (stops.length > 0 && Date.now() - (stops[0] ?? 0) > 120000) stops.shift();
    if (stops.length >= 3) throw new Error(mainMessage("ltServerNoResponse"));
    try {
      const port = (await invoke("lt_start", { folder, port: current.port })) as number;
      failure = null;
      activePort = port;
      return { port };
    } catch (error) {
      failure = { key, time: Date.now(), error: translate(error) };
      throw failure.error;
    }
  };

  return {
    checkJavaAvailable: async () => (await invoke("lt_java")) as JavaInfo,
    startGrammarServer: () => {
      if (!starting) {
        starting = start().finally(() => {
          starting = null;
        });
      }
      return starting;
    },
    checkGrammar: async (text, language) => {
      const current = await prefs();
      const results: GrammarMatch[] = [];
      const chosen = language || "fr";
      for (const chunk of split(text || "")) {
        if (!chunk.text.trim()) continue;
        const params = new URLSearchParams({ text: chunk.text, language: chosen, enabledOnly: "false" });
        if (chosen === "auto") params.set("preferredVariants", "en-US,de-DE,pt-PT,ca-ES");
        if (current.picky !== false) params.set("level", "picky");
        let reply: { status: number; body: string };
        try {
          reply = (await invoke("lt_check", { port: activePort ?? current.port, body: params.toString() })) as typeof reply;
        } catch (error) {
          throw translate(error);
        }
        if (reply.status !== 200) throw new Error(mainMessage("ltHttpResponse", { status: reply.status }));
        const data = JSON.parse(reply.body) as { matches?: RawMatch[] };
        for (const match of data.matches ?? []) {
          if (typeof match.offset !== "number" || typeof match.length !== "number") continue;
          results.push({
            offset: match.offset + chunk.start,
            length: match.length,
            message: match.shortMessage || match.message || "",
            ruleId: match.rule?.id ?? "",
            replacements: (match.replacements ?? []).slice(0, 5).map((entry) => entry.value)
          });
        }
      }
      return results;
    },
    selectLanguageToolFolder: async () => {
      const title = mainMessage("dialogSelectLanguageToolFolder");
      const chosen = (await invoke("lt_pick_folder", { title })) as { folder: string; jar: boolean } | null;
      if (!chosen) return { canceled: true };
      if (!chosen.jar) return { canceled: false, valid: false };
      failure = null;
      await savePath(chosen.folder);
      return { canceled: false, valid: true, folderPath: chosen.folder };
    },
    installLanguageToolAuto: async () => {
      const configured = (await prefs()).languageToolPath ?? "";
      let folder: string;
      try {
        folder = (await invoke("lt_install", { configured })) as string;
      } catch (error) {
        throw translate(error);
      }
      failure = null;
      await savePath(folder);
      return { success: true, folderPath: folder };
    },
    onGrammarInstallProgress: (callback) => {
      progress.add(callback);
      return () => {
        progress.delete(callback);
      };
    },
    onGrammarServerStopped: (callback) => {
      stopped.add(callback);
      return () => {
        stopped.delete(callback);
      };
    }
  };
}
