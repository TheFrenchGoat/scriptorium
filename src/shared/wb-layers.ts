// Calques des cartes : liste, ordre, contenu et rangement des elements.
import { WB_BASE_LAYERS, type WbBaseLayer, type WbDrawing, type WbLayer } from "./wb-draw";

export type WbKind = "strokes" | "stamps" | "walls" | "texts" | "floors" | "items" | "lands" | "zones" | "paths" | "towns";
export interface WbSel { kind: WbKind; index: number }

// Du plus haut au plus bas dans un meme calque.
export const WB_KINDS: readonly WbKind[] = ["items", "texts", "stamps", "walls", "paths", "strokes", "zones", "towns", "floors", "lands"];
export const WB_LIMITS: Record<WbKind, number> = { strokes: 2000, stamps: 3000, walls: 3000, texts: 1000, floors: 1000, items: 3000, lands: 200, zones: 200, paths: 1000, towns: 200 };
export const WB_MAX_LAYERS = 30;
const HOME: Record<WbKind, WbBaseLayer> = { strokes: "terrain", paths: "terrain", towns: "terrain", lands: "terrain", zones: "zones", stamps: "stamps", walls: "walls", floors: "floors", items: "items", texts: "texts" };

type Entry = Record<string, unknown> & { l?: string };
const listOf = (drawing: WbDrawing, kind: WbKind): Entry[] => (drawing[kind] ?? []) as unknown as Entry[];
const withLists = (drawing: WbDrawing, change: (list: Entry[], kind: WbKind) => Entry[]): WbDrawing => {
  const next = { ...drawing } as unknown as Record<string, unknown>;
  for (const kind of WB_KINDS) {
    const before = listOf(drawing, kind);
    if (before.length === 0) continue;
    const after = change(before, kind);
    if (after !== before) next[kind] = after;
  }
  return next as unknown as WbDrawing;
};

// Les calques, du plus haut au plus bas. Le premier est toujours celui des fiches.
export function wbLayers(drawing: WbDrawing): readonly WbLayer[] {
  return drawing.layers ?? WB_BASE_LAYERS.map((id) => ({ id }));
}

const homeIn = (layers: readonly WbLayer[], kind: WbKind): string => (layers.some((layer) => layer.id === HOME[kind]) ? HOME[kind] : layers[layers.length - 1]?.id ?? HOME[kind]);

function layerIn(layers: readonly WbLayer[], entry: Entry, kind: WbKind): string {
  return entry.l !== undefined && layers.some((layer) => layer.id === entry.l) ? entry.l : homeIn(layers, kind);
}

export function wbLayerOfSel(drawing: WbDrawing, sel: WbSel): string | null {
  const entry = listOf(drawing, sel.kind)[sel.index];
  return entry ? layerIn(wbLayers(drawing), entry, sel.kind) : null;
}

// Calque qui recevra un nouvel element : celui en cours, sinon celui de son genre.
export function wbTargetLayer(drawing: WbDrawing, kind: WbKind, active: string | null): string {
  const layers = wbLayers(drawing);
  return active !== null && layers.some((layer) => layer.id === active) ? active : homeIn(layers, kind);
}

export interface WbPart { drawing: WbDrawing; index: Record<WbKind, number[]>; count: number }

const split = new WeakMap<WbDrawing, Record<string, WbPart>>();

// Separe le dessin par calque, en gardant le numero d origine de chaque element.
// Un dessin n est jamais modifie sur place : le resultat est garde en memoire.
export function splitWb(drawing: WbDrawing): Record<string, WbPart> {
  const before = split.get(drawing);
  if (before) return before;
  const layers = wbLayers(drawing);
  const parts: Record<string, WbPart> = {};
  for (const layer of layers) parts[layer.id] = { drawing: { strokes: [], stamps: [] }, index: { strokes: [], stamps: [], walls: [], texts: [], floors: [], items: [], lands: [], zones: [], paths: [], towns: [] }, count: 0 };
  for (const kind of WB_KINDS) {
    listOf(drawing, kind).forEach((entry, n) => {
      const part = parts[layerIn(layers, entry, kind)];
      if (!part) return;
      const target = part.drawing as unknown as Record<string, Entry[]>;
      (target[kind] ??= []).push(entry);
      part.index[kind].push(n);
      part.count += 1;
    });
  }
  split.set(drawing, parts);
  return parts;
}

const sameList = (a: readonly unknown[] = [], b: readonly unknown[] = []): boolean => a === b || (a.length === b.length && a.every((entry, n) => entry === b[n]));

