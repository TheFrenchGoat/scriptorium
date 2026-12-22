// src/main/interface-settings.ts
// Lot 1.6.1 : la version 1.7 ne peut pas lire la memoire du navigateur
// d Electron. Les reglages de l interface sont donc recopies dans
// reglages-interface.json, a cote de config.json.

import path from "node:path";
import { app, ipcMain } from "electron";
import { writeFileAtomic } from "./backup-files";

const FILE_NAME = "reglages-interface.json";
const PREFIX = "scriptorium.";
const MAX_VALUE_LENGTH = 100000;

let queue: Promise<void> = Promise.resolve();

export function registerInterfaceSettingsIpc(): void {
  ipcMain.handle("interface:save-settings", (_event, input: unknown) => {
    if (!input || typeof input !== "object") return;
    const values: Record<string, string> = {};
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith(PREFIX) && typeof value === "string" && value.length <= MAX_VALUE_LENGTH) {
        values[key] = value;
      }
    }
    const content = JSON.stringify({ format: 1, savedAt: new Date().toISOString(), values }, null, 2);
    const file = path.join(app.getPath("userData"), FILE_NAME);
    queue = queue.then(() => writeFileAtomic(file, content)).catch((error: unknown) => {
      console.error("[reglages]", error);
    });
    return queue;
  });
}
