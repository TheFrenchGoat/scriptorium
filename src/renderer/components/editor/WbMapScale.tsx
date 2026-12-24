// Echelle de la carte, distance entre deux lieux et duree du trajet affiche.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { WB_TRANSPORTS, wbDistanceKm, wbFormatKm, wbFormatTime, wbParseKm } from "../../../shared/wb-travel";
import type { WbPoint } from "../../../shared/wb-map";
import type { EditorController } from "./useEditorController";

export function WbMapScalePanel({ controller, mapId, ratio, pins, stops }: {
  controller: EditorController;
  mapId: string;
  ratio: number;
  pins: Record<string, WbPoint>;
  stops: (WbPoint | undefined)[];
}): React.ReactElement {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const data = controller.data();
  const space = data.wbMapDrawings?.[mapId]?.style === "space";
  const km = data.wbMapScales?.[mapId]?.km;
  const scale = km ? { km, ratio } : null;
  const save = (text: string): void => {
    const next = wbParseKm(text);
    if (next === null && text.trim() !== "") return;
    if ((next ?? undefined) === km) return;
    const all = { ...(controller.data().wbMapScales ?? {}) };
    if (next === null) delete all[mapId];
    else all[mapId] = { km: next, ratio };
    if (Object.keys(all).length > 0) controller.data().wbMapScales = all;
    else delete controller.data().wbMapScales;
    // Aucun dossier ne porte l identifiant vide : seul l enregistrement du projet a lieu.
    controller.toggleWbFolder("");
  };
  const placed = Object.keys(pins).filter((id) => data.world[id]);
  const start = pins[from];
  const end = pins[to];
  const route = stops.filter((point): point is WbPoint => Boolean(point));
  const times = (distance: number): React.ReactElement => (
    <ul className="wb-map-route">
      {WB_TRANSPORTS.filter((transport) => (transport.id === "ship") === space).map((transport) => (
        <li key={transport.id}>{say(transport.fr + " : ", transport.en + ": ") + wbFormatTime(distance, transport, lang)}</li>
      ))}
    </ul>
  );
  const choice = (value: string, change: (id: string) => void, label: string): React.ReactElement => (
    <select className="wb-map-name-input" aria-label={label} value={pins[value] ? value : ""} onChange={(event) => change(event.target.value)}>
      <option value="">{label}</option>
      {placed.map((id) => (<option key={id} value={id}>{data.world[id].name}</option>))}
    </select>
  );
  return (
    <div className="wb-map-section" data-scale>
      <span className="wb-map-label">{say("\u00c9chelle et trajets", "Scale and travel")}</span>
      <span>{say("Largeur r\u00e9elle de la carte (km)", "Real width of the map (km)")}</span>
      <input key={mapId + String(km ?? "")} type="text" inputMode="decimal" className="wb-map-name-input" data-scale-km defaultValue={km ?? ""} placeholder="800"
        aria-label={say("Largeur r\u00e9elle de la carte (km)", "Real width of the map (km)")}
        onBlur={(event) => save(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
      {scale && placed.length > 1 && (
        <>
          {choice(from, setFrom, say("De\u2026", "From\u2026"))}
          {choice(to, setTo, say("\u00c0\u2026", "To\u2026"))}
        </>
      )}
      {scale && start && end && from !== to && (
        <>
          <strong>{wbFormatKm(wbDistanceKm([start, end], scale), lang) + say(" en ligne droite", " in a straight line")}</strong>
          {times(wbDistanceKm([start, end], scale))}
        </>
      )}
      {scale && route.length > 1 && (
        <>
          <strong>{say("Trajet affich\u00e9 : ", "Shown route: ") + wbFormatKm(wbDistanceKm(route, scale), lang)}</strong>
          {times(wbDistanceKm(route, scale))}
        </>
      )}
    </div>
  );
}
