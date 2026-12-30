// Dessin des cartes : coups de pinceau et tampons, en proportion de l image.
import { cleanWbFloors, cleanWbFurniture, cleanWbTilt, findWbFloor, findWbPiece, type WbFloor, type WbPiece } from "./wb-interior";
export const WB_TERRAINS = ["sea", "grass", "forest", "sand", "snow", "road", "river", "rail"] as const;
export const WB_STAMPS = ["mountain", "tree", "house", "castle", "bridge", "tower", "ruins", "boat", "village", "building", "school", "hospital", "station", "factory", "airport", "planet", "ringed", "moon", "sun", "asteroids", "orbital", "dome", "spire", "spaceport", "ship"] as const;
export type WbTerrain = (typeof WB_TERRAINS)[number];
export type WbStampKind = (typeof WB_STAMPS)[number];

export interface WbStroke { t: WbTerrain; w: number; p: number[] }
// r : quarts de tour ; a : degres en plus (1 a 89) ; m : miroir.
export interface WbStamp { k: WbStampKind; x: number; y: number; w: number; r?: number; a?: number; m?: true }
export interface WbWall { x1: number; y1: number; x2: number; y2: number; w: number }
export interface WbText { x: number; y: number; w: number; s: string }
export interface WbLand { p: number[] }
// Territoire : contour, numero de couleur et nom.
export interface WbZone { p: number[]; c: number; n?: string }
export type WbDecorKey = "title" | "compass";
export interface WbDecor { title?: { x: number; y: number } | false; compass?: { x: number; y: number } | false }
// Calques, du plus haut au plus bas.
export const WB_LAYERS = ["pins", "texts", "interior", "stamps", "zones", "terrain"] as const;
export type WbLayerKey = (typeof WB_LAYERS)[number];
export interface WbDrawing { hidden?: WbLayerKey[]; locked?: WbLayerKey[]; zones?: WbZone[]; lands?: WbLand[]; noSea?: boolean; decor?: WbDecor; style?: "parchment" | "space"; strokes: WbStroke[]; stamps: WbStamp[]; walls?: WbWall[]; texts?: WbText[]; floors?: WbFloor[]; items?: WbPiece[] }

export function wbDrawingSize(drawing: WbDrawing): number {
  return (drawing.zones?.length ?? 0) + (drawing.lands?.length ?? 0) + (drawing.floors?.length ?? 0) + (drawing.items?.length ?? 0) + drawing.strokes.length + drawing.stamps.length + (drawing.walls?.length ?? 0) + (drawing.texts?.length ?? 0);
}

function keepsWbDrawing(drawing: WbDrawing): boolean {
  return wbDrawingSize(drawing) > 0 || Boolean(drawing.style || drawing.hidden || drawing.locked);
}

const isUnit = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

function cleanExtras(value: object, result: WbDrawing): void {
  const raw = value as { lands?: unknown; noSea?: unknown; decor?: unknown };
  const lands: WbLand[] = [];
  for (const entry of Array.isArray(raw.lands) ? raw.lands.slice(0, 200) : []) {
    const p = ((entry ?? {}) as Partial<WbLand>).p;
    if (!Array.isArray(p)) continue;
    const q = p.slice(0, 4000);
    if (q.length < 6 || q.length % 2 !== 0 || !q.every(isUnit)) continue;
    lands.push({ p: q });
  }
  if (lands.length > 0) result.lands = lands;
  const list = (value as { zones?: unknown }).zones;
  const zones: WbZone[] = [];
  for (const entry of Array.isArray(list) ? list.slice(0, 200) : []) {
    const s = (entry ?? {}) as Partial<WbZone>;
    if (!Array.isArray(s.p)) continue;
    const q = s.p.slice(0, 4000);
    if (q.length < 6 || q.length % 2 !== 0 || !q.every(isUnit)) continue;
    const c = typeof s.c === "number" && [0, 1, 2, 3, 4, 5].includes(s.c) ? s.c : 0;
    const n = typeof s.n === "string" ? s.n.trim().slice(0, 80) : "";
    zones.push({ p: q, c, ...(n ? { n } : {}) });
  }
  if (zones.length > 0) result.zones = zones;
  if (raw.noSea === true) result.noSea = true;
  for (const key of ["hidden", "locked"] as const) {
    const given: unknown = (value as Record<string, unknown>)[key];
    const layers = Array.isArray(given) ? WB_LAYERS.filter((layer) => given.includes(layer)) : [];
    if (layers.length > 0) result[key] = layers;
  }
  const source = (raw.decor && typeof raw.decor === "object" ? raw.decor : {}) as Record<string, unknown>;
  const decor: WbDecor = {};
  for (const key of ["title", "compass"] as const) {
    const entry = source[key];
    if (entry === false) decor[key] = false;
    else if (entry && typeof entry === "object") {
      const { x, y } = entry as { x?: unknown; y?: unknown };
      if (isUnit(x) && isUnit(y)) decor[key] = { x, y };
    }
  }
  if (Object.keys(decor).length > 0) result.decor = decor;
}

