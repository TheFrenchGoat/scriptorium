// src/renderer/components/editor/WbAlerts.tsx
// Centre de coherence : une entree par fiche, une ligne par probleme, avec un
// bouton vers chaque chapitre concerne et la possibilite d ignorer.
import React from "react";
import { useI18n } from "../../i18n";
import { wbAlerts, wbAlertKey, type WbAlert } from "../../../shared/wb-alerts";
import { wbTransportsOf, wbPlacesDistance, wbFormatKm, wbFormatTime } from "../../../shared/wb-travel";
import { goToMention } from "../../lib/go-to-mention";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import { openWbPanel } from "../../lib/wb-panel";
import { closeWbWorkspace, openWbTimelineFor } from "../../lib/wb-workspace";
import type { EditorController } from "./useEditorController";
import "./wb-alerts.css";

/** Un probleme affiche : plusieurs citations apres une mort n en font qu un. */
interface Problem {
  alert: WbAlert;
  keys: string[];
  chapters: string[];
}

function toProblems(alerts: readonly WbAlert[]): Map<string, Problem[]> {
  const byItem = new Map<string, Problem[]>();
  for (const alert of alerts) {
    const list = byItem.get(alert.itemId) ?? [];
    byItem.set(alert.itemId, list);
    const same = alert.kind === "mentioned-after-death" ? list.find((entry) => entry.alert.kind === alert.kind) : undefined;
    if (same) {
      same.keys.push(wbAlertKey(alert));
      same.chapters.push(alert.at);
      continue;
    }
    const inText = alert.kind === "mentioned-after-death" || alert.kind === "after-death" || alert.kind === "two-places";
    list.push({ alert, keys: [wbAlertKey(alert)], chapters: inText ? [alert.at] : [] });
  }
  return byItem;
}

