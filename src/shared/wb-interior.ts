// Interieurs des cartes: sols (rectangles) et mobilier, en proportion de l image.
export const WB_FLOORS = ["wood", "stone", "tile", "rug", "metal"] as const;
export const WB_FURNITURE = ["door", "bed", "table", "chair", "chest", "stairs", "window", "fireplace", "wardrobe", "bookshelf", "barrel", "bathtub", "sofa", "kitchen", "computer", "tv", "shower", "toilet", "console", "pilot", "cryo"] as const;
export type WbFloorKind = (typeof WB_FLOORS)[number];
export type WbPieceKind = (typeof WB_FURNITURE)[number];
export interface WbFloor { k: WbFloorKind; x: number; y: number; w: number; h: number; l?: string }
export interface WbPiece { k: WbPieceKind; x: number; y: number; w: number; r: number; a?: number; m?: true; l?: string }

const isUnit = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

// Degres en plus des quarts de tour, et miroir.
export function cleanWbTilt(value: { a?: unknown; m?: unknown }): { a?: number; m?: true } {
  const a = typeof value.a === "number" && Number.isInteger(value.a) && value.a > 0 && value.a < 90 ? value.a : 0;
  return { ...(a > 0 ? { a } : {}), ...(value.m === true ? { m: true as const } : {}) };
}

// Calque choisi, s il existe encore.
export function cleanWbOn(value: { l?: unknown }, ids: ReadonlySet<string>): { l?: string } {
  return typeof value.l === "string" && ids.has(value.l) ? { l: value.l } : {};
}

export function cleanWbFloors(value: unknown, ids: ReadonlySet<string>): WbFloor[] {
  const floors: WbFloor[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 1000) : []) {
    const s = (entry || {}) as Partial<WbFloor>;
    if (!s.k || !WB_FLOORS.includes(s.k) || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w) || !isUnit(s.h)) continue;
    floors.push({ k: s.k, x: s.x, y: s.y, w: s.w, h: s.h, ...cleanWbOn(s, ids) });
  }
  return floors;
}

export function cleanWbFurniture(value: unknown, ids: ReadonlySet<string>): WbPiece[] {
  const pieces: WbPiece[] = [];
  for (const entry of Array.isArray(value) ? value.slice(0, 3000) : []) {
    const s = (entry || {}) as Partial<WbPiece>;
    if (!s.k || !WB_FURNITURE.includes(s.k) || !isUnit(s.x) || !isUnit(s.y) || !isUnit(s.w)) continue;
    const r = typeof s.r === "number" && [0, 1, 2, 3].includes(s.r) ? s.r : 0;
    pieces.push({ k: s.k, x: s.x, y: s.y, w: s.w, r, ...cleanWbTilt(s), ...cleanWbOn(s, ids) });
  }
  return pieces;
}

// Position du meuble le plus haut sous le point, ou -1.
export function findWbPiece(pieces: readonly WbPiece[], x: number, y: number, ratio: number): number {
  for (let i = pieces.length - 1; i >= 0; i -= 1) {
    const s = pieces[i];
    if (s && Math.hypot(x - s.x, (y - s.y) / ratio) <= s.w / 2) return i;
  }
  return -1;
}

export function findWbFloor(floors: readonly WbFloor[], x: number, y: number): number {
  for (let i = floors.length - 1; i >= 0; i -= 1) {
    const s = floors[i];
    if (s && x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return i;
  }
  return -1;
}
