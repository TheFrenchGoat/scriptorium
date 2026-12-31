// Traces des cartes : simplification, courbes et points modifiables.
import type { WbDrawing } from "./wb-draw";
import type { WbSel } from "./wb-layers";

// Au-dela, les points sont trop serres pour etre attrapes un par un.
export const WB_MAX_NODES = 60;
const round = (value: number): number => Math.round(value * 10000) / 10000;
const unit = (value: number): number => round(Math.min(1, Math.max(0, value)));

// Garde seulement les points qui comptent pour la forme (Douglas-Peucker).
export function wbSimplify(p: readonly number[], ratio: number, limit: number): number[] {
  const count = Math.floor(p.length / 2);
  if (count < 3) return [...p];
  const x = (n: number): number => p[n * 2] ?? 0;
  const y = (n: number): number => (p[n * 2 + 1] ?? 0) / ratio;
  const keep = new Set<number>([0, count - 1]);
  const stack: [number, number][] = [[0, count - 1]];
  while (stack.length > 0) {
    const [from, to] = stack.pop() ?? [0, 0];
    const dx = x(to) - x(from);
    const dy = y(to) - y(from);
    const length = dx * dx + dy * dy;
    let far = limit;
    let best = -1;
    for (let n = from + 1; n < to; n += 1) {
      const k = length > 0 ? Math.min(1, Math.max(0, ((x(n) - x(from)) * dx + (y(n) - y(from)) * dy) / length)) : 0;
      const away = Math.hypot(x(n) - x(from) - k * dx, y(n) - y(from) - k * dy);
      if (away > far) { far = away; best = n; }
    }
    if (best > 0) {
      keep.add(best);
      stack.push([from, best], [best, to]);
    }
  }
  return [...keep].sort((a, b) => a - b).flatMap((n) => [p[n * 2] ?? 0, p[n * 2 + 1] ?? 0]);
}

// Ligne qui passe par tous les points, droite ou courbe, en unites du dessin.
export function wbLinePath(p: readonly number[], height: number, straight: boolean): string {
  const points: [number, number][] = [];
  for (let n = 0; n + 1 < p.length; n += 2) points.push([(p[n] ?? 0) * 1000, (p[n + 1] ?? 0) * height]);
  const at = (n: number): [number, number] => points[Math.min(points.length - 1, Math.max(0, n))] ?? [0, 0];
  const text = (value: number): string => String(Math.round(value * 10) / 10);
  let path = "M" + text(at(0)[0]) + " " + text(at(0)[1]);
  for (let n = 1; n < points.length; n += 1) {
    const [a, b, c, d] = [at(n - 2), at(n - 1), at(n), at(n + 1)];
    if (straight) path += " L" + text(c[0]) + " " + text(c[1]);
    else path += " C" + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map(text).join(" ");
  }
  return path;
}

// Points intermediaires de la ligne telle qu elle est dessinee (memes courbes que wbLinePath).
export function wbCurve(p: readonly number[], straight: boolean, steps = 8): number[] {
  const count = p.length / 2;
  if (straight || count < 3) return [...p];
  const out: number[] = [p[0] ?? 0, p[1] ?? 0];
  const at = (n: number, axis: number): number => p[Math.min(count - 1, Math.max(0, n)) * 2 + axis] ?? 0;
  for (let n = 1; n < count; n += 1) {
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      const u = 1 - t;
      for (const axis of [0, 1]) {
        const [a, b, c, d] = [at(n - 2, axis), at(n - 1, axis), at(n, axis), at(n + 1, axis)];
 out.push(k === steps ? c : u * u * u * b + 3 * u * u * t * (b + (c - a) / 6) + 3 * u * t * t * (c - (d - b) / 6) + t * t * t * c);
      }
    }
  }
  return out;
}

export interface WbNodes { p: readonly number[]; closed: boolean; min: number; curve?: true }

