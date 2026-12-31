// Villes des cartes : maisons d un quartier, voies a eviter et portes des remparts.
import type { WbDrawing, WbPath, WbTown } from "./wb-draw";
import { insideWbLand } from "./wb-draw";
import { wbNoise } from "./wb-map-look";
import { sameWbList } from "./wb-layers";
import { wbCurve, wbSimplify } from "./wb-path";

// Voie en unites du dessin : points, demi-largeur, et maisons alignees le long ou non.
export interface WbRoad { p: number[]; r: number; street: boolean; gate: boolean }
// Maison : centre, largeur, profondeur, angle en radians et teinte.
export interface WbHouse { x: number; y: number; w: number; h: number; a: number; t: number }
export interface WbGate { x: number; y: number; a: number; w: number }

const MAX_HOUSES = 1400;

function units(p: readonly number[], height: number): number[] {
  return p.map((value, n) => value * (n % 2 === 0 ? 1000 : height));
}

const roadOf = new WeakMap<object, { height: number; road: WbRoad }>();
let lastRoads: WbRoad[] = [];

// Voies du dessin. La meme liste est rendue tant qu aucune voie ne change :
// les quartiers et les remparts ne sont alors pas recalcules.
export function wbRoads(drawing: WbDrawing, height: number): WbRoad[] {
  const roads: WbRoad[] = [];
  const keep = (entry: object, make: () => WbRoad): void => {
    const before = roadOf.get(entry);
    const road = before?.height === height ? before.road : make();
    if (before?.road !== road) roadOf.set(entry, { height, road });
    roads.push(road);
  };
  for (const path of drawing.paths ?? []) {
    if (path.k !== "street" && path.k !== "wall" && path.k !== "double") continue;
    const street = path.k !== "wall";
    keep(path, () => ({ p: units(wbCurve(path.p, path.s === true, 5), height), r: path.w * (street ? 500 : 900) + 1.5, street, gate: street }));
  }
  for (const stroke of drawing.strokes) {
    if (stroke.t !== "road" && stroke.t !== "river" && stroke.t !== "rail") continue;
    keep(stroke, () => ({ p: units(wbSimplify(stroke.p, 1000 / height, 0.002), height), r: stroke.w * 175 + 1.5, street: stroke.t === "road", gate: stroke.t === "road" }));
  }
  if (!sameWbList(roads, lastRoads)) lastRoads = roads;
  return lastRoads;
}

type Segment = [number, number, number, number, number];

function away(x: number, y: number, [ax, ay, bx, by]: Segment): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const k = length > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
  return Math.hypot(x - ax - k * dx, y - ay - k * dy);
}

export function wbCorners(house: WbHouse): [number, number][] {
  const cos = Math.cos(house.a);
  const sin = Math.sin(house.a);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => {
    const dx = (i * house.w) / 2;
    const dy = (j * house.h) / 2;
    return [house.x + dx * cos - dy * sin, house.y + dx * sin + dy * cos];
  });
}

// Deux rectangles tournes se chevauchent (axes separateurs).
function overlaps(a: WbHouse, b: WbHouse): boolean {
  if (Math.hypot(a.x - b.x, a.y - b.y) > (Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)) / 2) return false;
  const first = wbCorners(a);
  const second = wbCorners(b);
  for (const angle of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) {
    const along = ([x, y]: [number, number]): number => x * Math.cos(angle) + y * Math.sin(angle);
    const one = first.map(along);
    const two = second.map(along);
    if (Math.max(...one) <= Math.min(...two) + 0.3 || Math.max(...two) <= Math.min(...one) + 0.3) return false;
  }
  return true;
}

const FILL = [{ gap: 1.55, skip: 0.35 }, { gap: 1.2, skip: 0.1 }, { gap: 1.05, skip: 0.02 }];
const known = new WeakMap<WbTown, { key: string; houses: WbHouse[] }>();

