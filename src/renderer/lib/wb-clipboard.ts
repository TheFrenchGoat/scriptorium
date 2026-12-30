// src/renderer/lib/wb-clipboard.ts
// Copier, couper et coller des fiches et des dossiers dans l atelier.
// Le presse-papiers est garde quand l atelier est referme.
import { wbFolderPath } from "../../shared/wb-folders";
import type { EditorController } from "../components/editor/useEditorController";

interface WbClipboard {
  cut: boolean;
  ids: string[];
}

let clipboard: WbClipboard | null = null;

export const hasWbClipboard = (): boolean => clipboard !== null;
export const isWbCut = (id: string): boolean => Boolean(clipboard?.cut && clipboard.ids.includes(id));

export function setWbClipboard(ids: string[], cut: boolean): void {
  clipboard = { ids, cut };
}

/** Premier nom de dossier libre a cet endroit : « Nom », « Nom (2) »... */
export function freeFolderName(controller: EditorController, base: string, parent: string | null): string {
  const taken = new Set(
    (controller.data().wbFolders ?? [])
      .filter((folder) => (folder.parentId ?? null) === parent)
      .map((folder) => folder.name.toLocaleLowerCase())
  );
  let name = base;
  for (let index = 2; taken.has(name.toLocaleLowerCase()); index += 1) name = base + " (" + String(index) + ")";
  return name;
}

const isFolder = (controller: EditorController, id: string): boolean =>
  (controller.data().wbFolders ?? []).some((folder) => folder.id === id);

function copySheet(controller: EditorController, id: string, target: string | null): string | null {
  const newId = controller.duplicateWbItem(id);
  if (newId) controller.setWbItemFolder(newId, target);
  return newId;
}

function copyFolder(controller: EditorController, id: string, target: string | null): string | null {
  const all = controller.data().wbFolders ?? [];
  const source = all.find((folder) => folder.id === id);
  // Pas de copie d un dossier dans lui-meme.
  if (!source || wbFolderPath(all, target).some((folder) => folder.id === id)) return null;
  const inside = Object.values(controller.data().world ?? {}).filter((item) => item.folderId === id).map((item) => item.id);
  const children = all.filter((folder) => folder.parentId === id).map((folder) => folder.id);
  const created = controller.addWbFolder(freeFolderName(controller, source.name, target), target);
  if (!created) return null;
  inside.forEach((itemId) => copySheet(controller, itemId, created));
  children.forEach((childId) => copyFolder(controller, childId, created));
  return created;
}

/** Colle dans le dossier indique, en une seule etape a annuler. Renvoie ce qui a ete cree. */
export function pasteWbClipboard(controller: EditorController, target: string | null): string[] {
  const clip = clipboard;
  if (!clip) return [];
  const world = controller.data().world ?? {};
  const ids = clip.ids.filter((id) => Boolean(world[id]) || isFolder(controller, id));
  if (clip.cut) {
    clipboard = null;
    controller.moveWbEntries(ids.filter((id) => Boolean(world[id])), ids.filter((id) => !world[id]), target);
    return [];
  }
  const made: string[] = [];
  controller.wbBatch("wbHistItemCreate", () => {
    ids.forEach((id) => {
      const created = isFolder(controller, id) ? copyFolder(controller, id, target) : copySheet(controller, id, target);
      if (created) made.push(created);
    });
  });
  return made;
}
