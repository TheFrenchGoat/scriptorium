// tests/e2e/rangement-partage.spec.ts
// Lot T5b : rangement des projets partage, sur un dossier temporaire.
import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createProjectStorage, projectFileName, type ProjectDisk } from "../../src/shared/project-storage";

function setup(state: Record<string, unknown>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scriptorium-t5b-"));
  const full = (p: string) => path.join(root, p);
  const control = { failWrites: false, failList: false, writes: [] as string[] };
  const disk: ProjectDisk = {
    readText: async (p) => (fs.existsSync(full(p)) ? fs.readFileSync(full(p), "utf8") : null),
    writeText: async (p, content) => {
      if (control.failWrites) throw new Error("disque plein");
      fs.mkdirSync(path.dirname(full(p)), { recursive: true });
      fs.writeFileSync(full(p), content, "utf8");
      control.writes.push(p);
    },
    list: async (p) => {
      if (control.failList) throw new Error("illisible");
      return fs.readdirSync(full(p), { withFileTypes: true }).map((e) => ({ name: e.name, isFile: e.isFile() }));
    },
    exists: async (p) => fs.existsSync(full(p)),
    mkdir: async (p) => {
      fs.mkdirSync(full(p), { recursive: true });
    },
    rename: async (from, to) => {
      if (fs.existsSync(full(to))) throw new Error("destination deja presente");
      fs.renameSync(full(from), full(to));
    }
  };
  const settings = {
    get: async (key: string) => state[key],
    set: async (values: Record<string, unknown>) => {
      Object.assign(state, values);
    }
  };
  fs.writeFileSync(full("config.json"), JSON.stringify(state), "utf8");
  const open = () => createProjectStorage(disk, settings);
  const files = () => fs.readdirSync(full("projets")).filter((n) => n.endsWith(".json")).sort();
  const deleted = () => (fs.existsSync(full("projets/supprimes")) ? fs.readdirSync(full("projets/supprimes")) : []);
  const clean = () => fs.rmSync(root, { recursive: true, force: true });
  return { root, full, control, open, files, deleted, clean };
}

const projet = (texte: string) => ({ chapters: { Un: texte } });

test("noms de fichiers identiques a la version Electron", async () => {
  const accent = String.fromCharCode(233);
  const names = ["Mon roman", "mon roman", "Et" + accent + " / 2 : suite?", "...", "a".repeat(60), String.fromCharCode(55357, 56836)];
  for (const name of names) {
    let simple = name.normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
    const trim = (t: string) => t.split("-").filter((x, i, all) => x !== "" || (all.slice(0, i).some(Boolean) && all.slice(i + 1).some(Boolean))).join("-");
    simple = trim(trim(simple).slice(0, 40)) || "projet";
    const digest = createHash("sha256").update(name, "utf8").digest("hex").slice(0, 12);
    expect(await projectFileName(name)).toBe(simple + "-" + digest + ".json");
  }
});

test("transfert depuis config.json : copie, fichiers, relecture", async () => {
  const state: Record<string, unknown> = { projects: { B: projet("b"), A: projet("a") }, projectFilesMigrated: false, projectOrder: [] };
  const env = setup(state);
  try {
    const storage = env.open();
    expect(await storage.start()).toEqual({ damaged: [], transferred: 2, legacy: false, unavailable: false });
    expect(state.projects).toEqual({});
    expect(state.projectOrder).toEqual(["B", "A"]);
    expect(env.files().length).toBe(2);
    expect(fs.readFileSync(env.full("config.avant-1.5.4.json"), "utf8")).toBe(fs.readFileSync(env.full("config.json"), "utf8"));
    const again = await env.open().getAllProjects();
    expect(Object.keys(again)).toEqual(["B", "A"]);
    expect(again).toEqual({ B: projet("b"), A: projet("a") });
  } finally {
    env.clean();
  }
});

test("enregistrement : seuls les projets modifies, renommage et suppression sans effacement", async () => {
  const state: Record<string, unknown> = { projects: {}, projectFilesMigrated: true, projectOrder: [] };
  const env = setup(state);
  try {
    const storage = env.open();
    await storage.saveAllProjects({ A: projet("a"), B: projet("b") });
    env.control.writes.length = 0;
    await storage.saveAllProjects({ A: projet("a"), B: projet("b2") });
    expect(env.control.writes).toEqual(["projets/" + (await projectFileName("B"))]);
    env.control.writes.length = 0;
    await storage.saveProjectChapter("A", "Deux", "texte");
    expect(env.control.writes).toEqual(["projets/" + (await projectFileName("A"))]);
    await storage.saveAllProjects({ C: projet("b2") });
    expect(env.files()).toEqual([await projectFileName("C")]);
    expect(env.deleted().length).toBe(2);
    expect(state.projectOrder).toEqual(["C"]);
    await expect(storage.saveProjectChapter("A", "Un", "x")).rejects.toThrow();
    expect(await env.open().getAllProjects()).toEqual({ C: projet("b2") });
  } finally {
    env.clean();
  }
});

test("echec d ecriture : rien n est deplace, nouvel essai ensuite", async () => {
  const state: Record<string, unknown> = { projects: {}, projectFilesMigrated: true, projectOrder: [] };
  const env = setup(state);
  try {
    const storage = env.open();
    await storage.saveAllProjects({ A: projet("a") });
    env.control.failWrites = true;
    await expect(storage.saveAllProjects({ B: projet("a") })).rejects.toThrow("disque plein");
    expect(env.files()).toEqual([await projectFileName("A")]);
    env.control.failWrites = false;
    await storage.saveAllProjects({ B: projet("a") });
    await storage.waitForWrites(1000);
    expect(storage.hasPendingWrites()).toBe(false);
    expect(env.files()).toContain(await projectFileName("B"));
  } finally {
    env.clean();
  }
});

test("fichier abime mis de cote, dossier illisible signale", async () => {
  const state: Record<string, unknown> = { projects: {}, projectFilesMigrated: true, projectOrder: [] };
  const env = setup(state);
  try {
    await env.open().saveAllProjects({ A: projet("a") });
    fs.writeFileSync(env.full("projets/casse.json"), "{ pas du json", "utf8");
    const storage = env.open();
    expect((await storage.start()).damaged).toEqual(["casse.json"]);
    expect(Object.keys(await storage.getAllProjects())).toEqual(["A"]);
    expect(fs.readdirSync(env.full("projets")).some((n) => n.startsWith("casse.json.abime-"))).toBe(true);
    env.control.failList = true;
    const blocked = env.open();
    expect((await blocked.start()).unavailable).toBe(true);
    expect(await blocked.getAllProjects()).toEqual({});
    expect(env.files()).toEqual([await projectFileName("A")]);
  } finally {
    env.clean();
  }
});
