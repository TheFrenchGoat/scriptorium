// src/renderer/tauri-settings-import.ts
// Lot T11a : la version 1.6.1 (Electron) recopie les reglages de l interface
// dans reglages-interface.json. Sous Tauri, seuls les reglages absents de la
// memoire du navigateur sont repris : un choix fait ensuite est garde.

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

const FILE_NAME = "reglages-interface.json";
const PREFIX = "scriptorium.";

export async function importInterfaceSettings(): Promise<void> {
  try {
    const internals = (window as unknown as { __TAURI_INTERNALS__: { invoke: Invoke } }).__TAURI_INTERNALS__;
    const text = (await internals.invoke("data_read_text", { path: FILE_NAME })) as string | null;
    if (!text) return;
    const parsed = JSON.parse(text) as { values?: Record<string, unknown> };
    for (const [key, value] of Object.entries(parsed.values ?? {})) {
      if (!key.startsWith(PREFIX) || typeof value !== "string") continue;
      if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, value);
    }
  } catch (error) {
    console.error("[reglages]", error);
  }
}
