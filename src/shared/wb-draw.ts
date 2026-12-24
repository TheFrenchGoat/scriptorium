// Dessin des cartes : coups de pinceau et tampons, en proportion de l image.
export const WB_TERRAINS = ["sea", "grass", "forest", "sand", "snow"] as const;
export const WB_STAMPS = ["mountain", "tree", "house", "castle"] as const;
export type WbTerrain = (typeof WB_TERRAINS)[number];
export type WbStampKind = (typeof WB_STAMPS)[number];

export interface WbStroke { t: WbTerrain; w: number; p: number[] }
export interface WbStamp { k: WbStampKind; x: number; y: number; w: number }
export interface WbDrawing { strokes: WbStroke[]; stamps: WbStamp[] }

const isUnit = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

function cleanDrawing(value: unknown): WbDrawing | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { strokes?: unknown; stamps?: unknown };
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
    stamps.push({ k: s.k, x: s.x, y: s.y, w: s.w });
  }
  return strokes.length + stamps.length > 0 ? { strokes, stamps } : null;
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
  if (drawing && drawing.strokes.length + drawing.stamps.length > 0) all[id] = drawing;
  else delete all[id];
  if (Object.keys(all).length > 0) data.wbMapDrawings = all;
  else delete data.wbMapDrawings;
}

// Retire l element le plus haut sous le point (tampons d abord). Null si rien.
export function eraseWbAt(drawing: WbDrawing, x: number, y: number, ratio: number): WbDrawing | null {
  const distance = (ax: number, ay: number, bx: number, by: number): number => {
    const dx = bx - ax;
    const dy = (by - ay) / ratio;
    const px = x - ax;
    const py = (y - ay) / ratio;
    const length = dx * dx + dy * dy;
    const k = length > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
    return Math.hypot(px - k * dx, py - k * dy);
  };
  for (let i = drawing.stamps.length - 1; i >= 0; i -= 1) {
    const s = drawing.stamps[i];
    if (s && distance(s.x, s.y, s.x, s.y) <= s.w / 2) return { strokes: drawing.strokes, stamps: drawing.stamps.filter((_, n) => n !== i) };
  }
  for (let i = drawing.strokes.length - 1; i >= 0; i -= 1) {
    const s = drawing.strokes[i];
    if (!s) continue;
    for (let n = 0; n < s.p.length; n += 2) {
      const ax = s.p[n] ?? 0;
      const ay = s.p[n + 1] ?? 0;
      if (distance(ax, ay, s.p[n + 2] ?? ax, s.p[n + 3] ?? ay) <= s.w / 2) return { strokes: drawing.strokes.filter((_, m) => m !== i), stamps: drawing.stamps };
    }
  }
  return null;
}
