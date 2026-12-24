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

// Cartes supplementaires. La premiere carte reste dans wbMapImage et wbMapPins.
export interface WbExtraMap {
  // Fiche de lieu dont cette carte est l interieur.
  place?: string;
  id: string;
  name: string;
  image?: string;
  pins?: Record<string, WbPoint>;
}

export function cleanWbMapName(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const name = value.trim().slice(0, 80);
  return name.length > 0 ? name : undefined;
}

export function cleanWbMaps(value: unknown, itemIds: ReadonlySet<string>): WbExtraMap[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>(["main"]);
  const maps: WbExtraMap[] = [];
  for (const raw of value) {
    if (maps.length >= 30 || !raw || typeof raw !== "object") continue;
    const entry = raw as { id?: unknown; name?: unknown; image?: unknown; pins?: unknown };
    if (typeof entry.id !== "string" || entry.id.length === 0 || entry.id.length > 64 || seen.has(entry.id)) continue;
    seen.add(entry.id);
    const map: WbExtraMap = { id: entry.id, name: cleanWbMapName(entry.name) ?? "?" };
    const image = cleanWbMapImage(entry.image);
    const pins = cleanWbMapPins(entry.pins, itemIds);
    if (image) map.image = image;
    if (pins) map.pins = pins;
    const place = (raw as { place?: unknown }).place;
    if (typeof place === "string" && itemIds.has(place)) map.place = place;
    maps.push(map);
  }
  return maps.length > 0 ? maps : undefined;
}
