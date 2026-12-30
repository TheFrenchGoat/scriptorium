// src/renderer/lib/wb-relations-layout.ts
// Calculs de la vue des relations : disposition du graphe, arbre
// généalogique, tracé des traits et zoom. Aucun affichage ici.
import type { WbRelation } from '../../shared/types';
import type { WbTreeRole } from './wb-config';

export const NODE_RADIUS = 26;
export const SPRING_LENGTH = 190;
export const REPULSION = 45000;
export const GRAVITY = 0.004;
export const LAYOUT_ITERATIONS = 300;

export const TREE_BOX_W = 170;
export const TREE_BOX_H = 54;
export const TREE_ROW_H = 130;
export const TREE_GAP = 40;
export const TREE_PARTNER_GAP = 28;
export const TREE_MAX_NODES = 400;

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 3;

export interface Point {
  x: number;
  y: number;
}

export interface ViewBox {
  x: number;
  y: number;
  k: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface FamilyMaps {
  parents: Map<string, Set<string>>;
  children: Map<string, Set<string>>;
  partners: Map<string, Set<string>>;
  siblings: Map<string, Set<string>>;
  members: Set<string>;
  /** Liens adoptifs, clé « parent|enfant ». */
  adoptive: Set<string>;
  /** Demi-frères et demi-sœurs, clé donnée par pairKey. */
  halfSiblings: Set<string>;
}

export interface TreeNode {
  id: string;
  x: number;
  y: number;
}

export interface TreeLink {
  key: string;
  d: string;
  role: WbTreeRole;
}

export interface TreeLayout {
  nodes: TreeNode[];
  links: TreeLink[];
  bounds: Bounds;
}

export function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

/** Zoom autour d'un point de l'écran (coordonnées locales au SVG). */
export function zoomAt(view: ViewBox, px: number, py: number, factor: number): ViewBox {
  const k = clampZoom(view.k * factor);
  const ratio = k / view.k;
  return {
    k,
    x: px - (px - view.x) * ratio,
    y: py - (py - view.y) * ratio,
  };
}

export function extendBounds(bounds: Bounds | null, minX: number, minY: number, maxX: number, maxY: number): Bounds {
  if (!bounds) return { minX, minY, maxX, maxY };
  return {
    minX: Math.min(bounds.minX, minX),
    minY: Math.min(bounds.minY, minY),
    maxX: Math.max(bounds.maxX, maxX),
    maxY: Math.max(bounds.maxY, maxY),
  };
}

export function moveToward(from: Point, to: Point, distance: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.01) return from;
  return {
    x: from.x + (dx / length) * distance,
    y: from.y + (dy / length) * distance,
  };
}

/**
 * Tracé d'un trait entre deux ronds. `offset` courbe le trait (relations
 * multiples entre les deux mêmes fiches).
 */
export function edgeGeometry(a: Point, b: Point, offset: number, arrow: boolean): { path: string; label: Point } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const control: Point = {
    x: (a.x + b.x) / 2 + (-dy / length) * offset,
    y: (a.y + b.y) / 2 + (dx / length) * offset,
  };
  const start = moveToward(a, control, NODE_RADIUS);
  const end = moveToward(b, control, NODE_RADIUS + (arrow ? 3 : 0));
  return {
    path: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,
    label: {
      x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
      y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
    },
  };
}

/**
 * Disposition par forces. Les fiches qui ont déjà une position (`fixed`)
 * ne bougent pas ; seules les nouvelles sont placées.
 */
