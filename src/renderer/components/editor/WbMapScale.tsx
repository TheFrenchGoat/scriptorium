// Echelle de la carte, distance entre deux lieux, trajet affiche, trace choisi et vitesses.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { wbDistanceKm, wbFormatKm, wbFormatTime, wbParseKm, wbTransportsOf, type WbMapScale } from "../../../shared/wb-travel";
import type { WbPoint } from "../../../shared/wb-map";
import { SearchSelect } from "../common/SearchSelect";
import type { EditorController } from "./useEditorController";
import { WbMapSection } from "./WbMapPanels";

export function WbMapScalePanel({ controller, mapId, ratio, pins, stops, line }: {
  controller: EditorController;
  mapId: string;
  ratio: number;
  pins: Record<string, WbPoint>;
  stops: (WbPoint | undefined)[];
  // Route, riviere ou ligne choisie sur la carte.
  line: WbPoint[] | null;
}): React.ReactElement {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [speeds, setSpeeds] = useState(false);
  const data = controller.data();
  const space = data.wbMapDrawings?.[mapId]?.style === "space";
  const stored = data.wbMapScales?.[mapId];
  const km = stored?.km;
  const scale = stored ? { ...stored, ratio } : null;
  const write = (next: WbMapScale | null): void => {
    const all = { ...(controller.data().wbMapScales ?? {}) };
    if (next === null) delete all[mapId];
    else all[mapId] = next;
    if (Object.keys(all).length > 0) controller.data().wbMapScales = all;
    else delete controller.data().wbMapScales;
    // Enregistrement du projet.
    controller.touchProject();
  };
  const save = (text: string): void => {
    const next = wbParseKm(text);
    if (next === null && text.trim() !== "") return;
    if ((next ?? undefined) === km) return;
    write(next === null ? null : { ...stored, km: next, ratio });
  };
  const saveSpeed = (id: string, text: string): void => {
    if (!stored) return;
    const next = wbParseKm(text.replace(/\/h$/i, ""));
    if (next === null && text.trim() !== "") return;
    const all = { ...(stored.speeds ?? {}) };
    // Champ vide : retour a la vitesse d origine.
    if (next === null) delete all[id];
    else all[id] = next;
    const rest = { ...stored };
    delete rest.speeds;
    write(Object.keys(all).length > 0 ? { ...rest, speeds: all } : rest);
  };
  const placed = Object.keys(pins).filter((id) => data.world[id]);
  const start = pins[from];
  const end = pins[to];
  const route = stops.filter((point): point is WbPoint => Boolean(point));
  const transports = wbTransportsOf(stored).filter((transport) => (transport.id === "ship") === space);
  const times = (distance: number): React.ReactElement => (
    <ul className="wb-map-route">
      {transports.map((transport) => (
        <li key={transport.id} data-travel={transport.id}>{say(transport.fr + " : ", transport.en + ": ") + wbFormatTime(distance, transport, lang)}</li>
      ))}
    </ul>
  );
  const choice = (value: string, change: (id: string) => void, label: string): React.ReactElement => (
    <SearchSelect
      ariaLabel={label}
      placeholder={label}
      value={pins[value] ? value : ""}
      options={placed.map((id) => ({ value: id, label: data.world[id].name, icon: controller.registry.iconFor(data.world[id]), image: data.world[id].iconImage }))}
      onChange={change}
    />
  );
  return (
    <div data-scale>
      <WbMapSection id="scale" title={say("\u00c9chelle et voyages", "Scale and travel")}>
 <span>{say("Largeur r\u00e9elle de la carte (km)", "Real width of the map (km)")}</span>
        <input key={mapId + String(km ?? "")} type="text" inputMode="decimal" className="wb-map-name-input" data-scale-km defaultValue={km ?? ""} placeholder="800"
   aria-label={say("Largeur r\u00e9elle de la carte (km)", "Real width of the map (km)")}
   onBlur={(event) => save(event.target.value)}
   onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
        {scale && line && line.length > 1 && (
   <div data-line-length>
     <strong>{say("Trac\u00e9 choisi : ", "Selected line: ") + wbFormatKm(wbDistanceKm(line, scale), lang)}</strong>
     {times(wbDistanceKm(line, scale))}
   </div>
        )}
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
        {scale && (
          <div className="wb-map-row"><button type="button" className="wb-map-btn" data-speeds aria-expanded={speeds} onClick={() => setSpeeds(!speeds)}>{speeds ? say("Fermer les vitesses", "Close speeds") : say("R\u00e9gler les vitesses", "Set the speeds")}</button></div>
        )}
        {scale && speeds && (
   <div className="wb-map-speeds">
     {transports.map((transport) => (
       <label key={transport.id}>
  <span>{say(transport.fr, transport.en)}</span>
  <input key={String(transport.speed)} type="text" inputMode="decimal" className="wb-map-name-input" data-speed={transport.id} defaultValue={transport.speed} onBlur={(event) => saveSpeed(transport.id, event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
         <span>km/h</span>
       </label>
     ))}
   </div>
        )}
      </WbMapSection>
    </div>
  );
}
