// tests/e2e/app.ts
// Lancement de Scriptorium pour les tests automatiques (Playwright).
// Chaque lancement utilise un dossier de donnees temporaire : les vrais projets
// de l'utilisateur ne sont jamais lus ni modifies. Par defaut, le dossier est
// neuf et supprime a la fermeture. Un test de redemarrage peut fournir son
// propre dossier (createDataDir) : il est garde entre deux lancements, puis
// supprime par le test (removeDataDir). Si l'application n'utilise pas ce
// dossier, elle est arretee immediatement et le test echoue.

import { type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const ROOT = path.resolve(__dirname, '..', '..');

// Imitation minimale utilisee par les tests : choix de fichier et avertissement.
export interface TestApp {
  evaluate: <R, A = unknown>(fn: (electron: any, arg: A) => R, arg?: A) => Promise<Awaited<R>>;
}

const CHRISTMAS_ANNOUNCE_KEY = 'scriptorium.christmasAnnounceSeen';

export interface LaunchedApp {
  app: TestApp;
  page: Page;
  dataDir: string;
  /** Ferme l'application puis supprime le dossier de donnees (sauf dossier fourni). */
  close: () => Promise<void>;
  /** Ferme l'application, relit config.json (projets enregistres) puis supprime le dossier (sauf dossier fourni). */
  closeAndRead: () => Promise<unknown>;
}

export interface LaunchOptions {
  /** Dossier de donnees existant (createDataDir) : reutilise et garde a la fermeture. */
  dataDir?: string;
  /** Laisse l'annonce du theme Noel s'afficher (sinon elle est marquee comme vue). */
  showChristmasAnnounce?: boolean;
}

/** Cree un dossier de donnees temporaire neuf (chemin reel). */
export function createDataDir(): string {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-e2e-')));
}

/** Supprime un dossier de donnees temporaire (laisse en place s'il est encore verrouille). */
export function removeDataDir(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    // Dossier temporaire laisse en place (fichier encore verrouille).
  }
}

/** Projets ranges dans le dossier projets (un fichier par projet, depuis la 1.5.4), par nom exact. */
function readProjectFiles(dataDir: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const dir = path.join(dataDir, 'projets');
  let fileNames: string[] = [];
  try {
    fileNames = fs.readdirSync(dir);
  } catch {
    return result;
  }
  for (const fileName of fileNames) {
    if (!fileName.toLowerCase().endsWith('.json')) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(dir, fileName), 'utf8')) as unknown;
      if (parsed && typeof parsed === 'object') {
 const name: unknown = Reflect.get(parsed, 'name');
        if (typeof name === 'string') result[name] = Reflect.get(parsed, 'data');
      }
    } catch {
      // Fichier illisible ou en cours de remplacement : ignore.
    }
  }
  return result;
}

/**
 * Contenu de config.json dans le dossier de donnees, ou null s'il est absent ou
 * illisible. Les projets ranges dans le dossier projets (version 1.5.4) sont
 * replaces dans config.projects : les tests lisent les projets comme avant.
 */
export function readConfig(dataDir: string): unknown {
  let config: unknown;
  try {
    config = JSON.parse(fs.readFileSync(path.join(dataDir, 'config.json'), 'utf8')) as unknown;
  } catch {
    return null;
  }
  if (!config || typeof config !== 'object') return null;
  const root = config as Record<string, unknown>;
  const stored = root.projects;
  const inConfig = stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
  return { ...root, projects: { ...inConfig, ...readProjectFiles(dataDir) } };
}

/**
 * Lance Scriptorium (Tauri). config : contenu initial du fichier de reglages.
 * options.dataDir : dossier de donnees a reutiliser (garde a la fermeture).
 */
async function launchAppBase(config?: Record<string, unknown>, options?: LaunchOptions): Promise<LaunchedApp> {
  const tauri = require("../e2e-tauri/app-tauri") as typeof import("../e2e-tauri/app-tauri");
  // Rien ne reste d un lancement a l autre.
  if (options?.dataDir) {
    for (const name of ["test-warning.txt", "test-dialog.txt"]) {
      fs.rmSync(path.join(options.dataDir, name), { force: true });
    }
  }
  const launched = await tauri.launchTauri(config, options);
  const dataDir = launched.dataDir;
  const fake = {
    evaluate: async (fn: (electron: unknown, arg: unknown) => unknown, arg?: unknown): Promise<unknown> => {
      const warning = path.join(dataDir, "test-warning.txt");
      const text = fs.existsSync(warning) ? fs.readFileSync(warning, "utf8") : undefined;
      Reflect.set(globalThis, "scriptoriumProjectWarning", text);
      const dialog: Record<string, unknown> = {};
      const result = await fn({ dialog }, arg);
      const choose = (dialog.showSaveDialog ?? dialog.showOpenDialog) as
        | undefined
        | (() => Promise<{ filePath?: string; filePaths?: string[] }>);
      if (choose) {
        const chosen = await choose();
        const file = chosen.filePath ?? chosen.filePaths?.[0] ?? "";
        fs.writeFileSync(path.join(dataDir, "test-dialog.txt"), file, "utf8");
      }
      return result;
    }
  };
  // Fermeture normale : la fenetre enregistre avant de se fermer.
  const quit = async (): Promise<void> => {
    const gone = launched.page.waitForEvent("close", { timeout: 20000 }).catch(() => undefined);
    await launched.page
      .evaluate(() => {
        type Bridge = { __TAURI_INTERNALS__: { invoke: (name: string) => Promise<unknown> } };
        void (window as unknown as Bridge).__TAURI_INTERNALS__.invoke("test_close");
      })
      .catch(() => undefined);
    await gone;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  };
  return {
    app: fake as unknown as TestApp,
    page: launched.page,
    dataDir,
    close: async () => {
      await quit();
      await launched.close();
    },
    closeAndRead: async () => {
      await quit();
      return launched.closeAndRead();
    }
  };
}

// Les tests des fiches voient toutes les sections (onglet Tout).
export async function launchApp(config?: Record<string, unknown>, options?: LaunchOptions): Promise<LaunchedApp> {
  const launched = await launchAppBase(config, options);
  await launched.page.evaluate(() => {
    window.localStorage.setItem("scriptorium.wbSheet.tab", "all");
    window.localStorage.setItem('scriptorium.tour.seen', '1');
    window.localStorage.setItem('scriptorium.tour.atelier.seen', '1');
    window.dispatchEvent(new CustomEvent("scriptorium:wb-sheet-tab"));
  });
  return launched;
}
