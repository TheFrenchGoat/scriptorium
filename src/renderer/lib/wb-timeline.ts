// src/renderer/lib/wb-timeline.ts
// Evenements de la frise : ordre, place d un evenement et enregistrement.
// Commun a la frise de l atelier et a la fiche.
import type { WbTimelineEvent } from "../../shared/types";
import { yearOf } from "../../shared/wb-alerts";
import { randomUUID } from "../../shared/unique-id";
import type { TranslationKey } from "../i18n/dict";
import type { EditorController } from "../components/editor/useEditorController";
import { cloneWbData, pushWbHistory } from "./wb-history";

/** Ecart de position donne aux nouveaux evenements. */
export const SORT_STEP = 10;

export function makeEventId(): string {
  return "tl-" + randomUUID();
}

/** Tri stable : position, puis ordre d enregistrement. */
export function sortEvents(events: readonly WbTimelineEvent[]): WbTimelineEvent[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.sortKey - b.event.sortKey || a.index - b.index)
    .map((entry) => entry.event);
}

/**
 * Position d un evenement depose entre prev et next. La valeur actuelle est
 * gardee si elle convient ; sinon une valeur entiere intermediaire, ou a defaut
 * celle du precedent (l ordre du tableau departage).
 */
export function keyBetween(current: number, prev: number | undefined, next: number | undefined): number {
  if (prev === undefined && next === undefined) return Number.isFinite(current) ? current : SORT_STEP;
  if (prev === undefined && next !== undefined) return current <= next ? current : next - SORT_STEP;
  if (next === undefined && prev !== undefined) return current >= prev && Number.isFinite(current) ? current : prev + SORT_STEP;
  const low = prev as number;
  const high = next as number;
  if (current >= low && current <= high) return current;
  return high - low >= 2 ? low + Math.floor((high - low) / 2) : low;
}

/** Range l evenement d apres l annee de sa date, sinon a la fin. */
export function placeEvent(others: readonly WbTimelineEvent[], event: WbTimelineEvent): WbTimelineEvent[] {
  const ordered = sortEvents(others);
  const year = yearOf(event.dateLabel);
  const later = year === null ? -1 : ordered.findIndex((other) => {
    const otherYear = yearOf(other.dateLabel);
    return otherYear !== null && otherYear > year;
  });
  const at = later < 0 ? ordered.length : later;
  const sortKey = keyBetween(Number.NaN, ordered[at - 1]?.sortKey, ordered[at]?.sortKey);
  ordered.splice(at, 0, { ...event, sortKey: Number.isFinite(sortKey) ? sortKey : (ordered[at]?.sortKey ?? 0) - SORT_STEP });
  return ordered;
}

/** Enregistre la frise et ajoute une etape a l historique de l atelier. */
export function commitTimeline(controller: EditorController, next: WbTimelineEvent[], labelKey: TranslationKey): void {
  const before = cloneWbData(controller.data().wbTimeline ?? []);
  const after = cloneWbData(next);
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  const write = (events: WbTimelineEvent[]): void => {
    controller.data().wbTimeline = events;
    controller.touchProject();
  };
  write(next);
  pushWbHistory({
    tab: "timeline",
    labelKey,
    undo: () => write(cloneWbData(before)),
    redo: () => write(cloneWbData(after))
  });
}
