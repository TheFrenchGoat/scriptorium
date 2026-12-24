// Alertes de coherence (1.8), a partir des fiches evolutives.
import type { WbState } from "./wb-states";

export interface WbAlert {
  kind: "after-death" | "two-places" | "mentioned-after-death";
  itemId: string;
  // Chapitre ou scene ou se trouve le probleme.
  at: string;
  // Moment de la mort, pour les alertes liees a une mort.
  since?: string;
  places?: string[];
}

// Identite d une alerte ignoree : si la situation change, elle revient.
export function wbAlertKey(alert: WbAlert): string {
  return [alert.kind, alert.itemId, alert.at, alert.since ?? "", (alert.places ?? []).slice().sort().join(",")].join("|");
}

export function cleanIgnoredAlerts(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keys = value.filter((key): key is string => typeof key === "string" && key.length > 0 && key.length <= 2000);
  const unique = Array.from(new Set(keys)).slice(0, 1000);
  return unique.length > 0 ? unique : undefined;
}

export function wbAlerts(
  world: Readonly<Record<string, { states?: WbState[] }>>,
  order: readonly string[],
  // Chapitres ou scenes dont le texte cite la fiche.
  mentions?: (itemId: string) => readonly string[]
): WbAlert[] {
  const alerts: WbAlert[] = [];
  for (const [itemId, item] of Object.entries(world)) {
    const states = (item.states || []).filter((state) => order.includes(state.at));
    let death: string | null = null;
    for (const state of states) {
      if (state.field === "@death" && (death === null || order.indexOf(state.at) < order.indexOf(death))) death = state.at;
    }
    for (const at of order) {
      const here = states.filter((state) => state.at === at);
      if (death !== null && order.indexOf(at) > order.indexOf(death) && here.some((state) => state.field !== "@death")) {
        alerts.push({ kind: "after-death", itemId, at, since: death });
      }
      const places = Array.from(new Set(here.filter((state) => state.field === "@place" && state.value).map((state) => state.value)));
      if (places.length > 1) alerts.push({ kind: "two-places", itemId, at, places });
    }
    if (death !== null && mentions) {
      const cited = mentions(itemId);
      for (const at of order) {
        if (order.indexOf(at) > order.indexOf(death) && cited.includes(at)) {
          alerts.push({ kind: "mentioned-after-death", itemId, at, since: death });
        }
      }
    }
  }
  return alerts;
}
