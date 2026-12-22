// tests/e2e-tauri/disque-tauri.spec.ts
// Lot T5a : lecture et ecriture Tauri dans un dossier de donnees temporaire.
import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { launchTauri } from "./app-tauri";

type TauriWindow = { __TAURI_INTERNALS__?: { invoke: (command: string, args?: unknown) => Promise<unknown> } };

function call(page: Page, command: string, args: Record<string, string>): Promise<unknown> {
  return page.evaluate(async (input) => {
    const internals = (window as unknown as TauriWindow).__TAURI_INTERNALS__;
    if (!internals) throw new Error("pont Tauri absent");
    return internals.invoke(input.command, input.args);
  }, { command, args });
}

test("Tauri : disque limite au dossier de donnees, sans perte", async () => {
  test.setTimeout(150000);
  const app = await launchTauri();
  try {
    const page = app.page;
    const texte = "Ete " + String.fromCharCode(233, 224, 231, 8217) + " fin";
    const fichier = "essai/un.json";
    const surDisque = path.join(app.dataDir, "essai", "un.json");

    expect(await call(page, "data_read_text", { path: fichier })).toBeNull();
    expect(await call(page, "data_list", { path: "essai" })).toEqual([]);
    await call(page, "data_write_text", { path: fichier, content: "ancien" });
    await call(page, "data_write_text", { path: fichier, content: texte });
    expect(await call(page, "data_read_text", { path: fichier })).toBe(texte);
    expect(fs.readFileSync(surDisque, "utf8")).toBe(texte);
    expect(await call(page, "data_exists", { path: fichier })).toBe(true);
    expect(await call(page, "data_list", { path: "essai" })).toEqual([{ name: "un.json", isFile: true }]);

    await call(page, "data_mkdir", { path: "essai/supprimes" });
    await call(page, "data_write_text", { path: "essai/deux.json", content: "deux" });
    await expect(call(page, "data_rename", { from: "essai/deux.json", to: fichier })).rejects.toThrow();
    expect(fs.readFileSync(surDisque, "utf8")).toBe(texte);
    await call(page, "data_rename", { from: fichier, to: "essai/supprimes/un.json" });
    expect(await call(page, "data_exists", { path: fichier })).toBe(false);
    expect(await call(page, "data_read_text", { path: "essai/supprimes/un.json" })).toBe(texte);
    expect(fs.readdirSync(path.join(app.dataDir, "essai")).sort()).toEqual(["deux.json", "supprimes"]);

    const nom = "hors-t5a-" + path.basename(app.dataDir) + ".txt";
    const refus = ["", "../" + nom, "a/../../" + nom, "/" + nom, "C:/" + nom, nom + ":flux"];
    for (const chemin of refus) {
      await expect(call(page, "data_write_text", { path: chemin, content: "x" })).rejects.toThrow();
      await expect(call(page, "data_read_text", { path: chemin })).rejects.toThrow();
    }
    expect(fs.existsSync(path.join(app.dataDir, "..", nom))).toBe(false);
  } finally {
    await app.close();
  }
});
