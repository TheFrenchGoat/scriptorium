// Modification des elements d une carte : choix, calques, deplacement, taille, rotation et miroir.
import { eraseWbAt, wbTextSize, type WbDrawing } from "./wb-draw";
import { WB_KINDS, WB_LIMITS, isWbLayerOpen, splitWb, wbLayerOfSel, wbLayers, type WbKind, type WbSel } from "./wb-layers";
import { findWbFloor, findWbPiece } from "./wb-interior";

export interface WbBox { x: number; y: number; w: number; h: number }

const round = (value: number): number => Math.round(value * 10000) / 10000;
const unit = (value: number): number => round(Math.min(1, Math.max(0, value)));
const evens = (p: readonly number[]): number[] => p.filter((_, n) => n % 2 === 0);
const odds = (p: readonly number[]): number[] => p.filter((_, n) => n % 2 === 1);

export const sameWbSel = (a: WbSel, b: WbSel): boolean => a.kind === b.kind && a.index === b.index;

// Vrai si l element existe et si son calque n est ni masque, ni verrouille.
export function isWbSelOpen(drawing: WbDrawing, sel: WbSel): boolean {
  const id = wbLayerOfSel(drawing, sel);
  return id !== null && isWbLayerOpen(drawing, id);
}

// Rectangle qui entoure un element, en proportion de la carte.
export function wbBoxOf(drawing: WbDrawing, sel: WbSel, ratio: number): WbBox | null {
  const around = (x: number, y: number, w: number, h: number): WbBox => ({ x: x - w / 2, y: y - h / 2, w, h });
  const span = (xs: number[], ys: number[], pad: number): WbBox => ({ x: Math.min(...xs) - pad, y: Math.min(...ys) - pad * ratio, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * ratio * 2 });
  if (sel.kind === "items" || sel.kind === "stamps") {
    const s = drawing[sel.kind]?.[sel.index];
    return s ? around(s.x, s.y, s.w, s.w * ratio) : null;
  }
  if (sel.kind === "texts") { const s = drawing.texts?.[sel.index]; if (!s) return null;
    const { w, h } = wbTextSize(s);
    const angle = (wbAngle(s) * Math.PI) / 180;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    return around(s.x, s.y, w * cos + h * sin, (w * sin + h * cos) * ratio);
  }
  if (sel.kind === "walls") { const s = drawing.walls?.[sel.index]; return s ? span([s.x1, s.x2], [s.y1, s.y2], s.w) : null; }
  if (sel.kind === "floors") { const s = drawing.floors?.[sel.index]; return s ? { x: s.x, y: s.y, w: s.w, h: s.h } : null; }
  if (sel.kind === "strokes" || sel.kind === "paths") { const s = drawing[sel.kind]?.[sel.index]; return s ? span(evens(s.p), odds(s.p), s.w / 2) : null; }
  const s = drawing[sel.kind]?.[sel.index];
  return s ? span(evens(s.p), odds(s.p), 0) : null;
}

function hitIn(drawing: WbDrawing, x: number, y: number, ratio: number): WbSel | null {
  const piece = findWbPiece(drawing.items ?? [], x, y, ratio);
  if (piece >= 0) return { kind: "items", index: piece };
  const next = eraseWbAt(drawing, x, y, ratio);
  if (next) {
    for (const kind of WB_KINDS) {
      const before: readonly unknown[] = drawing[kind] ?? [];
      const after: readonly unknown[] = next[kind] ?? [];
      if (before.length !== after.length) return { kind, index: before.findIndex((entry, n) => entry !== after[n]) };
    }
  }
  const floor = findWbFloor(drawing.floors ?? [], x, y);
  return floor >= 0 ? { kind: "floors", index: floor } : null;
}

