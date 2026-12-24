// Liste des incoherences reperees dans les fiches evolutives (1.8).
import React from "react";
import { useI18n } from "../../i18n";
import { wbAlerts, type WbAlert } from "../../../shared/wb-alerts";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import { openWbPanel } from "./WbSidePanel";
import type { EditorController } from "./useEditorController";
import "./wb-alerts.css";

const E = String.fromCharCode(233);
const A = String.fromCharCode(224);

export function WbAlerts({ controller }: { controller: EditorController }): React.ReactElement | null {
  const { lang } = useI18n();
  const en = lang === "en";
  const data = controller.data();
  const world = data.world;
  const screenplay = data.screenplay;
  const points = controller.isScreenplayProject() && screenplay
    ? screenplay.scenes.map((scene, index) => ({ id: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters).map((chapter) => ({ id: chapter, label: chapter }));
  const alerts = wbAlerts(world, points.map((point) => point.id));
  if (alerts.length === 0) return null;
  const label = (id: string | undefined): string => points.find((point) => point.id === id)?.label ?? "?";
  const text = (alert: WbAlert): string => {
    const name = world[alert.itemId]?.name ?? "?";
    if (alert.kind === "after-death") {
      return en
        ? name + ": dead or destroyed (" + label(alert.since) + "), but changes again in " + label(alert.at) + "."
        : name + " : mort ou d" + E + "truit (" + label(alert.since) + "), mais change encore " + A + " " + label(alert.at) + ".";
    }
    const places = (alert.places || []).map((id) => world[id]?.name ?? "?").join(", ");
    return en
      ? name + ": several places in " + label(alert.at) + " (" + places + "). A journey?"
      : name + " : plusieurs lieux " + A + " " + label(alert.at) + " (" + places + "). Un voyage ?";
  };
  return (
    <details className="wb-alerts">
      <summary>{(en ? "To check: " : "A v" + E + "rifier : ") + String(alerts.length)}</summary>
      <ul>
        {alerts.map((alert) => (
          <li key={alert.kind + alert.itemId + alert.at}>
            <button type="button" onClick={() => openWbPanel(alert.itemId)}>{text(alert)}</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