// Vrai si deux calques contiennent exactement les memes elements.
export const sameWbPart = (a: WbDrawing, b: WbDrawing): boolean => WB_KINDS.every((kind) => sameList(a[kind], b[kind]));
export const sameWbList = sameList;

// Range les elements ajoutes entre deux etats dans le calque en cours.
export function fileWb(before: WbDrawing, after: WbDrawing, active: string | null): WbDrawing {
  return withLists(after, (list, kind) => {
    const from = listOf(before, kind).length;
    const id = wbTargetLayer(after, kind, active);
    if (list.length <= from || id === HOME[kind]) return list;
    return list.map((entry, n) => (n < from ? entry : { ...entry, l: id }));
  });
}

export function sendWbTo(drawing: WbDrawing, sels: readonly WbSel[], id: string): WbDrawing {
  return withLists(drawing, (list, kind) => {
    const chosen = new Set(sels.filter((sel) => sel.kind === kind).map((sel) => sel.index));
    return chosen.size === 0 ? list : list.map((entry, n) => (chosen.has(n) ? { ...entry, l: id } : entry));
  });
}

export function changeWbLayer(drawing: WbDrawing, id: string, change: Partial<Omit<WbLayer, "id">>): WbDrawing {
  return { ...drawing, layers: wbLayers(drawing).map((layer) => {
    if (layer.id !== id) return layer;
    const next: WbLayer = { ...layer, ...change };
    if (!next.h) delete next.h;
    if (!next.k) delete next.k;
    if (!next.n) delete next.n;
    if (next.o === undefined || next.o >= 100) delete next.o;
    if (!next.m?.length) { delete next.m; delete next.x; }
    if (!next.x) delete next.x;
    return next;
  }) };
}

function freshId(layers: readonly WbLayer[]): string {
  let n = layers.length;
  while (layers.some((layer) => layer.id === "c" + String(n))) n += 1;
  return "c" + String(n);
}

// Ajoute un calque au-dessus du calque donne, ou tout en haut.
export function addWbLayer(drawing: WbDrawing, name: string, above: string | null): { drawing: WbDrawing; id: string } | null {
  const layers = [...wbLayers(drawing)];
  if (layers.length >= WB_MAX_LAYERS) return null;
  const id = freshId(layers);
  const at = layers.findIndex((layer) => layer.id === above);
  layers.splice(Math.max(1, at), 0, { id, n: name });
  return { drawing: { ...drawing, layers }, id };
}

export function copyWbLayer(drawing: WbDrawing, id: string, name: string): { drawing: WbDrawing; id: string } | null {
  const added = addWbLayer(drawing, name, id);
  const source = wbLayers(drawing).find((layer) => layer.id === id);
  if (!added || !source) return null;
  const layers = wbLayers(drawing);
  let full = false;
  const next = withLists(added.drawing, (list, kind) => {
    const copies = list.filter((entry) => layerIn(layers, entry, kind) === id).map((entry) => ({ ...entry, l: added.id }));
    if (list.length + copies.length > WB_LIMITS[kind]) full = true;
    return copies.length > 0 ? list.concat(copies) : list;
  });
  return full ? null : { drawing: changeWbLayer(next, added.id, { o: source.o, m: source.m, x: source.x }), id: added.id };
}

// Retire un calque et tout son contenu. Le dernier calque ne peut pas etre retire.
export function dropWbLayer(drawing: WbDrawing, id: string): WbDrawing | null {
  const layers = wbLayers(drawing);
  if (id === "pins" || layers.length <= 2) return null;
  const next = withLists(drawing, (list, kind) => list.filter((entry) => layerIn(layers, entry, kind) !== id));
  return { ...next, layers: layers.filter((layer) => layer.id !== id) };
}

// Place un calque juste au-dessus ou juste au-dessous d un autre.
export function moveWbLayer(drawing: WbDrawing, id: string, target: string, below: boolean): WbDrawing {
  const layers = wbLayers(drawing);
  const moving = layers.find((layer) => layer.id === id);
  if (!moving || id === "pins" || id === target) return drawing;
  const rest = layers.filter((layer) => layer.id !== id);
  const at = rest.findIndex((layer) => layer.id === target);
  if (at < 0) return drawing;
  const place = Math.max(1, at + (below ? 1 : 0));
  return { ...drawing, layers: [...rest.slice(0, place), moving, ...rest.slice(place)] };
}

export const isWbLayerOpen = (drawing: WbDrawing, id: string): boolean => wbLayers(drawing).some((layer) => layer.id === id && !layer.h && !layer.k);