// Element le plus haut sous ce point, dans les calques ouverts.
// Les surfaces (territoires, sols, continents) passent apres le reste : sinon
// elles empecheraient d attraper une route ou une maison posee dedans.
export function wbHitAt(drawing: WbDrawing, x: number, y: number, ratio: number): WbSel | null {
  const parts = splitWb(drawing);
  const ids = wbLayers(drawing).filter((layer) => !layer.h && !layer.k).map((layer) => layer.id);
  for (const wide of [false, true]) {
    for (const id of ids) {
      const part = parts[id];
      if (!part || part.count === 0) continue;
      const own: WbDrawing = wide
        ? { strokes: [], stamps: [], zones: part.drawing.zones ?? [], towns: part.drawing.towns ?? [], floors: part.drawing.floors ?? [], lands: part.drawing.lands ?? [] }
        : { ...part.drawing, zones: [], towns: [], floors: [], lands: [] };
      const found = hitIn(own, x, y, ratio);
      const index = found ? part.index[found.kind][found.index] : undefined;
      if (found && index !== undefined) return { kind: found.kind, index };
    }
  }
  return null;
}

// Tous les elements des calques ouverts.
export function allWbSels(drawing: WbDrawing): WbSel[] {
  const parts = splitWb(drawing);
  return wbLayers(drawing).filter((layer) => !layer.h && !layer.k).flatMap((layer) => WB_KINDS.flatMap((kind) => (parts[layer.id]?.index[kind] ?? []).map((index) => ({ kind, index }))));
}

// Elements entierement compris dans le cadre.
export function wbSelsIn(drawing: WbDrawing, frame: WbBox, ratio: number): WbSel[] {
  return allWbSels(drawing).filter((sel) => {
    const box = wbBoxOf(drawing, sel, ratio);
    return box !== null && box.x >= frame.x && box.y >= frame.y && box.x + box.w <= frame.x + frame.w && box.y + box.h <= frame.y + frame.h;
  });
}

type Entry = Record<string, unknown>;

function changeEach(drawing: WbDrawing, sels: readonly WbSel[], change: (entry: Entry, kind: WbKind) => Entry): WbDrawing {
  const next = { ...drawing } as unknown as Record<string, unknown>;
  for (const kind of WB_KINDS) {
    const chosen = new Set(sels.filter((sel) => sel.kind === kind).map((sel) => sel.index));
    if (chosen.size === 0) continue;
    const list = (drawing[kind] ?? []) as unknown as Entry[];
    next[kind] = list.map((entry, n) => (chosen.has(n) ? change(entry, kind) : entry));
  }
  return next as unknown as WbDrawing;
}

type Mover = (x: number, y: number) => [number, number];

function place(entry: Entry, kind: WbKind, at: Mover, size: (w: number) => number): Entry {
  const n = (key: string): number => entry[key] as number;
  if (kind === "items" || kind === "stamps" || kind === "texts") {
    const [x, y] = at(n("x"), n("y"));
    return { ...entry, x, y, w: size(n("w")) };
  }
  if (kind === "walls") {
    const [x1, y1] = at(n("x1"), n("y1"));
    const [x2, y2] = at(n("x2"), n("y2"));
    return { ...entry, x1, y1, x2, y2 };
  }
  if (kind === "floors") {
    const [x, y] = at(n("x"), n("y"));
    const [right, bottom] = at(n("x") + n("w"), n("y") + n("h"));
    return { ...entry, x, y, w: round(right - x), h: round(bottom - y) };
  }
  const p = entry.p as number[];
  const moved: number[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) moved.push(...at(p[i] ?? 0, p[i + 1] ?? 0));
  return kind === "strokes" || kind === "paths" ? { ...entry, p: moved, w: size(n("w")) } : { ...entry, p: moved };
}

// Etendue des points d ancrage : sert a garder la forme du groupe au bord de la carte.
function extent(drawing: WbDrawing, sels: readonly WbSel[]): { left: number; right: number; top: number; bottom: number } {
  const range = { left: 1, right: 0, top: 1, bottom: 0 };
  changeEach(drawing, sels, (entry, kind) => place(entry, kind, (x, y) => {
    range.left = Math.min(range.left, x);
    range.right = Math.max(range.right, x);
    range.top = Math.min(range.top, y);
    range.bottom = Math.max(range.bottom, y);
    return [x, y];
  }, (w) => w));
  return range;
}

export function moveWb(drawing: WbDrawing, sels: readonly WbSel[], dx: number, dy: number): WbDrawing {
  const range = extent(drawing, sels);
  const mx = Math.max(-range.left, Math.min(Math.max(0, 1 - range.right), dx));
  const my = Math.max(-range.top, Math.min(Math.max(0, 1 - range.bottom), dy));
  return changeEach(drawing, sels, (entry, kind) => place(entry, kind, (x, y) => [unit(x + mx), unit(y + my)], (w) => w));
}