function insideWbLand(p: readonly number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[i] ?? 0;
    const ay = p[i + 1] ?? 0;
    const bx = p[j] ?? 0;
    const by = p[j + 1] ?? 0;
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function cleanDrawing(value: unknown): WbDrawing | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { strokes?: unknown; stamps?: unknown; walls?: unknown; texts?: unknown };
  const walls: WbWall[] = [];
  const texts: WbText[] = [];
  for (const entry of Array.isArray(raw.walls) ? raw.walls.slice(0, 3000) : []) {
    const s = (entry ?? {}) as Partial<WbWall>;
    if (!isUnit(s.x1) || !isUnit(s.y1) || !isUnit(s.x2) || !isUnit(s.y2) || !isUnit(s.w)) continue;
    walls.push({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, w: s.w });
  }
  for (const entry of Array.isArray(raw.texts) ? raw.texts.slice(0, 1000) : []) {
    const s = (entry ?? {}) as Partial<WbText>;
    const label = typeof s.s === "string" ? s.s.trim().slice(0, 80) : "";
    if (!label || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w)) continue;
    texts.push({ x: s.x, y: s.y, w: s.w, s: label });
  }
  const strokes: WbStroke[] = [];
  const stamps: WbStamp[] = [];
  for (const entry of Array.isArray(raw.strokes) ? raw.strokes.slice(0, 2000) : []) {
    const s = (entry ?? {}) as Partial<WbStroke>;
    if (!s.t || !WB_TERRAINS.includes(s.t) || !isUnit(s.w) || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 4000);
    if (p.length < 2 || p.length % 2 !== 0 || !p.every(isUnit)) continue;
    strokes.push({ t: s.t, w: s.w, p });
  }
  for (const entry of Array.isArray(raw.stamps) ? raw.stamps.slice(0, 3000) : []) {
    const s = (entry ?? {}) as Partial<WbStamp>;
    if (!s.k || !WB_STAMPS.includes(s.k) || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w)) continue;
    stamps.push({ k: s.k, x: s.x, y: s.y, w: s.w, ...(s.r === 1 || s.r === 2 || s.r === 3 ? { r: s.r } : {}), ...cleanWbTilt(s) });
  }
  const result: WbDrawing = { strokes, stamps };
  if (walls.length > 0) result.walls = walls;
  if (texts.length > 0) result.texts = texts;
  if ((value as { style?: unknown }).style === "parchment") result.style = "parchment";
  if ((value as { style?: unknown }).style === "space") result.style = "space";
  cleanExtras(value, result);
  const floors = cleanWbFloors((value as { floors?: unknown }).floors);
  if (floors.length > 0) result.floors = floors;
  const items = cleanWbFurniture((value as { items?: unknown }).items);
  if (items.length > 0) result.items = items;
  return keepsWbDrawing(result) ? result : null;
}

