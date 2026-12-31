// Dessin des cartes : coups de pinceau et tampons, en proportion de l image.
import { wbCurve } from "./wb-path";
import { cleanWbFloors, cleanWbFurniture, cleanWbOn, cleanWbTilt, findWbFloor, findWbPiece, type WbFloor, type WbPiece } from "./wb-interior";
export const WB_TERRAINS = ["sea", "grass", "forest", "sand", "snow", "road", "river", "rail"] as const;
export const WB_STAMPS = ["mountain", "tree", "house", "castle", "bridge", "tower", "ruins", "boat", "village", "building", "school", "hospital", "station", "factory", "airport", "planet", "ringed", "moon", "sun", "asteroids", "orbital", "dome", "spire", "spaceport", "ship", "hill", "volcano", "cliff", "rock", "cave", "palm", "cactus", "monster", "temple", "inn", "farm", "mill", "camp", "harbor", "lighthouse", "rampart", "gate", "statue"] as const;
export type WbTerrain = (typeof WB_TERRAINS)[number];
export type WbStampKind = (typeof WB_STAMPS)[number];
// Nombre de dessins differents, quand il y en a plusieurs.
export const WB_VARIANTS: Partial<Record<WbStampKind | "own", number>> = { mountain: 3, tree: 4, house: 3, village: 3, castle: 3 };

// Dans chaque element, l est le calque choisi ; sans lui, celui de son genre.
// f : douceur du bord (1 a 100) ; o : opacite (100 par defaut).
export interface WbStroke { t: WbTerrain; w: number; p: number[]; f?: number; o?: number; l?: string }
// Coup de pinceau d un masque : cache, ou revele si s.
export interface WbMaskStroke { w: number; p: number[]; f?: number; s?: true }
// r : quarts de tour ; a : degres en plus (1 a 89) ; m : miroir.
// k own : image de l auteur, numero i.
export interface WbStamp { i?: string; k: WbStampKind | "own"; x: number; y: number; w: number; r?: number; a?: number; m?: true; v?: number; l?: string }
export interface WbWall { x1: number; y1: number; x2: number; y2: number; w: number; l?: string }
// Texte : r et a (rotation), c (couleur), f (police), b (courbure, -100 a 100), g (lettres espacees).
export interface WbText { x: number; y: number; w: number; s: string; r?: number; a?: number; c?: number; f?: number; b?: number; g?: true; l?: string }
// Frontiere ou route : k (trait), c (couleur), s (droite au lieu de courbe), n (nom ecrit le long).
// street et wall : rue et rempart des villes.
export const WB_LINES = ["line", "dash", "dots", "double", "border", "street", "wall"] as const;
export type WbLineKind = (typeof WB_LINES)[number];
export interface WbPath { k: WbLineKind; c: number; w: number; p: number[]; s?: true; n?: string; l?: string }
// Quartier : contour, genre (populaire, riche, moderne), densite de 1 a 3 et taille des maisons.
export interface WbTown { p: number[]; k: 0 | 1 | 2; d: 1 | 2 | 3; w: number; l?: string }
// Image ajoutee par l auteur : nom, donnees et largeur divisee par hauteur.
export interface WbOwnStamp { id: string; n: string; d: string; r: number }
// Note secrete : titre, texte et fiche liee. Jamais exportee.
export interface WbNote { id: string; x: number; y: number; t?: string; s?: string; i?: string }
// e : cote naturelle (1) ou decoupee (2) ; sans lui, le trace reste lisse.
export interface WbLand { p: number[]; e?: 1 | 2; l?: string }
// Territoire : contour, numero de couleur et nom.
export interface WbZone { p: number[]; c: number; n?: string; l?: string }
export type WbDecorKey = "title" | "compass";
export interface WbDecor { title?: { x: number; y: number } | false; compass?: { x: number; y: number } | false }
// Calques, du plus haut au plus bas.
export const WB_BASE_LAYERS = ["pins", "items", "texts", "stamps", "walls", "zones", "terrain", "floors"] as const;
export type WbBaseLayer = (typeof WB_BASE_LAYERS)[number];
// n : nom donne ; h : masque ; k : verrouille ; o : opacite (100 par defaut) ; m : masque au pinceau ; x : ce masque est suspendu.
export interface WbLayer { id: string; n?: string; h?: true; k?: true; o?: number; m?: WbMaskStroke[]; x?: true }
export interface WbDrawing { towns?: WbTown[]; paths?: WbPath[]; notes?: WbNote[]; layers?: WbLayer[]; zones?: WbZone[]; lands?: WbLand[]; noSea?: boolean; decor?: WbDecor; style?: "parchment" | "space"; strokes: WbStroke[]; stamps: WbStamp[]; walls?: WbWall[]; texts?: WbText[]; floors?: WbFloor[]; items?: WbPiece[] }