export function layoutGraph(ids: string[], edges: Array<[string, string]>, fixed: Record<string, Point>): Record<string, Point> {
  const result: Record<string, Point> = {};
  const idSet = new Set(ids);
  const neighbors = new Map<string, string[]>();
  for (const id of ids) neighbors.set(id, []);

  const links: Array<[string, string]> = [];
  for (const edge of edges) {
    const a = edge[0];
    const b = edge[1];
    if (!idSet.has(a) || !idSet.has(b) || a === b) continue;
    links.push(edge);
    neighbors.get(a)?.push(b);
    neighbors.get(b)?.push(a);
  }

  let sumX = 0;
  let sumY = 0;
  let fixedCount = 0;
  for (const id of ids) {
    const point = fixed[id];
    if (point) {
      result[id] = { x: point.x, y: point.y };
      sumX += point.x;
      sumY += point.y;
      fixedCount += 1;
    }
  }
  const center: Point = fixedCount > 0 ? { x: sumX / fixedCount, y: sumY / fixedCount } : { x: 0, y: 0 };

  // Placement initial : près d'un voisin déjà placé, sinon en spirale.
  const free: string[] = [];
  let index = 0;
  for (const id of ids) {
    if (result[id]) continue;
    free.push(id);
    const anchorId = (neighbors.get(id) ?? []).find((other) => Boolean(result[other]));
    const anchor = anchorId ? result[anchorId] : undefined;
    const base = anchor ?? center;
    const angle = index * 2.39996;
    const radius = anchor ? SPRING_LENGTH * 0.8 : 60 + 45 * Math.sqrt(index + 1) + (fixedCount > 0 ? 220 : 0);
    result[id] = {
      x: base.x + Math.cos(angle) * radius,
      y: base.y + Math.sin(angle) * radius,
    };
    index += 1;
  }

  if (free.length === 0) return result;

  const isFree = new Set(free);

  for (let step = 0; step < LAYOUT_ITERATIONS; step += 1) {
    const limit = 40 * (1 - step / LAYOUT_ITERATIONS) + 2;
    const moves = new Map<string, Point>();
    for (const id of free) moves.set(id, { x: 0, y: 0 });

    // Répulsion entre toutes les fiches.
    for (let i = 0; i < ids.length; i += 1) {
      const a = ids[i] as string;
      const pa = result[a] as Point;
      for (let j = i + 1; j < ids.length; j += 1) {
        const b = ids[j] as string;
        if (!isFree.has(a) && !isFree.has(b)) continue;
        const pb = result[b] as Point;
        let dx = pa.x - pb.x;
        let dy = pa.y - pb.y;
        let dist2 = dx * dx + dy * dy;
        if (dist2 < 0.01) {
          dx = 0.1 * (j - i);
          dy = 0.1;
          dist2 = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(dist2);
        const force = REPULSION / dist2;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const ma = moves.get(a);
        if (ma) {
          ma.x += fx;
          ma.y += fy;
        }
        const mb = moves.get(b);
        if (mb) {
          mb.x -= fx;
          mb.y -= fy;
        }
      }
    }

    // Ressorts le long des relations.
    for (const link of links) {
      const a = link[0];
      const b = link[1];
      const pa = result[a] as Point;
      const pb = result[b] as Point;
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist - SPRING_LENGTH) * 0.06;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const ma = moves.get(a);
      if (ma) {
        ma.x += fx;
        ma.y += fy;
      }
      const mb = moves.get(b);
      if (mb) {
        mb.x -= fx;
        mb.y -= fy;
      }
    }

    // Légère attraction vers le centre, puis déplacement limité.
    for (const id of free) {
      const move = moves.get(id);
      const point = result[id];
      if (!move || !point) continue;
      move.x += (center.x - point.x) * GRAVITY;
      move.y += (center.y - point.y) * GRAVITY;
      const length = Math.hypot(move.x, move.y);
      if (length > limit) {
        move.x *= limit / length;
        move.y *= limit / length;
      }
      point.x += move.x;
      point.y += move.y;
    }
  }

  return result;
}

export function addTo(map: Map<string, Set<string>>, key: string, value: string): void {
  let set = map.get(key);
  if (!set) {
    set = new Set<string>();
    map.set(key, set);
  }
  set.add(value);
}

/**
 * Liens familiaux (seuls les types ayant un rôle d'arbre comptent).
 */
export function pairKey(a: string, b: string): string {
  return a < b ? a + '|' + b : b + '|' + a;
}

/**
 * Placement des nouvelles fiches du graphe. Celles qui n'ont aucune relation
 * visible sont rangées en grille sous le graphe : laissées à la simulation,
 * elles étaient repoussées loin des autres, parfois hors de l'écran.
 */
