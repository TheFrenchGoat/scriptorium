// Outils de dessin des cartes : terrains, tampons et gomme.
import React, { useRef, useState } from "react";
import { WB_STAMPS, WB_TERRAINS, eraseWbAt, type WbDrawing, type WbStampKind, type WbStroke, type WbTerrain } from "../../../shared/wb-draw";
import type { WbPoint } from "../../../shared/wb-map";

type Tool = WbTerrain | WbStampKind | "eraser" | null;

const COLORS: Record<WbTerrain, string> = { sea: "#5b8fc9", grass: "#8fbf5f", forest: "#3f7d3a", sand: "#e3cc8a", snow: "#f4f6f8" };
const NAMES: Record<WbTerrain | WbStampKind, [string, string]> = {
  sea: ["Mer", "Sea"], grass: ["Herbe", "Grass"], forest: ["For\u00eat", "Forest"], sand: ["Sable", "Sand"], snow: ["Neige", "Snow"],
  mountain: ["Montagne", "Mountain"], tree: ["Arbre", "Tree"], house: ["Maison", "House"], castle: ["Ch\u00e2teau", "Castle"]
};
const BRUSH = [0.02, 0.05, 0.1];
const STAMP = [0.03, 0.05, 0.08];

const isTerrain = (tool: Tool): tool is WbTerrain => (WB_TERRAINS as readonly string[]).includes(tool ?? "");
const round = (value: number): number => Math.round(value * 10000) / 10000;

function shape(kind: WbStampKind): React.ReactElement {
  if (kind === "mountain") return (<><path d="M-50 35 L-12 -35 L5 -5 L18 -22 L50 35 Z" fill="#8b7a6a" stroke="#4a3f35" strokeWidth="3" /><path d="M-23 -15 L-12 -35 L-2 -17 L-12 -23 Z" fill="#ffffff" /></>);
  if (kind === "tree") return (<><rect x="-6" y="10" width="12" height="30" fill="#6b4a2f" /><circle cx="0" cy="-8" r="30" fill="#2f6b32" stroke="#1d4420" strokeWidth="3" /></>);
  if (kind === "house") return (<><path d="M-30 40 V0 H30 V40 Z" fill="#d9b48a" stroke="#5a3d25" strokeWidth="3" /><path d="M-40 3 L0 -35 L40 3 Z" fill="#a4442f" stroke="#5a2014" strokeWidth="3" /></>);
  return <path d="M-40 40 V-30 H-28 V-18 H-16 V-30 H-4 V-5 H4 V-30 H16 V-18 H28 V-30 H40 V40 H10 V18 H-10 V40 Z" fill="#b9b9c2" stroke="#44444e" strokeWidth="3" />;
}

interface Options {
  drawing: WbDrawing | undefined;
  ratio: number;
  blocked: boolean;
  locate: (clientX: number, clientY: number) => WbPoint | null;
  save: (next: WbDrawing) => void;
  say: (fr: string, en: string) => string;
}