// Agrandit ou reduit autour du centre de la selection.
export function scaleWb(drawing: WbDrawing, sels: readonly WbSel[], k: number): WbDrawing {
  const size = (w: number): number => round(Math.min(0.4, Math.max(0.006, w * k)));
  // Un seul trace : seule son epaisseur change.
  if (sels.length === 1 && (sels[0]?.kind === "strokes" || sels[0]?.kind === "paths")) return changeEach(drawing, sels, (entry, kind) => ({ ...entry, w: kind === "paths" ? round(Math.min(0.04, Math.max(0.0015, (entry.w as number) * k))) : size(entry.w as number) }));
  const range = extent(drawing, sels);
  const cx = (range.left + range.right) / 2;
  const cy = (range.top + range.bottom) / 2;
  return changeEach(drawing, sels, (entry, kind) => place(entry, kind, (x, y) => [unit(cx + (x - cx) * k), unit(cy + (y - cy) * k)], size));
}

export function removeWb(drawing: WbDrawing, sels: readonly WbSel[]): WbDrawing {
  const next = { ...drawing } as unknown as Record<string, unknown>;
  for (const kind of WB_KINDS) {
    const chosen = new Set(sels.filter((sel) => sel.kind === kind).map((sel) => sel.index));
    if (chosen.size > 0) next[kind] = ((drawing[kind] ?? []) as readonly unknown[]).filter((_, n) => !chosen.has(n));
  }
  return next as unknown as WbDrawing;
}

// Copie la selection juste a cote. Null si la carte est pleine.
export function duplicateWb(drawing: WbDrawing, sels: readonly WbSel[], ratio: number): { drawing: WbDrawing; sels: WbSel[] } | null {
  const next = { ...drawing } as unknown as Record<string, unknown>;
  const copies: WbSel[] = [];
  for (const kind of WB_KINDS) {
    const list = (drawing[kind] ?? []) as readonly unknown[];
    const chosen = sels.filter((sel) => sel.kind === kind).map((sel) => sel.index).sort((a, b) => a - b);
    if (chosen.length === 0) continue;
    if (list.length + chosen.length > WB_LIMITS[kind]) return null;
    next[kind] = list.concat(chosen.map((index) => list[index]));
    chosen.forEach((_, n) => copies.push({ kind, index: list.length + n }));
  }
  const range = extent(drawing, sels);
  const step = 0.025;
  const dx = range.right + step > 1 ? -step : step;
  const dy = range.bottom + step * ratio > 1 ? -step * ratio : step * ratio;
  return { drawing: moveWb(next as unknown as WbDrawing, copies, dx, dy), sels: copies };
}

// Orientation : quarts de tour (r), degres en plus (a) et miroir (m).
export interface WbSpin { r?: number; a?: number; m?: true }
export const canSpinWb = (sel: WbSel): boolean => sel.kind === "stamps" || sel.kind === "items" || sel.kind === "texts";
export const wbAngle = (spin: WbSpin): number => (spin.r ?? 0) * 90 + (spin.a ?? 0);

export function makeWbSpin(angle: number, mirror: boolean): { r: number; a?: number; m?: true } {
  const whole = ((Math.round(angle) % 360) + 360) % 360;
  const a = whole % 90;
  return { r: Math.floor(whole / 90), ...(a > 0 ? { a } : {}), ...(mirror ? { m: true as const } : {}) };
}

// Change l orientation des tampons et des meubles choisis.
export function spinWb(drawing: WbDrawing, sels: readonly WbSel[], change: (angle: number, mirror: boolean) => { angle: number; mirror: boolean }): WbDrawing {
  return changeEach(drawing, sels.filter(canSpinWb), (entry, kind) => {
    const next = change(wbAngle(entry as WbSpin), entry.m === true);
    const rest = { ...entry };
    delete rest.a;
    delete rest.m;
    return { ...rest, ...makeWbSpin(next.angle, next.mirror && kind !== "texts") };
  });
}