export function layoutWithLoners(ids: string[], edges: Array<[string, string]>, fixed: Record<string, Point>): Record<string, Point> {
  const idSet = new Set(ids);
  const linked = new Set<string>();
  for (const edge of edges) {
    const a = edge[0];
    const b = edge[1];
    if (a === b || !idSet.has(a) || !idSet.has(b)) continue;
    linked.add(a);
    linked.add(b);
  }
  const loners = ids.filter((id) => !fixed[id] && !linked.has(id));
  if (loners.length === 0) return layoutGraph(ids, edges, fixed);
  const lonerSet = new Set(loners);
  const result = layoutGraph(ids.filter((id) => !lonerSet.has(id)), edges, fixed);
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const id of ids) {
    const point = result[id] ?? fixed[id];
    if (!point) continue;
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  const gapX = 170;
  const gapY = 120;
  const hasOthers = Number.isFinite(minX);
  const centerX = hasOthers ? (minX + maxX) / 2 : 0;
  const startY = hasOthers ? maxY + gapY + 40 : 0;
  const cols = Math.max(1, Math.ceil(Math.sqrt(loners.length * 2)));
  const usedCols = Math.min(cols, loners.length);
  const startX = centerX - ((usedCols - 1) * gapX) / 2;
  loners.forEach((id, index) => {
    result[id] = { x: startX + (index % cols) * gapX, y: startY + Math.floor(index / cols) * gapY };
  });
  return result;
}
export function buildFamily(relations: WbRelation[], roleOf: (typeId: string) => WbTreeRole | undefined): FamilyMaps {
  const family: FamilyMaps = {
    parents: new Map(),
    children: new Map(),
    partners: new Map(),
    siblings: new Map(),
    members: new Set(),
    adoptive: new Set(),
    halfSiblings: new Set(),
  };
  for (const relation of relations) {
    const role = roleOf(relation.typeId);
    if (!role) continue;
    const a = relation.sourceId;
    const b = relation.targetId;
    if (role === 'parent' || role === 'adoptiveParent') {
      addTo(family.parents, b, a);
      addTo(family.children, a, b);
      if (role === 'adoptiveParent') family.adoptive.add(a + '|' + b);
    } else if (role === 'partner') {
      addTo(family.partners, a, b);
      addTo(family.partners, b, a);
    } else {
      addTo(family.siblings, a, b);
      addTo(family.siblings, b, a);
      if (role === 'halfSibling') family.halfSiblings.add(pairKey(a, b));
    }
    family.members.add(a);
    family.members.add(b);
  }
  return family;
}

export function toUnits(row: string[], partners: Map<string, Set<string>>): string[][] {
  const used = new Set<string>();
  const units: string[][] = [];
  for (const id of row) {
    if (used.has(id)) continue;
    const unit: string[] = [id];
    used.add(id);
    partners.get(id)?.forEach((partner) => {
      if (row.includes(partner) && !used.has(partner)) {
        unit.push(partner);
        used.add(partner);
      }
    });
    units.push(unit);
  }
  return units;
}

/**
 * Arbre généalogique autour d'une personne : générations en lignes,
 * couples côte à côte, ordre ajusté pour limiter les croisements.
 */