// Points d un element dont la forme peut etre reprise.
export function wbNodesOf(drawing: WbDrawing, sel: WbSel): WbNodes | null {
  if (sel.kind === "paths") { const s = drawing.paths?.[sel.index]; return s ? { p: s.p, closed: false, min: 2, ...(s.s ? {} : { curve: true as const }) } : null; }
  if (sel.kind === "zones" || sel.kind === "lands" || sel.kind === "towns") { const s = drawing[sel.kind]?.[sel.index]; return s ? { p: s.p, closed: true, min: 3 } : null; }
  if (sel.kind !== "strokes") return null;
  const s = drawing.strokes[sel.index];
  return s && (s.t === "road" || s.t === "river" || s.t === "rail") ? { p: s.p, closed: false, min: 2 } : null;
}

export function setWbNodes(drawing: WbDrawing, sel: WbSel, p: number[]): WbDrawing {
  const list = (drawing[sel.kind] ?? []) as readonly object[];
  return { ...drawing, [sel.kind]: list.map((entry, n) => (n === sel.index ? { ...entry, p } : entry)) } as WbDrawing;
}

export function moveWbNode(p: readonly number[], n: number, x: number, y: number): number[] {
  // Trace referme sur lui-meme : son premier et son dernier point restent ensemble.
  const last = p.length / 2 - 1;
  const loop = last > 2 && p[0] === p[last * 2] && p[1] === p[last * 2 + 1];
  const moving = loop && (n === 0 || n === last) ? [0, last] : [n];
  return p.map((value, i) => (moving.includes(Math.floor(i / 2)) ? unit(i % 2 === 0 ? x : y) : value));
}

// Ajoute un point juste apres le numero n.
export function addWbNode(p: readonly number[], n: number, x: number, y: number): number[] {
  return [...p.slice(0, n * 2 + 2), unit(x), unit(y), ...p.slice(n * 2 + 2)];
}

export function dropWbNode(nodes: WbNodes, n: number): number[] | null {
  return nodes.p.length / 2 <= nodes.min ? null : nodes.p.filter((_, i) => i !== n * 2 && i !== n * 2 + 1);
}

// Point ou milieu le plus proche. Un milieu serre entre deux points n est pas propose.
export function wbGrab(nodes: WbNodes, x: number, y: number, ratio: number, reach: number): { node: number; insert: boolean } | null {
  let best: { node: number; insert: boolean } | null = null;
  let near = reach;
  const test = (px: number, py: number, node: number, insert: boolean): void => {
    const away = Math.hypot(px - x, (py - y) / ratio);
    if (away <= near) { near = away; best = { node, insert }; }
  };
  wbMiddles(nodes).forEach((spot, n) => { if (isWbMiddleFree(nodes, n, ratio, reach)) test(spot.x, spot.y, n, true); });
  for (let n = 0; n < nodes.p.length / 2; n += 1) test(nodes.p[n * 2] ?? 0, nodes.p[n * 2 + 1] ?? 0, n, false);
  return best;
}

export function isWbMiddleFree(nodes: WbNodes, n: number, ratio: number, reach: number): boolean {
  const m = (n + 1) % (nodes.p.length / 2);
  return Math.hypot((nodes.p[n * 2] ?? 0) - (nodes.p[m * 2] ?? 0), ((nodes.p[n * 2 + 1] ?? 0) - (nodes.p[m * 2 + 1] ?? 0)) / ratio) > reach * 2.5;
}

// Milieux des segments : les attraper ajoute un point.
export function wbMiddles(nodes: WbNodes): { x: number; y: number }[] {
  const count = nodes.p.length / 2;
  if (nodes.curve) {
    const fine = wbCurve(nodes.p, false, 2);
    if (count > 2) return Array.from({ length: count - 1 }, (_, n) => ({ x: fine[n * 4 + 2] ?? 0, y: fine[n * 4 + 3] ?? 0 }));
  }
  return Array.from({ length: nodes.closed ? count : count - 1 }, (_, n) => {
    const m = (n + 1) % count;
    return { x: ((nodes.p[n * 2] ?? 0) + (nodes.p[m * 2] ?? 0)) / 2, y: ((nodes.p[n * 2 + 1] ?? 0) + (nodes.p[m * 2 + 1] ?? 0)) / 2 };
  });
}