export function wbDrawingSize(drawing: WbDrawing): number {
  return (drawing.zones?.length ?? 0) + (drawing.lands?.length ?? 0) + (drawing.floors?.length ?? 0) + (drawing.items?.length ?? 0) + drawing.strokes.length + drawing.stamps.length + (drawing.walls?.length ?? 0) + (drawing.texts?.length ?? 0) + (drawing.paths?.length ?? 0) + (drawing.towns?.length ?? 0) + (drawing.notes?.length ?? 0);
}

// Place prise par un texte, en largeurs de carte et avant rotation.
export function wbTextSize(text: WbText): { w: number; h: number } {
  const w = text.s.length * text.w * 0.6 * (text.g ? 1.45 : 1);
  return { w, h: text.w + (Math.abs(text.b ?? 0) / 100) * w * 0.35 };
}

function keepsWbDrawing(drawing: WbDrawing): boolean {
  return wbDrawingSize(drawing) > 0 || Boolean(drawing.style || drawing.layers);
}

const isUnit = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

const percent = (value: unknown, low: number, high: number): number | null => (typeof value === "number" && Number.isInteger(value) && value >= low && value <= high ? value : null);

function cleanMask(value: unknown): WbMaskStroke[] {
  const strokes: WbMaskStroke[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 500) : []) {
    const s = (entry ?? {}) as Partial<WbMaskStroke>;
    if (!isUnit(s.w) || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 4000);
    if (p.length < 2 || p.length % 2 !== 0 || !p.every(isUnit)) continue;
    const f = percent(s.f, 1, 100);
    strokes.push({ w: s.w, p, ...(f === null ? {} : { f }), ...(s.s === true ? { s: true as const } : {}) });
  }
  return strokes;
}

function cleanLayers(value: unknown): WbLayer[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const layers: WbLayer[] = [];
  for (const entry of value.slice(0, 60)) {
    const s = (entry ?? {}) as Partial<WbLayer>;
    if (typeof s.id !== "string" || !s.id || s.id.length > 40 || layers.length >= 30 || layers.some((layer) => layer.id === s.id)) continue;
    const n = typeof s.n === "string" ? s.n.trim().slice(0, 40) : "";
    const o = typeof s.o === "number" && Number.isInteger(s.o) && s.o >= 0 && s.o < 100 ? s.o : null;
    const m = cleanMask(s.m);
    layers.push({ ...(m.length > 0 ? { m, ...(s.x === true ? { x: true as const } : {}) } : {}), id: s.id, ...(n ? { n } : {}), ...(s.h === true ? { h: true as const } : {}), ...(s.k === true ? { k: true as const } : {}), ...(o === null ? {} : { o }) });
  }
  const pins = layers.find((layer) => layer.id === "pins") ?? { id: "pins" };
  const rest = layers.filter((layer) => layer.id !== "pins");
  return rest.length > 0 ? [pins, ...rest] : undefined;
}

function cleanPaths(value: unknown, ids: ReadonlySet<string>): WbPath[] {
  const paths: WbPath[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 1000) : []) {
    const s = (entry ?? {}) as Partial<WbPath>;
    if (!s.k || !WB_LINES.includes(s.k) || !isUnit(s.w) || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 4000);
    if (p.length < 4 || p.length % 2 !== 0 || !p.every(isUnit)) continue;
    const n = typeof s.n === "string" ? s.n.trim().slice(0, 80) : "";
    paths.push({ k: s.k, c: percent(s.c, 0, 7) ?? 0, w: s.w, p, ...(s.s === true ? { s: true as const } : {}), ...(n ? { n } : {}), ...cleanWbOn(s, ids) });
  }
  return paths;
}

function cleanTowns(value: unknown, ids: ReadonlySet<string>): WbTown[] {
  const towns: WbTown[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 200) : []) {
    const s = (entry ?? {}) as Partial<WbTown>;
    if (!Array.isArray(s.p) || !isUnit(s.w)) continue;
    const p = s.p.slice(0, 4000);
    if (p.length < 6 || p.length % 2 !== 0 || !p.every(isUnit)) continue;
    towns.push({ p, k: s.k === 1 || s.k === 2 ? s.k : 0, d: s.d === 1 || s.d === 3 ? s.d : 2, w: s.w, ...cleanWbOn(s, ids) });
  }
  return towns;
}

