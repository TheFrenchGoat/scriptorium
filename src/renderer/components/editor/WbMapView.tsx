// Onglet Carte de l atelier (1.8) : image importee, lieux et trajets.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { wbRoute, type WbPoint } from "../../../shared/wb-map";
import { fileToMapImage } from "../../lib/wb-map-image";
import { useWbHistoryVersion } from "../../lib/wb-history";
import { openWbPanel } from "./WbSidePanel";
import type { EditorController } from "./useEditorController";
import "./wb-map.css";

const E = String.fromCharCode(233);

interface Drag extends WbPoint {
  id: string;
  startX: number;
  startY: number;
  moved: boolean;
}

export function WbMapView({ controller }: { controller: EditorController }): React.ReactElement {
  const { lang } = useI18n();
  const en = lang === "en";
  useWbHistoryVersion();
  const [placing, setPlacing] = useState<string | null>(null);
  const [traveler, setTraveler] = useState<string | null>(null);
  const [limited, setLimited] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState("");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const data = controller.data();
  const world = data.world;
  const image = data.wbMapImage;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(1.5);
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
  }, [image]);
  const pins = data.wbMapPins ?? {};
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
    return index < 0 ? at : (en ? "Scene " : "Sc" + String.fromCharCode(232) + "ne ") + String(index + 1);
  };

  const locate = (clientX: number, clientY: number): WbPoint | null => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return null;
    return {
      x: Math.min(1, Math.max(0, (clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (clientY - box.top) / box.height))
    };
  };

  const importImage = (file: File | undefined): void => {
    if (!file) return;
    setError("");
    void fileToMapImage(file)
      .then((next) => controller.setWbMapImage(next))
      .catch((problem: unknown) => {
        console.error("[carte]", problem);
        setError(en ? "This image cannot be used." : "Cette image ne peut pas " + String.fromCharCode(234) + "tre utilis" + E + "e.");
      });
  };

  return (
    <div className="wb-map">
      <div className="wb-map-bar">
        <input ref={inputRef} type="file" className="wb-map-input" accept="image/png,image/jpeg,image/webp,image/gif" style={{ display: "none" }} onChange={(event) => { importImage(event.target.files?.[0]); event.target.value = ""; }} />
        <button type="button" className="wb-map-btn" onClick={() => inputRef.current?.click()}>
          {image ? (en ? "Change the image" : "Changer d image") : (en ? "Import a map image" : "Importer une image de carte")}
        </button>
        {image && (
          <>
            <button type="button" className="wb-map-btn" onClick={() => { if (confirmRemove) { controller.setWbMapImage(undefined); } setConfirmRemove(!confirmRemove); }}>
              {confirmRemove ? (en ? "Click again to remove" : "Cliquez encore pour retirer") : (en ? "Remove the image" : "Retirer l image")}
            </button>
            <button type="button" className="wb-map-btn" aria-label="Zoom -" onClick={() => setZoom(Math.max(25, zoom - 25))}>-</button>
            <span>{zoom}%</span>
            <button type="button" className="wb-map-btn" aria-label="Zoom +" onClick={() => setZoom(Math.min(300, zoom + 25))}>+</button>
          </>
        )}
      </div>
      {error && <div className="wb-map-note">{error}</div>}
      {image && (
        <div className="wb-map-bar">
          <span className="wb-map-label">{en ? "Places to put:" : "Lieux " + String.fromCharCode(224) + " placer :"}</span>
          {places.length === 0 && <span>{en ? "Create a place sheet first." : "Cr" + E + "ez d abord une fiche de lieu."}</span>}
          {places.length > 0 && unplaced.length === 0 && <span>{en ? "All placed." : "Tous plac" + E + "s."}</span>}
          {unplaced.map(([id, item]) => (
            <button key={id} type="button" data-place={id} className={"wb-map-btn" + (placing === id ? " is-active" : "")} onClick={() => setPlacing(placing === id ? null : id)}>{item.name}</button>
          ))}
          {placing && <span>{en ? "Now click on the map." : "Cliquez maintenant sur la carte."}</span>}
        </div>
      )}
      {image && travelers.length > 0 && (
        <div className="wb-map-bar">
          <span className="wb-map-label">{en ? "Route of:" : "Trajet de :"}</span>
          {travelers.map(([id, item]) => (
            <button key={id} type="button" data-traveler={id} className={"wb-map-btn" + (traveler === id ? " is-active" : "")} onClick={() => setTraveler(traveler === id ? null : id)}>{item.name}</button>
          ))}
          <label className="wb-map-check">
            <input type="checkbox" checked={limited} onChange={(event) => setLimited(event.target.checked)} />
            <span>{en ? "Stop at the open chapter" : "S arr" + String.fromCharCode(234) + "ter au chapitre ouvert"}</span>
          </label>
        </div>
      )}
      {moved && (
        <ol className="wb-map-route">
          {route.map((step) => (
            <li key={step.at + step.place}>
              {(world[step.place]?.name ?? "?") + " (" + pointName(step.at) + ")" + (pins[step.place] ? "" : en ? " - not on the map" : " - pas sur la carte")}
            </li>
          ))}
        </ol>
      )}
      {!image ? (
        <div className="wb-map-empty">{en ? "Import the image of your world, then put your places on it." : "Importez l image de votre monde, puis placez-y vos lieux."}</div>
      ) : (
        <div className="wb-map-scroll" ref={scrollRef}>
          <div
            ref={stageRef}
            className={"wb-map-stage" + (placing ? " is-placing" : "")}
            style={{ width: "calc(min(100cqw, " + String(100 * ratio) + "cqh) * " + String(zoom / 100) + ")" }}
            onClick={(event) => {
              const point = placing ? locate(event.clientX, event.clientY) : null;
              if (placing && point) {
                controller.setWbPin(placing, point);
                setPlacing(null);
              }
            }}
          >
            <img src={image} alt="" draggable={false} onLoad={(event) => { const img = event.currentTarget; if (img.naturalHeight > 0) setRatio(img.naturalWidth / img.naturalHeight); }} />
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
                      if (drag && drag.id === id && drag.moved) controller.setWbPin(id, { x: drag.x, y: drag.y });
                      else openWbPanel(id);
                      setDrag(null);
                    }}
                    onKeyDown={(event) => { if (event.key === "Enter") openWbPanel(id); }}
                  >
                    {steps.join(" ")}
                  </button>
                  <span className="wb-map-name">{item.name}</span>
                  <button type="button" className="wb-map-unpin" title={en ? "Remove from the map" : "Retirer de la carte"} aria-label={en ? "Remove from the map" : "Retirer de la carte"} onClick={() => controller.setWbPin(id, null)}>x</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
