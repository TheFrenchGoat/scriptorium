// Carte et trajets (1.8).
import { sortWbStates, type WbState } from "./wb-states";

export interface WbPoint {
  x: number;
  y: number;
}

export function cleanWbMapImage(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 8000000) return undefined;
  const ok = ["data:image/webp;base64,", "data:image/jpeg;base64,", "data:image/png;base64,"].some((start) => value.startsWith(start));
  return ok ? value : undefined;
}

// Positions en proportion de l image (0 a 1), fiches existantes seulement.
export function cleanWbMapPins(value: unknown, itemIds: ReadonlySet<string>): Record<string, WbPoint> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const result: Record<string, WbPoint> = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!itemIds.has(id) || !raw || typeof raw !== "object") continue;
    const { x, y } = raw as { x?: unknown; y?: unknown };
    if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    result[id] = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

// Lieux successifs d une fiche dans l ordre du livre, jusqu au point donne (inclus).
export function wbRoute(states: readonly WbState[], order: readonly string[], limit: string | null): { place: string; at: string }[] {
  const last = limit === null || !order.includes(limit) ? order.length - 1 : order.indexOf(limit);
  const route: { place: string; at: string }[] = [];
  for (const state of sortWbStates(states, order)) {
    const index = order.indexOf(state.at);
    if (state.field !== "@place" || index < 0 || index > last) continue;
    if (route[route.length - 1]?.place !== state.value) route.push({ place: state.value, at: state.at });
  }
  return route;
}