// Images de l auteur, au plus 60 et de taille raisonnable.
export function cleanWbOwnStamps(value: unknown): WbOwnStamp[] | undefined {
  const own: WbOwnStamp[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 60) : []) {
    const s = (entry ?? {}) as Partial<WbOwnStamp>;
    if (typeof s.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(s.id) || own.some((other) => other.id === s.id)) continue;
    if (typeof s.d !== "string" || s.d.length > 2000000 || !/^data:image\/(webp|png|jpeg);base64,/.test(s.d)) continue;
    const n = typeof s.n === "string" ? s.n.trim().slice(0, 60) : "";
    own.push({ id: s.id, n: n || "?", d: s.d, r: typeof s.r === "number" && s.r > 0.02 && s.r < 50 ? s.r : 1 });
  }
  return own.length > 0 ? own : undefined;
}

function cleanNotes(value: unknown): WbNote[] {
  const notes: WbNote[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 300) : []) {
    const s = (entry ?? {}) as Partial<WbNote>;
    if (typeof s.id !== "string" || !s.id || s.id.length > 40 || notes.some((note) => note.id === s.id) || !isUnit(s.x) || !isUnit(s.y)) continue;
    const t = typeof s.t === "string" ? s.t.slice(0, 80) : "";
    const body = typeof s.s === "string" ? s.s.slice(0, 4000) : "";
    const i = typeof s.i === "string" && s.i.length <= 64 ? s.i : "";
    notes.push({ id: s.id, x: s.x, y: s.y, ...(t ? { t } : {}), ...(body ? { s: body } : {}), ...(i ? { i } : {}) });
  }
  return notes;
}

function cleanText(s: Partial<WbText>): Partial<WbText> {
  const c = percent(s.c, 1, 7);
  const f = percent(s.f, 1, 5);
  const b = percent(s.b, -100, 100);
  const { a } = cleanWbTilt({ a: s.a });
  return { ...(s.r === 1 || s.r === 2 || s.r === 3 ? { r: s.r } : {}), ...(a ? { a } : {}), ...(c === null ? {} : { c }), ...(f === null ? {} : { f }), ...(b ? { b } : {}), ...(s.g === true ? { g: true as const } : {}) };
}