export function WbAlerts({ controller }: { controller: EditorController }): React.ReactElement | null {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const data = controller.data();
  const store = data as typeof data & { wbIgnoredAlerts?: string[] };
  const world = data.world;
  const screenplay = data.screenplay;
  const isScreenplay = controller.isScreenplayProject();
  const points = isScreenplay && screenplay
    ? screenplay.scenes.map((scene, index) => ({ id: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters).map((chapter) => ({ id: chapter, label: chapter }));
  const mentions = (itemId: string): string[] =>
    isScreenplay ? controller.scenesContaining(itemId).map((scene) => scene.id) : controller.chaptersContaining(itemId);
  const all = wbAlerts(world, points.map((point) => point.id), mentions, data.wbTimeline ?? []);
  if (all.length === 0) return null;

  const ignored = store.wbIgnoredAlerts ?? [];
  const active = toProblems(all.filter((alert) => !ignored.includes(wbAlertKey(alert))));
  const hidden = toProblems(all.filter((alert) => ignored.includes(wbAlertKey(alert))));
  const countOf = (groups: Map<string, Problem[]>): number => Array.from(groups.values()).reduce((sum, list) => sum + list.length, 0);

  const save = (keys: string[]): void => {
    if (keys.length > 0) store.wbIgnoredAlerts = keys;
    else delete store.wbIgnoredAlerts;
    controller.touchProject();
  };
  const label = (id: string | undefined): string => points.find((point) => point.id === id)?.label ?? "?";
  const openPoint = (id: string, itemId: string): void => {
    if (isScreenplay) controller.openItem(id, "scene");
    else goToMention(controller, id, itemId);
    closeWbWorkspace();
  };

  const journey = (places: string[]): string => {
    const maps = [
      { pins: data.wbMapPins, scale: data.wbMapDrawings?.["main"]?.style === "space" ? undefined : data.wbMapScales?.["main"] },
      ...(data.wbMaps ?? []).map((map) => ({ pins: map.pins, scale: data.wbMapDrawings?.[map.id]?.style === "space" ? undefined : data.wbMapScales?.[map.id] }))
    ];
    const used = maps.find((map) => wbPlacesDistance(places, [map]) !== null);
    const km = used ? wbPlacesDistance(places, [used]) : null;
    if (km === null) return "";
    const times = wbTransportsOf(used?.scale).slice(0, 3).map((transport) => say(transport.fr, transport.en).toLowerCase() + " " + wbFormatTime(km, transport, lang));
    return " Distance : " + wbFormatKm(km, lang) + " (" + times.join(", ") + ").";
  };

  // Le nom de la fiche est deja au-dessus, les chapitres sont des boutons.
  const text = (alert: WbAlert): string => {
    const value = String(alert.value);
    const ref = String(alert.ref);
    switch (alert.kind) {
      case "after-death":
 return say("Mort ou d\u00e9truit (" + label(alert.since) + "), mais change encore dans :", "Dead or destroyed (" + label(alert.since) + "), but changes again in:");
      case "mentioned-after-death":
 return say("Mort ou d\u00e9truit (" + label(alert.since) + "), mais encore cit\u00e9 (un souvenir ?) dans :", "Dead or destroyed (" + label(alert.since) + "), but still mentioned (a memory?) in:");
      case "death-before-birth":
 return say("D\u00e9c\u00e8s (" + value + ") dat\u00e9 avant la naissance (" + ref + ").", "Death (" + value + ") dated before birth (" + ref + ").");
      case "age-too-high":
        return say("\u00c2ge indiqu\u00e9 " + value + " ans, mais " + ref + " ans au plus entre la naissance et le d\u00e9c\u00e8s.", "Age " + value + ", but at most " + ref + " years between birth and death.");
      case "event-before-birth":
 return say("Li\u00e9 \u00e0 \u00ab " + alert.title + " \u00bb (" + value + "), avant sa naissance (" + ref + ").", "Linked to \"" + alert.title + "\" (" + value + "), before birth (" + ref + ").");
      case "event-after-death":
 return say("Li\u00e9 \u00e0 \u00ab " + alert.title + " \u00bb (" + value + "), apr\u00e8s son d\u00e9c\u00e8s (" + ref + ").", "Linked to \"" + alert.title + "\" (" + value + "), after death (" + ref + ").");
      default: {
        const places = (alert.places ?? []).map((id) => world[id]?.name ?? "?").join(", ");
        return say("Plusieurs lieux (" + places + "). Un voyage ?", "Several places (" + places + "). A journey?") + journey(alert.places ?? []);
      }
    }
  };

  const openProblem = (alert: WbAlert): void => {
    if (alert.kind === "event-before-birth" || alert.kind === "event-after-death") openWbTimelineFor(alert.itemId);
    else openWbPanel(alert.itemId);
  };

  const problemRow = ({ alert, keys, chapters }: Problem, isHidden: boolean): React.ReactElement => (
    <div key={keys[0]} className="wb-alerts-problem">
      <span className="wb-alerts-line">
 <button type="button" className="wb-alerts-text" onClick={() => openProblem(alert)}>{text(alert)}</button>
        {chapters.map((id) => (
   <button key={id} type="button" className="wb-alerts-chapter" title={say("Ouvrir ce passage", "Open this passage")} onClick={() => openPoint(id, alert.itemId)}>{label(id)}</button>
 ))}
      </span>
      {isHidden ? (
        <button type="button" className="wb-alerts-restore" onClick={() => save(ignored.filter((key) => !keys.includes(key)))}>{say("R\u00e9tablir", "Restore")}</button>
      ) : (
 <button type="button" className="wb-alerts-ignore" title={say("C\u2019est voulu : ne plus signaler", "Intended: stop reporting")} onClick={() => save(ignored.concat(keys))}>{say("Ignorer", "Ignore")}</button>
      )}
    </div>
  );

  const rows = (groups: Map<string, Problem[]>, isHidden: boolean): React.ReactElement[] =>
    Array.from(groups, ([itemId, problems]) => (
      <li key={itemId}>
        <button type="button" className="wb-alerts-name" onClick={() => openWbPanel(itemId)}>{world[itemId]?.name ?? "?"}</button>
 {problems.map((problem) => problemRow(problem, isHidden))}
      </li>
    ));

  const activeCount = countOf(active);
  const hiddenCount = countOf(hidden);
  const title = activeCount > 0
    ? say("Coh\u00e9rence : ", "Consistency: ") + String(activeCount) + say(" \u00e0 v\u00e9rifier", " to check")
    : say("Coh\u00e9rence : rien \u00e0 v\u00e9rifier", "Consistency: nothing to check");
  const count = hiddenCount > 0 ? " (" + String(hiddenCount) + say(" ignor\u00e9e", " ignored") + (hiddenCount > 1 && lang !== "en" ? "s" : "") + ")" : "";

  return (
    <details className="wb-alerts">
      <summary>{title + count}</summary>
      <ul>{rows(active, false)}</ul>
      {hiddenCount > 0 && (
 <>
   <div className="wb-alerts-heading">{say("Ignor\u00e9es", "Ignored")}</div>
          <ul>{rows(hidden, true)}</ul>
 </>
      )}
    </details>
  );
}