export function cleanWbDrawings(value: unknown, mapIds: readonly string[]): Record<string, WbDrawing> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const result: Record<string, WbDrawing> = {};
  for (const id of ["main", ...mapIds]) {
    const drawing = cleanDrawing((value as Record<string, unknown>)[id]);
    if (drawing) result[id] = drawing;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function writeWbDrawing(data: { wbMapDrawings?: Record<string, WbDrawing> }, id: string, drawing: WbDrawing | undefined): void {
  const all = { ...(data.wbMapDrawings ?? {}) };
  if (drawing && keepsWbDrawing(drawing)) all[id] = drawing;
  else delete all[id];
  if (Object.keys(all).length > 0) data.wbMapDrawings = all;
  else delete data.wbMapDrawings;
}

// Retire l element le plus haut sous le point (tampons d abord). Null si rien.
export function eraseWbAt(drawing: WbDrawing, x: number, y: number, ratio: number): WbDrawing | null {
  const pieces = drawing.items ?? [];
  const piece = findWbPiece(pieces, x, y, ratio);
  if (piece >= 0) return { ...drawing, items: pieces.filter((_, n) => n !== piece) };
  const base = eraseWbBase(drawing, x, y, ratio);
  if (base) return base;
  const zones = drawing.zones ?? [];
  for (let i = zones.length - 1; i >= 0; i -= 1) {
    const zone = zones[i];
    if (zone && insideWbLand(zone.p, x, y)) return { ...drawing, zones: zones.filter((_, n) => n !== i) };
  }
  const floors = drawing.floors ?? [];
  const floor = findWbFloor(floors, x, y);
  if (floor >= 0) return { ...drawing, floors: floors.filter((_, n) => n !== floor) };
  const lands = drawing.lands ?? [];
  for (let i = lands.length - 1; i >= 0; i -= 1) {
    const land = lands[i];
    if (land && insideWbLand(land.p, x, y)) return { ...drawing, lands: lands.filter((_, n) => n !== i) };
  }
  return null;
}

function eraseWbBase(drawing: WbDrawing, x: number, y: number, ratio: number): WbDrawing | null {
  const distance = (ax: number, ay: number, bx: number, by: number): number => {
    const dx = bx - ax;
    const dy = (by - ay) / ratio;
    const px = x - ax;
    const py = (y - ay) / ratio;
    const length = dx * dx + dy * dy;
    const k = length > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
    return Math.hypot(px - k * dx, py - k * dy);
  };
  const texts = drawing.texts ?? [];
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const s = texts[i];
    if (s && Math.abs(x - s.x) <= s.s.length * s.w * 0.3 && Math.abs(y - s.y) / ratio <= Math.max(s.w, 0.016) / 2) return { ...drawing, texts: texts.filter((_, n) => n !== i) };
  }
  for (let i = drawing.stamps.length - 1; i >= 0; i -= 1) {
    const s = drawing.stamps[i];
    if (s && distance(s.x, s.y, s.x, s.y) <= s.w / 2) return { ...drawing, stamps: drawing.stamps.filter((_, n) => n !== i) };
  }
  const walls = drawing.walls ?? [];
  for (let i = walls.length - 1; i >= 0; i -= 1) {
    const s = walls[i];
    if (s && distance(s.x1, s.y1, s.x2, s.y2) <= Math.max(s.w / 2, 0.012)) return { ...drawing, walls: walls.filter((_, n) => n !== i) };
  }
  for (let i = drawing.strokes.length - 1; i >= 0; i -= 1) {
    const s = drawing.strokes[i];
    if (!s) continue;
    for (let n = 0; n < s.p.length; n += 2) {
      const ax = s.p[n] ?? 0;
      const ay = s.p[n + 1] ?? 0;
      if (distance(ax, ay, s.p[n + 2] ?? ax, s.p[n + 3] ?? ay) <= s.w / 2) return { ...drawing, strokes: drawing.strokes.filter((_, m) => m !== i) };
    }
  }
  return null;
}
