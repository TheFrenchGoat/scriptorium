// Alertes de coherence (1.8), a partir des fiches evolutives.
import type { WbState } from "./wb-states";

export interface WbAlert {
  kind: "after-death" | "two-places" | "mentioned-after-death"
    | "death-before-birth" | "age-too-high" | "event-before-birth" | "event-after-death";
  // Pour les alertes de dates : valeur fautive, limite et nom de l evenement.
  value?: number;
  ref?: number;
  title?: string;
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

// Les alertes ignorees suivent le chapitre renomme.
export function renameWbAlertChapter(project: unknown, from: string, to: string): void {
  const store = project as { wbIgnoredAlerts?: string[] } | null | undefined;
  if (!store || !Array.isArray(store.wbIgnoredAlerts)) return;
  store.wbIgnoredAlerts = store.wbIgnoredAlerts.map((key) => key.split("|" + from + "|").join("|" + to + "|"));
}

export function cleanIgnoredAlerts(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keys = value.filter((key): key is string => typeof key === "string" && key.length > 0 && key.length <= 2000);
  const unique = Array.from(new Set(keys)).slice(0, 1000);
  return unique.length > 0 ? unique : undefined;
}

// Annee d une date libre. Au moindre doute : null, donc aucune alerte.
export function yearOf(text: unknown): number | null {
  if (typeof text !== "string" || /\bav\.|\bavant\b|\bB\.?C\b/i.test(text)) return null;
  const long = text.match(/\b\d{3,4}\b/g);
  if (long) return long.length === 1 ? Number(long[0]) : null;
  const short = text.match(/\b(?:an|year)\s+(\d{1,2})\b/i);
  return short ? Number(short[1]) : null;
}

export function wbAlerts(
  world: Readonly<Record<string, { states?: WbState[]; content?: Record<string, string> }>>,
  order: readonly string[],
  // Chapitres ou scenes dont le texte cite la fiche.
  mentions?: (itemId: string) => readonly string[],
  // Evenements de la frise.
  events: readonly { id: string; title: string; dateLabel: string; itemIds: readonly string[] }[] = []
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
    const birth = yearOf(item.content?.["birthdate"]);
    const end = yearOf(item.content?.["deathdate"]);
    if (birth !== null && end !== null) {
      if (end < birth) {
        alerts.push({ kind: "death-before-birth", itemId, at: "", since: birth + "/" + end, value: end, ref: birth });
      } else {
        // Un age plus petit reste possible : c est l age au moment du recit.
        const age = /^\s*(\d{1,4})\s*(?:ans?|years?(?: old)?)?\s*$/i.exec(item.content?.["age"] ?? "");
        if (age && Number(age[1]) > end - birth) {
          alerts.push({ kind: "age-too-high", itemId, at: "", since: age[1] + "/" + birth + "/" + end, value: Number(age[1]), ref: end - birth });
        }
      }
    }
    for (const event of events) {
      const year = yearOf(event.dateLabel);
      if (year === null || !event.itemIds.includes(itemId)) continue;
      const title = event.title || event.dateLabel;
      if (birth !== null && year < birth) {
        alerts.push({ kind: "event-before-birth", itemId, at: event.id, since: year + "/" + birth, value: year, ref: birth, title });
      } else if (end !== null && year > end && (birth === null || end >= birth)) {
        alerts.push({ kind: "event-after-death", itemId, at: event.id, since: year + "/" + end, value: year, ref: end, title });
      }
    }
  }
  return alerts;
}
