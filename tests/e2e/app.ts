// tests/e2e/app.ts
// Lancement de Scriptorium pour les tests automatiques (Playwright).
// Chaque lancement utilise un dossier de donnees temporaire, neuf, supprime a
// la fermeture : les vrais projets de l'utilisateur ne sont jamais lus ni
// modifies. Si l'application n'utilise pas ce dossier, elle est arretee
// immediatement et le test echoue.

import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const ROOT = path.resolve(__dirname, '..', '..');

export interface LaunchedApp {
  app: ElectronApplication;
  page: Page;
  dataDir: string;
  /** Ferme l'application puis supprime le dossier de donnees. */
  close: () => Promise<void>;
  /** Ferme l'application, relit config.json (projets enregistres) puis supprime le dossier. */
  closeAndRead: () => Promise<unknown>;
}

function removeDir(dir: string): void {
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

/** Lance Scriptorium. config : contenu initial du fichier de reglages (projets...). */
export async function launchApp(config?: Record<string, unknown>): Promise<LaunchedApp> {
  const mainFile = path.join(ROOT, 'dist', 'main', 'main.js');
  if (!fs.existsSync(mainFile)) throw new Error('dist/main/main.js absent : lancez npm run build.');
  const dataDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'scriptorium-e2e-')));
  if (config) fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify(config), 'utf8');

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
    app = await electron.launch({ args: [ROOT], cwd: ROOT, env });
    const userData = await app.evaluate(({ app: electronApp }) => electronApp.getPath('userData'));
    if (path.resolve(userData).toLowerCase() !== path.resolve(dataDir).toLowerCase()) {
      kill(app);
      app = null;
      throw new Error('Dossier de donnees inattendu : ' + userData);
    }
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    const launched = app;
    return {
      app: launched,
      page,
      dataDir,
      close: async () => {
 try {
   await launched.close();
 } finally {
   removeDir(dataDir);
        }
      },
      closeAndRead: async () => {
        try {
   await launched.close();
   return readConfig(dataDir);
        } finally {
          removeDir(dataDir);
        }
      }
    };
  } catch (error) {
    if (app) kill(app);
    removeDir(dataDir);
    throw error;
  }
}
