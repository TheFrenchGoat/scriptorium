// src/shared/settings-store.ts
// Lot T5c : reglages dans config.json, meme fichier et meme format que la
// version Electron. Un fichier illisible n est jamais remplace.

export interface SettingsDisk {
  readText(path: string): Promise<string | null>;
  writeText(path: string, content: string): Promise<void>;
}

const CONFIG_FILE = "config.json";
const QUOTE = String.fromCharCode(39);
const FONT = QUOTE + "Roboto" + QUOTE + ", sans-serif";

function defaults(): Record<string, unknown> {
  return {
    projects: {},
    uiState: {},
    theme: "dark",
    currentProject: null,
    language: "fr",
    editorPrefs: {
      width: 800,
      fontFamily: FONT,
      lineHeight: 1.6,
      uiFontSize: 14,
      uiFontFamily: FONT,
      timerSoundEnabled: true,
      timerVolume: 0.5,
      timerSoundId: "chime",
      marginLeft: 80,
      marginRight: 80,
      firstLineIndent: 0,
      sessionConcentrationScale: 10,
      sessionEnergyScale: 10
    },
    writingStats: { projects: {} },
    grammarPrefs: { enabled: false, languageToolPath: null, port: 8081, picky: true },
    nativeSpellcheckEnabled: true,
    projectFilesMigrated: false,
    projectOrder: []
  };
}

export function createSettingsStore(disk: SettingsDisk) {
  let cache: Record<string, unknown> | null = null;
  let chain: Promise<unknown> = Promise.resolve();

  async function load(): Promise<Record<string, unknown>> {
    if (cache) return cache;
    const text = await disk.readText(CONFIG_FILE);
    const parsed: unknown = text === null ? {} : JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("config.json illisible");
    }
    cache = { ...defaults(), ...(parsed as Record<string, unknown>) };
    return cache;
  }

  // Lectures et ecritures passent une par une.
  function queue<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task, task);
    chain = run.catch(() => undefined);
    return run;
  }

  return {
    get(key: string): Promise<unknown> {
      return queue(async () => {
        const value = (await load())[key];
        return value === undefined ? undefined : (JSON.parse(JSON.stringify(value)) as unknown);
      });
    },
    set(values: Record<string, unknown>): Promise<void> {
      const copy = JSON.parse(JSON.stringify(values)) as Record<string, unknown>;
      return queue(async () => {
        const next = { ...(await load()), ...copy };
        await disk.writeText(CONFIG_FILE, JSON.stringify(next, null, String.fromCharCode(9)));
        cache = next;
      });
    }
  };
}
