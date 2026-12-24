// Onglet Carte de l atelier : plusieurs cartes, lieux et trajets.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { wbRoute, type WbExtraMap, type WbPoint } from "../../../shared/wb-map";
import { fileToMapImage } from "../../lib/wb-map-image";
import { pushWbHistory, useWbHistoryVersion } from "../../lib/wb-history";
import { openWbPanel } from "./WbSidePanel";
import type { EditorController } from "./useEditorController";
import "./wb-map.css";
import { WbMapScalePanel } from "./WbMapScale";
import { useWbDrawing } from "./WbMapDrawing";
import { writeWbDrawing } from "../../../shared/wb-draw";
import { exportWbMap } from "../../lib/wb-map-export";

const MAIN = "main";
// Derniere carte affichee, gardee quand l atelier est referme.
let lastMap = MAIN;

interface Drag extends WbPoint {
  id: string;
  startX: number;
  startY: number;
  moved: boolean;
}

function blankPage(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1000;
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.fillStyle = "#e8dcc0";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.82);
}

export function WbMapView({ controller }: { controller: EditorController }): React.ReactElement {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  useWbHistoryVersion();
  const [choice, setChoice] = useState(lastMap);
  const [placing, setPlacing] = useState<string | null>(null);
  const [traveler, setTraveler] = useState<string | null>(null);
  const [limited, setLimited] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState("");
  const [exported, setExported] = useState("");
  const [ratio, setRatio] = useState(1.5);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const data = controller.data();
  const world = data.world;
  const maps = data.wbMaps ?? [];
  const extra = maps.find((map) => map.id === choice);
  const mapId = extra ? extra.id : MAIN;
  const image = extra ? extra.image : data.wbMapImage;
  const pins: Record<string, WbPoint> = (extra ? extra.pins : data.wbMapPins) ?? {};
  const mainName = data.wbMapName ?? say("Carte principale", "Main map");
  const mapName = extra ? extra.name : mainName;

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      setZoom((value) => Math.min(300, Math.max(25, value + (event.deltaY < 0 ? 10 : -10))));
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [image, mapId]);

  // Change une valeur du projet, avec enregistrement et annulation.
  const change = <T,>(before: T, after: T, write: (value: T) => void): void => {
    const apply = (value: T): void => {
      write(value);
      // Aucun dossier ne porte l identifiant vide : seul l enregistrement du projet a lieu.
      controller.toggleWbFolder("");
    };
    apply(after);
    pushWbHistory({ tab: "map", labelKey: "wbHistMapImage", undo: () => apply(before), redo: () => apply(after) });
  };

  const locate = (clientX: number, clientY: number): WbPoint | null => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return null;
    return {
      x: Math.min(1, Math.max(0, (clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (clientY - box.top) / box.height))
    };
  };

  const draw = useWbDrawing({
    drawing: data.wbMapDrawings?.[mapId],
    ratio,
    blocked: placing !== null || !image,
    locate,
    visible: () => Boolean(stageRef.current && stageRef.current.offsetParent),
    title: mapName,
    say,
    save: (next) => change(controller.data().wbMapDrawings?.[mapId], next, (value) => writeWbDrawing(controller.data(), mapId, value))
  });

  const select = (id: string): void => {
    lastMap = id;
    setChoice(id);
    setPlacing(null);
    setDrag(null);
    setConfirmRemove(false);
    setError("");
    draw.clearSelection();
    setExported("");
  };
  const setMaps = (next: WbExtraMap[]): void => {
    change(controller.data().wbMaps ?? [], next, (value) => {
      if (value.length > 0) controller.data().wbMaps = value;
      else delete controller.data().wbMaps;
    });
  };
  const updateMap = (id: string, update: (map: WbExtraMap) => WbExtraMap): void => {
    setMaps((controller.data().wbMaps ?? []).map((map) => (map.id === id ? update(map) : map)));
  };
  const setImage = (id: string, next: string): void => {
    if (!next) return;
    if (id === MAIN) controller.setWbMapImage(next);
    else updateMap(id, (map) => ({ ...map, image: next }));
  };
  const setPin = (itemId: string, point: WbPoint | null): void => {
    if (mapId === MAIN) {
      controller.setWbPin(itemId, point);
      return;
    }
    updateMap(mapId, (map) => {
      const next = { ...(map.pins ?? {}) };
      if (point) next[itemId] = point;
      else delete next[itemId];
      return { ...map, pins: next };
    });
  };
  const rename = (value: string): void => {
    const name = value.trim().slice(0, 80);
    if (!name || name === mapName) return;
    if (mapId === MAIN) {
      change(controller.data().wbMapName, name, (next) => {
        if (next) controller.data().wbMapName = next;
        else delete controller.data().wbMapName;
      });
    } else {
      updateMap(mapId, (map) => ({ ...map, name }));
    }
  };
  const addMap = (): void => {
    const list = controller.data().wbMaps ?? [];
    if (list.length >= 30) return;
    const id = "map_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    setMaps(list.concat([{ id, name: say("Carte ", "Map ") + String(list.length + 2) }]));
    select(id);
  };
  const removeCurrent = (): void => {
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    setConfirmRemove(false);
    if (mapId === MAIN) {
      controller.setWbMapImage(undefined);
    } else {
      setMaps((controller.data().wbMaps ?? []).filter((map) => map.id !== mapId));
      select(MAIN);
    }
  };
  const linkPlace = (place: string): void => {
    updateMap(mapId, (map) => {
      const next = { ...map };
      if (place) next.place = place;
      else delete next.place;
      return next;
    });
  };

  const places = Object.entries(world).filter(([, item]) => item.wbType === "place");
  const unplaced = places.filter(([id]) => !pins[id]);
  const travelers = Object.entries(world).filter(([, item]) => (item.states ?? []).some((state) => state.field === "@place"));
  const screenplay = data.screenplay;
  const order = controller.isScreenplayProject() && screenplay ? screenplay.scenes.map((scene) => scene.id) : Object.keys(data.chapters);
  const activeType = controller.activeType();
  const current = activeType === "chapter" || activeType === "scene" ? controller.activeTab() : null;
  const moved = traveler ? world[traveler] : undefined;
  const route = moved ? wbRoute(moved.states ?? [], order, limited ? current : null) : [];
  const points = route.map((step) => pins[step.place]).filter((point): point is WbPoint => Boolean(point));
  const pointName = (at: string): string => {
    const index = screenplay ? screenplay.scenes.findIndex((scene) => scene.id === at) : -1;
    return index < 0 ? at : say("Sc\u00e8ne ", "Scene ") + String(index + 1);
  };

  const exportImage = (): void => {
    const stage = stageRef.current;
    if (!stage) return;
    const marks = Object.entries(pins).flatMap(([id, point]) => {
      const item = world[id];
      return item ? [{ x: point.x, y: point.y, name: item.name, color: controller.registry.colorFor(item) }] : [];
    });
    setError("");
    setExported("");
    void exportWbMap(stage, mapName, marks)
      .then(() => setExported(say("Image export\u00e9e : regardez dans T\u00e9l\u00e9chargements.", "Image exported: look in Downloads.")))
      .catch((problem: unknown) => {
        console.error("[carte]", problem);
        setError(say("L\u2019export a \u00e9chou\u00e9.", "The export failed."));
      });
  };

  const importImage = (file: File | undefined): void => {
    if (!file) return;
    const target = mapId;
    setError("");
    void fileToMapImage(file)
      .then((next) => setImage(target, next))
      .catch((problem: unknown) => {
        console.error("[carte]", problem);
        setError(say("Cette image ne peut pas \u00eatre utilis\u00e9e.", "This image cannot be used."));
      });
  };

  return (
    <div className="wb-map">
      <div className="wb-map-top">
        <div className="wb-map-tabs">
          {[{ id: MAIN, name: mainName }, ...maps].map((map) => (
            <button key={map.id} type="button" data-map={map.id} className={"wb-map-btn" + (mapId === map.id ? " is-active" : "")} onClick={() => select(map.id)}>{map.name}</button>
          ))}
          <button type="button" className="wb-map-btn wb-map-new" onClick={addMap}>{say("+ Nouvelle carte", "+ New map")}</button>
        </div>
        <span className="wb-map-spacer" />
        <input key={mapId + mapName} type="text" className="wb-map-name-input" maxLength={80} aria-label={say("Nom de la carte", "Map name")} title={say("Nom de la carte", "Map name")} defaultValue={mapName}
          onBlur={(event) => rename(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
        <input ref={inputRef} type="file" className="wb-map-input" accept="image/png,image/jpeg,image/webp,image/gif" style={{ display: "none" }} onChange={(event) => { importImage(event.target.files?.[0]); event.target.value = ""; }} />
        <button type="button" className="wb-map-btn" onClick={() => inputRef.current?.click()}>
          {image ? say("Changer d\u2019image", "Change the image") : say("Importer une image", "Import an image")}
        </button>
        {(image || mapId !== MAIN) && (
          <button type="button" className="wb-map-btn wb-map-remove" onClick={removeCurrent}>
            {confirmRemove ? say("Cliquez encore pour confirmer", "Click again to confirm") : mapId === MAIN ? say("Retirer l\u2019image", "Remove the image") : say("Supprimer la carte", "Delete the map")}
          </button>
        )}
        {image && (
          <>
            <button type="button" className="wb-map-btn" aria-label="Zoom -" onClick={() => setZoom(Math.max(25, zoom - 25))}>-</button>
            <span>{zoom}%</span>
            <button type="button" className="wb-map-btn" aria-label="Zoom +" onClick={() => setZoom(Math.min(300, zoom + 25))}>+</button>
            <button type="button" className="wb-map-btn wb-map-export" onClick={exportImage}>{say("Exporter en image", "Export as image")}</button>
          </>
        )}
      </div>
      {error && <div className="wb-map-note">{error}</div>}
      {exported && <div className="wb-map-note" role="status">{exported}</div>}
      {!image ? (
        <div className="wb-map-empty">
          <p>{say("Importez une image ou partez d\u2019une page vierge.", "Import an image or start from a blank page.")}</p>
          <button type="button" className="wb-map-btn wb-map-blank" onClick={() => setImage(mapId, blankPage())}>{say("Page vierge", "Blank page")}</button>
        </div>
      ) : (
        <div className="wb-map-body">
          <aside className="wb-map-side">
            {draw.tools}
            <WbMapScalePanel controller={controller} mapId={mapId} ratio={ratio} pins={pins} stops={route.map((step) => pins[step.place])} />
            <div className="wb-map-section">
              <span className="wb-map-label">{say("Lieux \u00e0 placer", "Places to put")}</span>
              {places.length === 0 && <span>{say("Cr\u00e9ez d\u2019abord une fiche de lieu.", "Create a place sheet first.")}</span>}
              {places.length > 0 && unplaced.length === 0 && <span>{say("Tous plac\u00e9s.", "All placed.")}</span>}
              <div className="wb-map-grid">
                {unplaced.map(([id, item]) => (
                  <button key={id} type="button" data-place={id} className={"wb-map-btn" + (placing === id ? " is-active" : "")} onClick={() => setPlacing(placing === id ? null : id)}>{item.name}</button>
                ))}
              </div>
            </div>
            {travelers.length > 0 && (
              <div className="wb-map-section">
                <span className="wb-map-label">{say("Trajet", "Route")}</span>
                <div className="wb-map-grid">
                  {travelers.map(([id, item]) => (
                    <button key={id} type="button" data-traveler={id} className={"wb-map-btn" + (traveler === id ? " is-active" : "")} onClick={() => setTraveler(traveler === id ? null : id)}>{item.name}</button>
                  ))}
                </div>
                <label className="wb-map-check">
                  <input type="checkbox" checked={limited} onChange={(event) => setLimited(event.target.checked)} />
                  <span>{say("S\u2019arr\u00eater au chapitre ouvert", "Stop at the open chapter")}</span>
                </label>
                {moved && (
                  <ol className="wb-map-route">
                    {route.map((step) => (
                      <li key={step.at + step.place}>
                        {(world[step.place]?.name ?? "?") + " (" + pointName(step.at) + ")" + (pins[step.place] ? "" : say(" - pas sur cette carte", " - not on this map"))}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
            {mapId !== MAIN && (
              <div className="wb-map-section">
                <span className="wb-map-label">{say("Int\u00e9rieur du lieu", "Inside of the place")}</span>
                <select className="wb-map-name-input" data-place-link value={extra?.place ?? ""} onChange={(event) => linkPlace(event.target.value)}>
                  <option value="">{say("Aucun", "None")}</option>
                  {places.map(([id, item]) => (<option key={id} value={id}>{item.name}</option>))}
                </select>
              </div>
            )}
          </aside>
          <div className="wb-map-main">
            <div className="wb-map-scroll" ref={scrollRef}>
              <div
                ref={stageRef}
                className={"wb-map-stage" + (placing ? " is-placing" : "") + (draw.active ? (draw.tool === "select" ? " is-drawing is-selecting" : " is-drawing") : "")} {...draw.handlers}
                style={{ width: "calc(min(100cqw, " + String(100 * ratio) + "cqh) * " + String(zoom / 100) + ")" }}
                onClick={(event) => {
                  const point = placing ? locate(event.clientX, event.clientY) : null;
                  if (placing && point) {
                    setPin(placing, point);
                    setPlacing(null);
                  }
                }}
              >
                <img key={mapId} src={image} alt="" draggable={false} onLoad={(event) => { const img = event.currentTarget; if (img.naturalHeight > 0) setRatio(img.naturalWidth / img.naturalHeight); }} />
                {draw.floorLayer}
                {draw.layer}
                {draw.itemLayer}
                {draw.overlay}
                {points.length > 1 && (
                  <svg className="wb-map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <polyline points={points.map((point) => String(point.x * 100) + "," + String(point.y * 100)).join(" ")} />
                  </svg>
                )}
                {Object.entries(pins).map(([id, stored]) => {
                  const item = world[id];
                  if (!item) return null;
                  const point = drag && drag.id === id ? drag : stored;
                  const steps = route.map((step, index) => (step.place === id ? index + 1 : 0)).filter((value) => value > 0);
                  const inner = maps.find((map) => map.place === id && map.id !== mapId);
                  return (
                    <div key={id} className="wb-map-pin" data-pin={id} style={{ left: String(point.x * 100) + "%", top: String(point.y * 100) + "%" }} onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        className="wb-map-dot"
                        title={item.name}
                        aria-label={item.name}
                        style={{ background: controller.registry.colorFor(item) }}
                        onPointerDown={(event) => {
                          event.currentTarget.setPointerCapture(event.pointerId);
                          setDrag({ id, x: stored.x, y: stored.y, startX: event.clientX, startY: event.clientY, moved: false });
                        }}
                        onPointerMove={(event) => {
                          if (!drag || drag.id !== id) return;
                          const next = locate(event.clientX, event.clientY);
                          const far = drag.moved || Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4;
                          if (next && far) setDrag({ ...drag, ...next, moved: true });
                        }}
                        onPointerUp={() => {
                          if (drag && drag.id === id && drag.moved) setPin(id, { x: drag.x, y: drag.y });
                          else openWbPanel(id);
                          setDrag(null);
                        }}
                        onKeyDown={(event) => { if (event.key === "Enter") openWbPanel(id); }}
                      >
                        {steps.join(" ")}
                      </button>
                      <span className="wb-map-name">{item.name}</span>
                      {inner && (
                        <button type="button" className="wb-map-enter" title={say("Voir l\u2019int\u00e9rieur", "Show the inside")} aria-label={say("Voir l\u2019int\u00e9rieur", "Show the inside")} onClick={() => { select(inner.id); draw.setInside(true); }}>{"\u2302"}</button>
                      )}
                      <button type="button" className="wb-map-unpin" title={say("Retirer de la carte", "Remove from the map")} aria-label={say("Retirer de la carte", "Remove from the map")} onClick={() => setPin(id, null)}>x</button>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="wb-map-hint">{placing ? say("Cliquez maintenant sur la carte pour placer le lieu.", "Now click on the map to put the place.") : draw.hint}</div>
          </div>
        </div>
      )}
    </div>
  );
}
