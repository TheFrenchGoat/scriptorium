// Changements d une fiche au fil du livre (1.8). Aucun import.
export interface WbState {
  id: string;
  // Nom du chapitre, ou identifiant de la scene.
  at: string;
  field: string;
  value: string;
}

function cut(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function cleanWbStates(value: unknown): WbState[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result: WbState[] = [];
  const used = new Set<string>();
  for (const entry of value) {
    if (result.length >= 500) break;
    if (!entry || typeof entry !== "object") continue;
    const raw = entry as Record<string, unknown>;
    const state = { id: cut(raw.id, 80), at: cut(raw.at, 500), field: cut(raw.field, 80), value: cut(raw.value, 2000) };
    if (!state.id || !state.at || !state.field || used.has(state.id)) continue;
    used.add(state.id);
    result.push(state);
  }
  return result.length > 0 ? result : undefined;
}

export function renameWbStateChapter(world: unknown, from: string, to: string): void {
  if (!world || typeof world !== "object") return;
  for (const item of Object.values(world as Record<string, { states?: WbState[] }>)) {
    if (!item || !Array.isArray(item.states)) continue;
    item.states = item.states.map((state) => (state.at === from ? { ...state, at: to } : state));
  }
}

// Ordre du livre ; les chapitres supprimes vont a la fin.
export function sortWbStates(states: readonly WbState[], order: readonly string[]): WbState[] {
  const rank = (state: WbState): number => {
    const index = order.indexOf(state.at);
    return index < 0 ? order.length : index;
  };
  return states.slice().sort((a, b) => rank(a) - rank(b));
}

// Dernier changement de chaque rubrique jusqu au point choisi (inclus).
export function wbStateAt(states: readonly WbState[], order: readonly string[], point: string): WbState[] {
  const limit = order.indexOf(point);
  const latest = new Map<string, WbState>();
  for (const state of sortWbStates(states, order)) {
    const index = order.indexOf(state.at);
    if (index >= 0 && index <= limit) latest.set(state.field, state);
  }
  return Array.from(latest.values());
}
