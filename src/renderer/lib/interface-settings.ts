// src/renderer/lib/interface-settings.ts
// Lot 1.6.1 : envoie les reglages de l interface au programme, peu apres le
// demarrage puis a la fermeture.

const PREFIX = "scriptorium.";
const START_DELAY_MS = 3000;

async function send(): Promise<void> {
  try {
    const values: Record<string, string> = {};
    for (let index = 0; index < window.localStorage.length; index++) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(PREFIX)) continue;
      const value = window.localStorage.getItem(key);
      if (value !== null) values[key] = value;
    }
    await window.api.saveInterfaceSettings?.(values);
  } catch (error) {
    console.error("[reglages]", error);
  }
}

export function startInterfaceSettingsMirror(): void {
  window.setTimeout(() => void send(), START_DELAY_MS);
  window.api.onBeforeClose(send);
}