export function buildTree(rootId: string, family: FamilyMaps): TreeLayout {
  const generation = new Map<string, number>();
  const order: string[] = [];
  const queue: string[] = [rootId];
  generation.set(rootId, 0);

  while (queue.length > 0 && order.length < TREE_MAX_NODES) {
    const id = queue.shift() as string;
    order.push(id);
    const level = generation.get(id) ?? 0;
    const visit = (set: Set<string> | undefined, delta: number): void => {
      set?.forEach((other) => {
        if (!generation.has(other)) {
          generation.set(other, level + delta);
          queue.push(other);
        }
      });
    };
    visit(family.parents.get(id), -1);
    visit(family.partners.get(id), 0);
    visit(family.siblings.get(id), 0);
    visit(family.children.get(id), 1);
  }

  const inTree = new Set(order);
  const levels = Array.from(new Set(order.map((id) => generation.get(id) ?? 0))).sort((a, b) => a - b);
  const unitRows: string[][][] = levels.map((level) => toUnits(order.filter((id) => generation.get(id) === level), family.partners));

  const rankIn = (units: string[][]): Map<string, number> => {
    const ranks = new Map<string, number>();
    let rank = 0;
    for (const unit of units) {
      for (const id of unit) {
        ranks.set(id, rank);
        rank += 1;
      }
    }
    return ranks;
  };

  const reorder = (rowIndex: number, refIndex: number, related: Map<string, Set<string>>): void => {
    const current = unitRows[rowIndex];
    const reference = unitRows[refIndex];
    if (!current || !reference) return;
    const ranks = rankIn(reference);
    const scored = current.map((unit, position) => {
      let sum = 0;
      let count = 0;
      for (const id of unit) {
        related.get(id)?.forEach((other) => {
          const rank = ranks.get(other);
          if (rank !== undefined) {
            sum += rank;
            count += 1;
          }
        });
      }
      return { unit, score: count > 0 ? sum / count : position };
    });
    scored.sort((a, b) => a.score - b.score);
    unitRows[rowIndex] = scored.map((entry) => entry.unit);
  };

  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 1; i < unitRows.length; i += 1) reorder(i, i - 1, family.parents);
    for (let i = unitRows.length - 2; i >= 0; i -= 1) reorder(i, i + 1, family.children);
  }

  // Coordonnées : chaque ligne est centrée sur 0.
  const nodes: TreeNode[] = [];
  const positions = new Map<string, Point>();
  unitRows.forEach((units, rowIndex) => {
    let width = 0;
    units.forEach((unit, unitIndex) => {
      width += unit.length * TREE_BOX_W + (unit.length - 1) * TREE_PARTNER_GAP;
      if (unitIndex > 0) width += TREE_GAP;
    });
    let x = -width / 2;
    const y = rowIndex * TREE_ROW_H;
    units.forEach((unit, unitIndex) => {
      if (unitIndex > 0) x += TREE_GAP;
      unit.forEach((id, memberIndex) => {
        if (memberIndex > 0) x += TREE_PARTNER_GAP;
        const point = { x: x + TREE_BOX_W / 2, y };
        positions.set(id, point);
        nodes.push({ id, x: point.x, y: point.y });
        x += TREE_BOX_W;
      });
    });
  });

  const links: TreeLink[] = [];
  const halfW = TREE_BOX_W / 2;
  const halfH = TREE_BOX_H / 2;

  // Couples : trait horizontal entre les deux cadres.
  family.partners.forEach((set, a) => {
    set.forEach((b) => {
      if (a >= b || !inTree.has(a) || !inTree.has(b)) return;
      const pa = positions.get(a);
      const pb = positions.get(b);
      if (!pa || !pb || pa.y !== pb.y) return;
      const left = pa.x < pb.x ? pa : pb;
      const right = pa.x < pb.x ? pb : pa;
      links.push({ key: 'p-' + a + '-' + b, d: `M ${left.x + halfW} ${left.y} H ${right.x - halfW}`, role: 'partner' });
    });
  });

  // Parents vers enfants (depuis le milieu du couple quand les deux parents
  // sont ensemble).
  for (const childId of order) {
    const child = positions.get(childId);
    if (!child) continue;
    const parentIds = Array.from(family.parents.get(childId) ?? new Set<string>()).filter((id) => inTree.has(id));
    if (parentIds.length === 0) continue;
    const childTop = child.y - halfH;
    const midY = childTop - (TREE_ROW_H - TREE_BOX_H) / 2;
    const first = parentIds[0] as string;
    const second = parentIds[1];
    const p1 = positions.get(first);
    const p2 = second ? positions.get(second) : undefined;
    const isCouple = parentIds.length === 2 && second !== undefined && Boolean(family.partners.get(first)?.has(second)) && p1 !== undefined && p2 !== undefined && p1.y === p2.y && p1.y < child.y;
    const adoptiveFirst = family.adoptive.has(first + '|' + childId);
    const adoptiveSecond = second !== undefined && family.adoptive.has(second + '|' + childId);
    if (isCouple && p1 && p2 && adoptiveFirst === adoptiveSecond) {
      const startX = (p1.x + p2.x) / 2;
      links.push({ key: 'c-' + childId, d: `M ${startX} ${p1.y} V ${midY} H ${child.x} V ${childTop}`, role: adoptiveFirst ? 'adoptiveParent' : 'parent' });
      continue;
    }
    for (const parentId of parentIds) {
      const parent = positions.get(parentId);
      if (!parent) continue;
      const parentRole: WbTreeRole = family.adoptive.has(parentId + '|' + childId) ? 'adoptiveParent' : 'parent';
      if (parent.y >= child.y) {
        links.push({ key: 'c-' + parentId + '-' + childId, d: `M ${parent.x} ${parent.y} L ${child.x} ${child.y}`, role: parentRole });
      } else {
        links.push({ key: 'c-' + parentId + '-' + childId, d: `M ${parent.x} ${parent.y + halfH} V ${midY} H ${child.x} V ${childTop}`, role: parentRole });
      }
    }
  }

  // Frères et sœurs sans parent commun affiché : crochet au-dessus.
  family.siblings.forEach((set, a) => {
    set.forEach((b) => {
      if (a >= b || !inTree.has(a) || !inTree.has(b)) return;
      const half = family.halfSiblings.has(pairKey(a, b));
      const parentsA = family.parents.get(a);
      const parentsB = family.parents.get(b);
      let shared = false;
      parentsA?.forEach((parentId) => {
        if (parentsB?.has(parentId) && inTree.has(parentId)) shared = true;
      });
      if (shared && !half) return;
      const pa = positions.get(a);
      const pb = positions.get(b);
      if (!pa || !pb || pa.y !== pb.y) return;
      const top = pa.y - halfH;
      links.push({ key: 's-' + a + '-' + b, d: `M ${pa.x} ${top} V ${top - (half ? 10 : 16)} H ${pb.x} V ${top}`, role: half ? 'halfSibling' : 'sibling' });
    });
  });

  let bounds: Bounds = { minX: -halfW, minY: -halfH, maxX: halfW, maxY: halfH };
  for (const node of nodes) {
    bounds = extendBounds(bounds, node.x - halfW, node.y - halfH - 20, node.x + halfW, node.y + halfH);
  }

  return { nodes, links, bounds };
}
