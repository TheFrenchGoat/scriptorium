// Centre de coherence : incoherences reperees, avec possibilite de les ignorer.
import React from "react";
import { useI18n } from "../../i18n";
import { wbAlerts, wbAlertKey, type WbAlert } from "../../../shared/wb-alerts";
import { WB_TRANSPORTS, wbPlacesDistance, wbFormatKm, wbFormatTime } from "../../../shared/wb-travel";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import { openWbPanel } from "./WbSidePanel";
import type { EditorController } from "./useEditorController";
import "./wb-alerts.css";

export function WbAlerts({ controller }: { controller: EditorController }): React.ReactElement | null {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const data = controller.data();
  const store = data as typeof data & { wbIgnoredAlerts?: string[] };
  const world = data.world;
  const screenplay = data.screenplay;
  const points = controller.isScreenplayProject() && screenplay
    ? screenplay.scenes.map((scene, index) => ({ id: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters).map((chapter) => ({ id: chapter, label: chapter }));
  const mentions = (itemId: string): string[] => controller.isScreenplayProject()
    ? controller.scenesContaining(itemId).map((scene) => scene.id)
    : controller.chaptersContaining(itemId);
  const all = wbAlerts(world, points.map((point) => point.id), mentions, data.wbTimeline ?? []);
  if (all.length === 0) return null;
  const ignored = store.wbIgnoredAlerts ?? [];
  const active = all.filter((alert) => !ignored.includes(wbAlertKey(alert)));
  const hidden = all.filter((alert) => ignored.includes(wbAlertKey(alert)));
  const save = (keys: string[]): void => {
    if (keys.length > 0) store.wbIgnoredAlerts = keys;
    else delete store.wbIgnoredAlerts;
    // Aucun dossier ne porte l identifiant vide : seul l enregistrement du projet a lieu.
    controller.toggleWbFolder("");
  };
  const label = (id: string | undefined): string => points.find((point) => point.id === id)?.label ?? "?";
  const text = (alert: WbAlert): string => {
    const name = world[alert.itemId]?.name ?? "?";
    if (alert.kind === "after-death") {
      return say(
        name + " : mort ou d\u00e9truit (" + label(alert.since) + "), mais change encore \u00e0 " + label(alert.at) + ".",
        name + ": dead or destroyed (" + label(alert.since) + "), but changes again in " + label(alert.at) + "."
      );
    }
    if (alert.kind === "mentioned-after-death") {
      return say(
        name + " : mort ou d\u00e9truit (" + label(alert.since) + "), mais cit\u00e9 \u00e0 " + label(alert.at) + ". \u00c0 v\u00e9rifier (un souvenir ?).",
        name + ": dead or destroyed (" + label(alert.since) + "), but mentioned in " + label(alert.at) + ". To check (a memory?)."
      );
    }
    const value = String(alert.value);
    const ref = String(alert.ref);
    if (alert.kind === "death-before-birth") {
      return say(
        name + " : d\u00e9c\u00e8s (" + value + ") dat\u00e9 avant la naissance (" + ref + ").",
        name + ": death (" + value + ") dated before birth (" + ref + ")."
      );
    }
    if (alert.kind === "age-too-high") {
      return say(
        name + " : \u00e2ge indiqu\u00e9 " + value + " ans, mais " + ref + " ans au plus entre la naissance et le d\u00e9c\u00e8s.",
        name + ": age " + value + ", but at most " + ref + " years between birth and death."
      );
    }
    if (alert.kind === "event-before-birth") {
      return say(
        name + " : li\u00e9 \u00e0 \u00ab " + alert.title + " \u00bb (" + value + "), avant sa naissance (" + ref + "). \u00c0 v\u00e9rifier.",
        name + ": linked to \"" + alert.title + "\" (" + value + "), before birth (" + ref + "). To check."
      );
    }
    if (alert.kind === "event-after-death") {
      return say(
        name + " : li\u00e9 \u00e0 \u00ab " + alert.title + " \u00bb (" + value + "), apr\u00e8s son d\u00e9c\u00e8s (" + ref + "). \u00c0 v\u00e9rifier.",
        name + ": linked to \"" + alert.title + "\" (" + value + "), after death (" + ref + "). To check."
      );
    }
    const places = (alert.places || []).map((id) => world[id]?.name ?? "?").join(", ");
    const km = wbPlacesDistance(alert.places || [], [{ pins: data.wbMapPins, scale: data.wbMapDrawings?.["main"]?.style === "space" ? undefined : data.wbMapScales?.["main"] }, ...(data.wbMaps ?? []).map((map) => ({ pins: map.pins, scale: data.wbMapDrawings?.[map.id]?.style === "space" ? undefined : data.wbMapScales?.[map.id] }))]);
    const far = km === null ? "" : " Distance : " + wbFormatKm(km, lang) + " (" + [0, 1, 2].map((index) => say(WB_TRANSPORTS[index].fr.toLowerCase(), WB_TRANSPORTS[index].en.toLowerCase()) + " " + wbFormatTime(km, WB_TRANSPORTS[index], lang)).join(", ") + ").";
    return say(
      name + " : plusieurs lieux \u00e0 " + label(alert.at) + " (" + places + "). Un voyage ?" + far,
      name + ": several places in " + label(alert.at) + " (" + places + "). A journey?" + far
    );
  };
  const row = (alert: WbAlert, isHidden: boolean): React.ReactElement => {
    const key = wbAlertKey(alert);
    return (
      <li key={key}>
        <button type="button" className="wb-alerts-text" onClick={() => openWbPanel(alert.itemId)}>{text(alert)}</button>
        {isHidden ? (
          <button type="button" className="wb-alerts-restore" onClick={() => save(ignored.filter((other) => other !== key))}>{say("R\u00e9tablir", "Restore")}</button>
        ) : (
          <button type="button" className="wb-alerts-ignore" title={say("C\u0027est voulu : ne plus signaler", "Intended: stop reporting")} onClick={() => save(ignored.concat(key))}>{say("Ignorer", "Ignore")}</button>
        )}
      </li>
    );
  };
  const title = active.length > 0
    ? say("Coh\u00e9rence : ", "Consistency: ") + String(active.length) + say(" \u00e0 v\u00e9rifier", " to check")
    : say("Coh\u00e9rence : rien \u00e0 v\u00e9rifier", "Consistency: nothing to check");
  const count = hidden.length > 0 ? " (" + String(hidden.length) + say(" ignor\u00e9e", " ignored") + (hidden.length > 1 && lang !== "en" ? "s" : "") + ")" : "";
  return (
    <details className="wb-alerts">
      <summary>{title + count}</summary>
      <ul>
        {active.map((alert) => row(alert, false))}
        {hidden.length > 0 && <li className="wb-alerts-heading">{say("Ignor\u00e9es", "Ignored")}</li>}
        {hidden.map((alert) => row(alert, true))}
      </ul>
    </details>
  );
}
