// tests/e2e-tauri/app-tauri.ts
// Lancement de la version Tauri de Scriptorium pour les tests (lot T3).
// Le programme compile (src-tauri/target/debug/scriptorium.exe) est lance avec
// un dossier de donnees temporaire (SCRIPTORIUM_USER_DATA) et un port de
// debogage WebView2 (SCRIPTORIUM_DEBUG_PORT) ; Playwright s y branche (CDP).
// La memoire du navigateur (localStorage) est rangee dans ce meme dossier :
// les vrais projets et reglages ne sont jamais lus ni modifies.
// Fermeture : le programme est arrete (la fermeture avec enregistrement
// arrivera avec le lot T5, quand Tauri enregistrera des donnees).

import { chromium, type Browser, type Page } from "@playwright/test";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { createDataDir, readConfig, removeDataDir, ROOT } from "../e2e/app";

const EXE = path.join(ROOT, "src-tauri", "target", "debug", "scriptorium.exe");
const CHRISTMAS_ANNOUNCE_KEY = "scriptorium.christmasAnnounceSeen";
const CONNECT_TIMEOUT_MS = 45000;

export interface LaunchedTauri {
  page: Page;
  dataDir: string;
  /** Arrete le programme puis supprime le dossier de donnees (sauf dossier fourni). */
  close: () => Promise<void>;
  /** Arrete le programme, relit config.json puis supprime le dossier (sauf dossier fourni). */
  closeAndRead: () => Promise<unknown>;
}

export interface TauriLaunchOptions {
  /** Dossier de donnees existant (createDataDir) : reutilise et garde a la fermeture. */
  dataDir?: string;
  /** Laisse l annonce du theme Noel s afficher (sinon elle est marquee comme vue). */
  showChristmasAnnounce?: boolean;
}

type TauriWindow = { __TAURI_INTERNALS__?: { invoke: (command: string, args?: unknown) => Promise<unknown> } };

/** Appelle une commande Tauri depuis la page. */
export async function invokeTauri(page: Page, command: string): Promise<unknown> {
  return page.evaluate(async (name) => {
    const internals = (window as unknown as TauriWindow).__TAURI_INTERNALS__;
    if (!internals) throw new Error("pont Tauri absent");
    return internals.invoke(name);
  }, command);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = address && typeof address === "object" ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/** Arrete le programme et les processus WebView2 qu il a lances. */
function killTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
}

async function waitExit(child: ChildProcess, ms: number): Promise<void> {
  const end = Date.now() + ms;
  while (child.exitCode === null && child.signalCode === null && Date.now() < end) {
    await delay(100);
  }
}

async function connect(port: number, child: ChildProcess): Promise<Browser> {
  const end = Date.now() + CONNECT_TIMEOUT_MS;
  let lastError: unknown = null;
  while (Date.now() < end) {
    if (child.exitCode !== null) {
      throw new Error("Scriptorium (Tauri) s est arrete au demarrage, code " + String(child.exitCode));
    }
    try {
      return await chromium.connectOverCDP("http://127.0.0.1:" + String(port), { timeout: 5000 });
    } catch (error) {
      lastError = error;
      await delay(300);
    }
  }
  throw new Error("Connexion a la fenetre Tauri impossible : " + String(lastError));
}

async function mainPage(browser: Browser): Promise<Page> {
  const end = Date.now() + CONNECT_TIMEOUT_MS;
  while (Date.now() < end) {
    for (const context of browser.contexts()) {
      for (const page of context.pages()) {
        if (page.url().startsWith("http")) return page;
      }
    }
    await delay(200);
  }
  throw new Error("Page de Scriptorium introuvable");
}

/**
 * Lance la version Tauri. config : contenu initial du fichier de reglages.
 * options.dataDir : dossier de donnees a reutiliser (garde a la fermeture).
 */
export async function launchTauri(config?: Record<string, unknown>, options?: TauriLaunchOptions): Promise<LaunchedTauri> {
  if (!fs.existsSync(EXE)) throw new Error("Programme Tauri absent : compilez src-tauri (cargo build).");
  const keepDir = options?.dataDir !== undefined;
  const dataDir = options?.dataDir ?? createDataDir();
  const cleanup = (): void => {
    if (!keepDir) removeDataDir(dataDir);
  };

  let child: ChildProcess | null = null;
  let browser: Browser | null = null;
  try {
    if (config) fs.writeFileSync(path.join(dataDir, "config.json"), JSON.stringify(config), "utf8");
    const port = await freePort();
    const env: Record<string, string> = {};
    for (const [key, value] of Object.entries(process.env)) {
      if (typeof value === "string") env[key] = value;
    }
    delete env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS;
    delete env.WEBVIEW2_USER_DATA_FOLDER;
    env.SCRIPTORIUM_USER_DATA = dataDir;
    env.SCRIPTORIUM_DEBUG_PORT = String(port);
    child = spawn(EXE, [], { cwd: ROOT, env, stdio: "ignore", windowsHide: false });
    browser = await connect(port, child);
    const page = await mainPage(browser);
    await page.waitForLoadState("domcontentloaded");
    // Lot T7a : window.api est installe apres le chargement du module Tauri.
    await page.waitForFunction(() => "api" in window);
    const userData = await invokeTauri(page, "user_data_path");
    if (typeof userData !== "string" || path.resolve(userData).toLowerCase() !== path.resolve(dataDir).toLowerCase()) {
      throw new Error("Dossier de donnees inattendu : " + String(userData));
    }
    if (!options?.showChristmasAnnounce) {
      await page.evaluate((key) => window.localStorage.setItem(key, "1"), CHRISTMAS_ANNOUNCE_KEY);
    await page.evaluate(() => window.localStorage.setItem("scriptorium.tour.seen", "1"));
    await page.evaluate(() => window.localStorage.setItem("scriptorium.tour.atelier.seen", "1"));
    }
    const running = child;
    const connected = browser;
    const stop = async (): Promise<void> => {
      try {
        await connected.close();
      } catch {
        // Deja deconnecte.
      }
      killTree(running);
      await waitExit(running, 10000);
      await delay(500);
    };
    return {
      page,
      dataDir,
      close: async () => {
        try {
          await stop();
        } finally {
          cleanup();
        }
      },
      closeAndRead: async () => {
        try {
          await stop();
          return readConfig(dataDir);
        } finally {
          cleanup();
        }
      }
    };
  } catch (error) {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Deja deconnecte.
      }
    }
    if (child) {
      killTree(child);
      await waitExit(child, 10000);
    }
    cleanup();
    throw error;
  }
}