function cleanExtras(value: object, result: WbDrawing, ids: ReadonlySet<string>): void {
  const raw = value as { lands?: unknown; noSea?: unknown; decor?: unknown };
  const lands: WbLand[] = [];
  for (const entry of Array.isArray(raw.lands) ? raw.lands.slice(0, 200) : []) {
    const p = ((entry ?? {}) as Partial<WbLand>).p;
    if (!Array.isArray(p)) continue;
    const q = p.slice(0, 4000);
    if (q.length < 6 || q.length % 2 !== 0 || !q.every(isUnit)) continue;
    const e = (entry as Partial<WbLand>).e;
    lands.push({ p: q, ...(e === 1 || e === 2 ? { e } : {}), ...cleanWbOn(entry, ids) });
  }
  if (lands.length > 0) result.lands = lands;
  const paths = cleanPaths((value as { paths?: unknown }).paths, ids);
  if (paths.length > 0) result.paths = paths;
  const towns = cleanTowns((value as { towns?: unknown }).towns, ids);
  if (towns.length > 0) result.towns = towns;
  const notes = cleanNotes((value as { notes?: unknown }).notes);
  if (notes.length > 0) result.notes = notes;
  const list = (value as { zones?: unknown }).zones;
  const zones: WbZone[] = [];
  for (const entry of Array.isArray(list) ? list.slice(0, 200) : []) {
    const s = (entry ?? {}) as Partial<WbZone>;
    if (!Array.isArray(s.p)) continue;
    const q = s.p.slice(0, 4000);
    if (q.length < 6 || q.length % 2 !== 0 || !q.every(isUnit)) continue;
    const c = typeof s.c === "number" && [0, 1, 2, 3, 4, 5].includes(s.c) ? s.c : 0;
    const n = typeof s.n === "string" ? s.n.trim().slice(0, 80) : "";
    zones.push({ p: q, c, ...(n ? { n } : {}), ...cleanWbOn(entry, ids) });
  }
  if (zones.length > 0) result.zones = zones;
  if (raw.noSea === true) result.noSea = true;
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

export function insideWbLand(p: readonly number[], x: number, y: number): boolean {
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
  const layers = cleanLayers((value as { layers?: unknown }).layers);
  const ids = new Set<string>(layers ? layers.map((layer) => layer.id) : WB_BASE_LAYERS);
  ids.delete("pins");
  const walls: WbWall[] = [];
  const texts: WbText[] = [];
  for (const entry of Array.isArray(raw.walls) ? raw.walls.slice(0, 3000) : []) {
    const s = (entry ?? {}) as Partial<WbWall>;
    if (!isUnit(s.x1) || !isUnit(s.y1) || !isUnit(s.x2) || !isUnit(s.y2) || !isUnit(s.w)) continue;
    walls.push({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, w: s.w, ...cleanWbOn(s, ids) });
  }
  for (const entry of Array.isArray(raw.texts) ? raw.texts.slice(0, 1000) : []) {
    const s = (entry ?? {}) as Partial<WbText>;
    const label = typeof s.s === "string" ? s.s.trim().slice(0, 80) : "";
    if (!label || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w)) continue;
    texts.push({ x: s.x, y: s.y, w: s.w, s: label, ...cleanText(s), ...cleanWbOn(s, ids) });
  }
  const strokes: WbStroke[] = [];
  const stamps: WbStamp[] = [];
  for (const entry of Array.isArray(raw.strokes) ? raw.strokes.slice(0, 2000) : []) {
    const s = (entry ?? {}) as Partial<WbStroke>;
    if (!s.t || !WB_TERRAINS.includes(s.t) || !isUnit(s.w) || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 4000);
    if (p.length < 2 || p.length % 2 !== 0 || !p.every(isUnit)) continue;
    const f = percent(s.f, 1, 100);
    const o = percent(s.o, 5, 99);
    strokes.push({ t: s.t, w: s.w, p, ...(f === null ? {} : { f }), ...(o === null ? {} : { o }), ...cleanWbOn(s, ids) });
  }
  for (const entry of Array.isArray(raw.stamps) ? raw.stamps.slice(0, 3000) : []) {
    const s = (entry ?? {}) as Partial<WbStamp>;
    const own = s.k === "own" && typeof s.i === "string" && s.i !== "" && s.i.length <= 40 ? s.i : null;
    if (!s.k || (own === null && !(WB_STAMPS as readonly string[]).includes(s.k)) || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w)) continue;
    const v = percent(s.v, 1, (WB_VARIANTS[s.k] ?? 1) - 1);
    stamps.push({ ...(v === null ? {} : { v }), ...(own === null ? {} : { i: own }), k: s.k, x: s.x, y: s.y, w: s.w, ...(s.r === 1 || s.r === 2 || s.r === 3 ? { r: s.r } : {}), ...cleanWbTilt(s), ...cleanWbOn(s, ids) });
  }
  const result: WbDrawing = { strokes, stamps };
  if (layers) result.layers = layers;
  if (walls.length > 0) result.walls = walls;
  if (texts.length > 0) result.texts = texts;
  if ((value as { style?: unknown }).style === "parchment") result.style = "parchment";
  if ((value as { style?: unknown }).style === "space") result.style = "space";
  cleanExtras(value, result, ids);
  const floors = cleanWbFloors((value as { floors?: unknown }).floors, ids);
  if (floors.length > 0) result.floors = floors;
  const items = cleanWbFurniture((value as { items?: unknown }).items, ids);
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
  const towns = drawing.towns ?? [];
  for (let i = towns.length - 1; i >= 0; i -= 1) {
    const town = towns[i];
    if (town && insideWbLand(town.p, x, y)) return { ...drawing, towns: towns.filter((_, n) => n !== i) };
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
    if (!s) continue;
    const box = wbTextSize(s);
    const angle = (((s.r ?? 0) * 90 + (s.a ?? 0)) * Math.PI) / 180;
    const dx = x - s.x;
    const dy = (y - s.y) / ratio;
    const along = Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle));
    const across = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
    if (along <= box.w / 2 && across <= Math.max(box.h, 0.016) / 2) return { ...drawing, texts: texts.filter((_, n) => n !== i) };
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
  const paths = drawing.paths ?? [];
  for (let i = paths.length - 1; i >= 0; i -= 1) {
    const s = paths[i];
    const p = s ? wbCurve(s.p, s.s === true) : [];
    for (let n = 0; s && n + 3 < p.length; n += 2) {
      if (distance(p[n] ?? 0, p[n + 1] ?? 0, p[n + 2] ?? 0, p[n + 3] ?? 0) <= Math.max(s.w / 2, 0.014)) return { ...drawing, paths: paths.filter((_, m) => m !== i) };
    }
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