export function useWbDrawing({ drawing, ratio, blocked, locate, save, say }: Options) {
  const [tool, setTool] = useState<Tool>(null);
  const [size, setSize] = useState(1);
  const [live, setLive] = useState<WbStroke | null>(null);
  const liveRef = useRef<WbStroke | null>(null);
  const current: WbDrawing = drawing ?? { strokes: [], stamps: [] };
  const active = tool !== null && !blocked;

  const finish = (): void => {
    const stroke = liveRef.current;
    liveRef.current = null;
    setLive(null);
    if (stroke && current.strokes.length < 2000) save({ strokes: current.strokes.concat(stroke), stamps: current.stamps });
  };

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>): void => {
      if (!active || tool === null || event.button !== 0 || (event.target as Element).closest(".wb-map-pin")) return;
      const point = locate(event.clientX, event.clientY);
      if (!point) return;
      const x = round(point.x);
      const y = round(point.y);
      if (tool === "eraser") {
        const next = eraseWbAt(current, x, y, ratio);
        if (next) save(next);
      } else if (isTerrain(tool)) {
        event.currentTarget.setPointerCapture(event.pointerId);
        liveRef.current = { t: tool, w: BRUSH[size] ?? 0.05, p: [x, y] };
        setLive(liveRef.current);
      } else if (current.stamps.length < 3000) {
        save({ strokes: current.strokes, stamps: current.stamps.concat({ k: tool, x, y, w: STAMP[size] ?? 0.05 }) });
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>): void => {
      const stroke = liveRef.current;
      const point = stroke ? locate(event.clientX, event.clientY) : null;
      if (!stroke || !point || stroke.p.length >= 4000) return;
      const n = stroke.p.length;
      if (Math.hypot(point.x - (stroke.p[n - 2] ?? 0), point.y - (stroke.p[n - 1] ?? 0)) < 0.004) return;
      liveRef.current = { ...stroke, p: stroke.p.concat(round(point.x), round(point.y)) };
      setLive(liveRef.current);
    },
    onPointerUp: finish,
    onPointerCancel: finish
  };

  const button = (value: Exclude<Tool, null>, label: string, color?: string): React.ReactElement => (
    <button key={value} type="button" data-tool={value} aria-pressed={tool === value} className={"wb-map-btn" + (tool === value ? " is-active" : "")} onClick={() => setTool(tool === value ? null : value)}>
      {color && <span className="wb-draw-swatch" style={{ background: color }} />}
      {label}
    </button>
  );

  const toolbar = (
    <div className="wb-map-bar">
      <span className="wb-map-label">{say("Dessiner :", "Draw:")}</span>
      {WB_TERRAINS.map((name) => button(name, say(...NAMES[name]), COLORS[name]))}
      <span className="wb-map-label">{say("Tampons :", "Stamps:")}</span>
      {WB_STAMPS.map((name) => button(name, say(...NAMES[name])))}
      {button("eraser", say("Gomme", "Eraser"))}
      {tool && (
        <>
          <span className="wb-map-label">{say("Taille :", "Size:")}</span>
          {[say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((label, index) => (
            <button key={label} type="button" data-size={index} className={"wb-map-btn" + (size === index ? " is-active" : "")} onClick={() => setSize(index)}>{label}</button>
          ))}
          <span>{tool === "eraser" ? say("Cliquez sur un tampon ou un trait pour le retirer.", "Click a stamp or a stroke to remove it.") : say("Ctrl+Z pour annuler. Recliquez sur l\u2019outil pour le ranger.", "Ctrl+Z to undo. Click the tool again to put it away.")}</span>
        </>
      )}
    </div>
  );

  const height = 1000 / ratio;
  const strokes = live ? current.strokes.concat(live) : current.strokes;
  const layer = (
    <svg className="wb-draw-layer" viewBox={"0 0 1000 " + String(height)} preserveAspectRatio="none" aria-hidden="true">
      {strokes.map((stroke, index) => {
        const points: string[] = [];
        for (let n = 0; n < stroke.p.length; n += 2) points.push(String((stroke.p[n] ?? 0) * 1000) + "," + String((stroke.p[n + 1] ?? 0) * height));
        if (points.length === 1) points.push(String((stroke.p[0] ?? 0) * 1000 + 0.1) + "," + String((stroke.p[1] ?? 0) * height));
        return <polyline key={index} className="wb-draw-stroke" points={points.join(" ")} fill="none" stroke={COLORS[stroke.t]} strokeWidth={stroke.w * 1000} strokeLinecap="round" strokeLinejoin="round" />;
      })}
      {current.stamps.map((stamp, index) => (
        <g key={index} className="wb-draw-stamp" transform={"translate(" + String(stamp.x * 1000) + " " + String(stamp.y * height) + ") scale(" + String(stamp.w * 10) + ")"}>{shape(stamp.k)}</g>
      ))}
    </svg>
  );

  return { active, handlers, toolbar, layer };
}
