// src/renderer/lib/wb-graph-positions.ts
// Positions des ronds du graphe des relations.
import type { EditorController } from '../components/editor/useEditorController';
import type { Point } from './wb-relations-layout';

/** Positions des ronds du graphe (une seule clé, indexée par id de fiche). */
const POSITIONS_STORAGE_KEY = 'scriptorium.wbRelations.positions';

// Lot W7 : les positions des ronds sont enregistrees dans le projet
// (wbGraphPositions). L ancienne memoire commune a tous les projets
// (localStorage) n est plus que relue, pour un projet qui n a pas encore
// de positions : la disposition deja faite n est pas perdue.
export type PositionsHost = Pick<EditorController, 'data' | 'setSaveStatus' | 'saveWholeProject'>;

export function cleanPositions(source: unknown, world: Record<string, unknown>): Record<string, Point> {
  const result: Record<string, Point> = {};
  if (!source || typeof source !== 'object') return result;
  for (const [id, value] of Object.entries(source as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(world, id)) continue;
    const point = value as Partial<Point> | null;
    if (point && typeof point.x === 'number' && typeof point.y === 'number' && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      result[id] = { x: point.x, y: point.y };
    }
  }
  return result;
}

export function readLegacyPositions(): unknown {
  try {
    const raw = window.localStorage.getItem(POSITIONS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

/** Positions des fiches du projet (fiches existantes seulement). */
export function readPositions(host: PositionsHost): Record<string, Point> {
  const data = host.data();
  const world = (data.world ?? {}) as Record<string, unknown>;
  const stored = data.wbGraphPositions;
  if (stored && typeof stored === 'object') return cleanPositions(stored, world);
  return cleanPositions(readLegacyPositions(), world);
}

/** Ecrit les positions dans le projet ; save : enregistrement sur le disque. */
export function writePositions(host: PositionsHost, positions: Record<string, Point>, save: boolean): void {
  const rounded: Record<string, Point> = {};
  for (const [id, point] of Object.entries(positions)) {
    rounded[id] = { x: Math.round(point.x), y: Math.round(point.y) };
  }
  host.data().wbGraphPositions = rounded;
  if (save) {
    host.setSaveStatus('pending');
    void host.saveWholeProject();
  }
}

export function storePositions(host: PositionsHost, positions: Record<string, Point>): void {
  writePositions(host, positions, true);
}

/**
 * Modifie les positions enregistrees : un point remplace la position,
 * null la supprime (elle sera recalculee). Sert a annuler / retablir.
 */
export function patchStoredPositions(host: PositionsHost, patch: Record<string, Point | null>): void {
  const stored = readPositions(host);
  for (const [id, point] of Object.entries(patch)) {
    if (point) stored[id] = { x: point.x, y: point.y };
    else delete stored[id];
  }
  storePositions(host, stored);
}
