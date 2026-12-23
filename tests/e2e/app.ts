// tests/e2e/app.ts
// Lancement de Scriptorium pour les tests automatiques (Playwright).
// Chaque lancement utilise un dossier de donnees temporaire : les vrais projets
// de l'utilisateur ne sont jamais lus ni modifies. Par defaut, le dossier est
// neuf et supprime a la fermeture. Un test de redemarrage peut fournir son
// propre dossier (createDataDir) : il est garde entre deux lancements, puis
// supprime par le test (removeDataDir). Si l'application n'utilise pas ce
// dossier, elle est arretee immediatement et le test echoue.

import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const ROOT = path.resolve(__dirname, '..', '..');
const CHRISTMAS_ANNOUNCE_KEY = 'scriptorium.christmasAnnounceSeen';

export interface LaunchedApp {
  app: ElectronApplication;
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

function kill(app: ElectronApplication): void {
  try {
    app.process().kill();
  } catch {
    // Processus deja arrete.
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
 * Lance Scriptorium. config : contenu initial du fichier de reglages (projets...).
 * options.dataDir : dossier de donnees a reutiliser (garde a la fermeture).
 */
export async function launchApp(config?: Record<string, unknown>, options?: LaunchOptions): Promise<LaunchedApp> {
  if (process.env.SCRIPTORIUM_TEST_TAURI) return launchTauriAsApp(config, options);
  const mainFile = path.join(ROOT, 'dist', 'main', 'main.js');
  if (!fs.existsSync(mainFile)) throw new Error('dist/main/main.js absent : lancez npm run build.');
  const keepDir = options?.dataDir !== undefined;
  const dataDir = options?.dataDir ?? createDataDir();
  const cleanup = (): void => {
    if (!keepDir) removeDataDir(dataDir);
  };

  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === 'string') env[key] = value;
  }
  delete env.SCRIPTORIUM_DEV_SERVER;
  delete env.SCRIPTORIUM_DEBUG;
  delete env.ELECTRON_RUN_AS_NODE;
  env.SCRIPTORIUM_USER_DATA = dataDir;

  let app: ElectronApplication | null = null;
  try {
    if (config) fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify(config), 'utf8');
    app = await electron.launch({ args: [ROOT], cwd: ROOT, env });
    const userData = await app.evaluate(({ app: electronApp }) => electronApp.getPath('userData'));
    if (path.resolve(userData).toLowerCase() !== path.resolve(dataDir).toLowerCase()) {
      kill(app);
      app = null;
      throw new Error('Dossier de donnees inattendu : ' + userData);
    }
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    // Annonce du theme Noel (lot G1) : marquee comme vue, sauf si le test la demande.
    if (!options?.showChristmasAnnounce) {
      await page.evaluate((key) => window.localStorage.setItem(key, '1'), CHRISTMAS_ANNOUNCE_KEY);
    }
    const launched = app;
    return {
      app: launched,
      page,
      dataDir,
      close: async () => {
        try {
          await launched.close();
        } finally {
          cleanup();
        }
      },
      closeAndRead: async () => {
        try {
   await launched.close();
   return readConfig(dataDir);
        } finally {
          cleanup();
        }
      }
    };
  } catch (error) {
    if (app) kill(app);
    cleanup();
    throw error;
  }
}


// Les memes tests sur la version Tauri (variable SCRIPTORIUM_TEST_TAURI).
// app.evaluate est imite : choix de fichier et avertissement de projet.
async function launchTauriAsApp(config?: Record<string, unknown>, options?: LaunchOptions): Promise<LaunchedApp> {
  const tauri = require("../e2e-tauri/app-tauri") as typeof import("../e2e-tauri/app-tauri");
  // Comme sous Electron, rien ne reste d un lancement a l autre.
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
    app: fake as unknown as ElectronApplication,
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