// Maisons du quartier : le long des rues d abord, puis en rangees dans le reste.
// Le resultat ne depend que du quartier et des voies proches ; il est garde en memoire.
export function wbHouses(town: WbTown, roads: readonly WbRoad[], height: number): WbHouse[] {
  const p = units(town.p, height);
  const xs = p.filter((_, n) => n % 2 === 0);
  const ys = p.filter((_, n) => n % 2 === 1);
  const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  const near = roads.map((road) => {
    const segments: Segment[] = [];
    for (let n = 0; n + 3 < road.p.length; n += 2) {
      const [ax, ay, bx, by] = [road.p[n] ?? 0, road.p[n + 1] ?? 0, road.p[n + 2] ?? 0, road.p[n + 3] ?? 0];
      if (Math.max(ax, bx) + road.r < box.left || Math.min(ax, bx) - road.r > box.right || Math.max(ay, by) + road.r < box.top || Math.min(ay, by) - road.r > box.bottom) continue;
      segments.push([ax, ay, bx, by, road.r]);
    }
    return { street: road.street, segments };
  }).filter((road) => road.segments.length > 0);
  const key = String(height) + JSON.stringify(near);
  const before = known.get(town);
  if (before?.key === key) return before.houses;

  let area = 0;
  let front = 0;
  let turn = 0;
  for (let n = 0; n < xs.length; n += 1) {
    const m = (n + 1) % xs.length;
    const [ax, ay, bx, by] = [xs[n] ?? 0, ys[n] ?? 0, xs[m] ?? 0, ys[m] ?? 0];
    area += (ax * by - bx * ay) / 2;
    const length = Math.hypot(bx - ax, by - ay);
    if (length > front) { front = length; turn = Math.atan2(by - ay, bx - ax); }
  }
  const { gap, skip } = FILL[town.d - 1] ?? { gap: 1.2, skip: 0.1 };
  const size = Math.max(5, town.w * 1000 * (town.k === 0 ? 1 : 1.35), Math.sqrt(Math.abs(area) / MAX_HOUSES) / gap);
  const walls = near.flatMap((road) => road.segments);
  const houses: WbHouse[] = [];
  const cells = new Map<string, WbHouse[]>();
  const cell = size * 2.2;
  const add = (x: number, y: number, a: number, i: number, j: number): void => {
    if (houses.length >= MAX_HOUSES || !insideWbLand(p, x, y)) return;
    const house: WbHouse = { x, y, w: size * (0.82 + wbNoise(i, j * 3 + 1) * 0.36), h: size * (0.68 + wbNoise(i * 3 + 1, j) * 0.24), a, t: Math.floor(wbNoise(i + 5, j + 9) * 3) };
    const corners = wbCorners(house);
    if (!corners.every(([cx, cy]) => insideWbLand(p, cx, cy))) return;
    if (walls.some((wall) => away(x, y, wall) < wall[4] + house.h / 2 || corners.some(([cx, cy]) => away(cx, cy, wall) < wall[4]))) return;
    const [col, row] = [Math.floor(x / cell), Math.floor(y / cell)];
    for (let c = col - 1; c <= col + 1; c += 1) {
      for (let r = row - 1; r <= row + 1; r += 1) {
        if (cells.get(String(c) + "/" + String(r))?.some((other) => overlaps(house, other))) return;
      }
    }
    houses.push(house);
    const id = String(col) + "/" + String(row);
    const list = cells.get(id);
    if (list) list.push(house);
    else cells.set(id, [house]);
  };

  near.forEach((road, number) => {
    if (!road.street) return;
    const step = size * gap;
    let left = step / 2;
    let count = 0;
    for (const [ax, ay, bx, by, r] of road.segments) {
      const length = Math.hypot(bx - ax, by - ay);
      const angle = Math.atan2(by - ay, bx - ax);
      let done = 0;
      while (length - done >= left) {
        done += left;
        left = step;
        count += 1;
        for (const side of [-1, 1]) {
          if (wbNoise(count, number * 2 + side + 40) < skip * 0.6) continue;
          const far = side * (r + size * 0.48 + 1);
   add(ax + Math.cos(angle) * done - Math.sin(angle) * far, ay + Math.sin(angle) * done + Math.cos(angle) * far, angle, count, number * 2 + side + 60);
 }
      }
      left -= length - done;
    }
  });

  const middle = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  const reach = Math.hypot(box.right - box.left, box.bottom - box.top) / 2;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // Une ruelle toutes les deux rangees.
  let far = -reach;
  for (let row = 0; far <= reach; row += 1) {
    let along = -reach + wbNoise(row, 3) * size;
    for (let col = 0; along <= reach; col += 1) {
      if (wbNoise(col + 17, row + 29) >= skip) {
        add(middle.x + along * cos - far * sin, middle.y + along * sin + far * cos, turn + (wbNoise(col, row + 71) - 0.5) * 0.12, col, row);
      }
      along += size * gap * (col % 7 === 6 ? 1.6 : 1);
    }
    far += size * (row % 2 === 0 ? 0.98 : 1.5) * Math.max(1, gap * 0.88);
  }
  known.set(town, { key, houses });
  return houses;
}

// Porte a chaque endroit ou une rue traverse le rempart.
export function wbGates(path: WbPath, roads: readonly WbRoad[], height: number): WbGate[] {
  const wall = units(wbCurve(path.p, path.s === true, 5), height);
  const gates: WbGate[] = [];
  for (const road of roads) {
    if (!road.gate) continue;
    for (let n = 0; n + 3 < wall.length; n += 2) {
      const [ax, ay, bx, by] = [wall[n] ?? 0, wall[n + 1] ?? 0, wall[n + 2] ?? 0, wall[n + 3] ?? 0];
      for (let m = 0; m + 3 < road.p.length; m += 2) {
        const [cx, cy, dx, dy] = [road.p[m] ?? 0, road.p[m + 1] ?? 0, road.p[m + 2] ?? 0, road.p[m + 3] ?? 0];
        const cross = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
        if (Math.abs(cross) < 1e-9) continue;
        const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / cross;
        const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / cross;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const x = ax + (bx - ax) * t;
 const y = ay + (by - ay) * t;
        if (gates.length < 60 && !gates.some((gate) => Math.hypot(gate.x - x, gate.y - y) < road.r + gate.w / 2)) gates.push({ x, y, a: Math.atan2(by - ay, bx - ax), w: road.r * 2 });
      }
    }
  }
  return gates;
}
