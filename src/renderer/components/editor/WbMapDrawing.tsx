// Outils de dessin des cartes : terrains, tampons, murs, textes et gomme.
import React, { useRef, useState } from "react";
import { WB_STAMPS, WB_TERRAINS, eraseWbAt, type WbDrawing, type WbStampKind, type WbStroke, type WbTerrain, type WbWall } from "../../../shared/wb-draw";
import type { WbPoint } from "../../../shared/wb-map";

type Tool = WbTerrain | WbStampKind | "eraser" | "wall" | "text" | null;

const COLORS: Record<WbTerrain, string> = { sea: "#5b8fc9", grass: "#8fbf5f", forest: "#3f7d3a", sand: "#e3cc8a", snow: "#f4f6f8" };
const NAMES: Record<WbTerrain | WbStampKind, [string, string]> = {
  sea: ["Mer", "Sea"], grass: ["Herbe", "Grass"], forest: ["For\u00eat", "Forest"], sand: ["Sable", "Sand"], snow: ["Neige", "Snow"],
  mountain: ["Montagne", "Mountain"], tree: ["Arbre", "Tree"], house: ["Maison", "House"], castle: ["Ch\u00e2teau", "Castle"]
};
const BRUSH = [0.02, 0.05, 0.1];
const STAMP = [0.03, 0.05, 0.08];
const WALL = [0.004, 0.008, 0.016];
const TEXT = [0.022, 0.034, 0.055];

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
  const [liveWall, setLiveWall] = useState<WbWall | null>(null);
  const wallRef = useRef<WbWall | null>(null);
  const [label, setLabel] = useState("");
  const current: WbDrawing = drawing ?? { strokes: [], stamps: [] };
  const active = tool !== null && !blocked;

  // Accroche un point au bout d un mur tout proche, pour fermer les pieces.
  const snap = (point: WbPoint): WbPoint => {
    for (const wall of current.walls ?? []) {
      for (const end of [{ x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 }]) {
        if (Math.hypot(end.x - point.x, (end.y - point.y) / ratio) < 0.015) return end;
      }
    }
    return point;
  };

  const finish = (): void => {
    const wall = wallRef.current;
    wallRef.current = null;
    setLiveWall(null);
    const walls = current.walls ?? [];
    if (wall && walls.length < 3000 && Math.hypot(wall.x2 - wall.x1, (wall.y2 - wall.y1) / ratio) >= 0.01) save({ ...current, walls: walls.concat(wall) });
    const stroke = liveRef.current;
    liveRef.current = null;
    setLive(null);
    if (stroke && current.strokes.length < 2000) save({ ...current, strokes: current.strokes.concat(stroke) });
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
      } else if (tool === "wall") {
        event.currentTarget.setPointerCapture(event.pointerId);
        const start = snap({ x, y });
        wallRef.current = { x1: start.x, y1: start.y, x2: start.x, y2: start.y, w: WALL[size] ?? 0.008 };
        setLiveWall(wallRef.current);
      } else if (tool === "text") {
        const texts = current.texts ?? [];
        const s = label.trim().slice(0, 80);
        if (s && texts.length < 1000) save({ ...current, texts: texts.concat({ x, y, w: TEXT[size] ?? 0.034, s }) });
      } else if (isTerrain(tool)) {
        event.currentTarget.setPointerCapture(event.pointerId);
        liveRef.current = { t: tool, w: BRUSH[size] ?? 0.05, p: [x, y] };
        setLive(liveRef.current);
      } else if (current.stamps.length < 3000) {
        save({ ...current, stamps: current.stamps.concat({ k: tool, x, y, w: STAMP[size] ?? 0.05 }) });
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>): void => {
      const wall = wallRef.current;
      if (wall) {
        const target = locate(event.clientX, event.clientY);
        if (!target) return;
        let { x, y } = target;
        const dx = Math.abs(x - wall.x1);
        const dy = Math.abs(y - wall.y1) / ratio;
        // Presque horizontal ou vertical : le mur est redresse.
        if (dy < dx * 0.08) y = wall.y1;
        else if (dx < dy * 0.08) x = wall.x1;
        const end = snap({ x, y });
        wallRef.current = { ...wall, x2: round(end.x), y2: round(end.y) };
        setLiveWall(wallRef.current);
        return;
      }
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
      <span className="wb-map-label">{say("Plans :", "Plans:")}</span>
      {button("wall", say("Mur", "Wall"))}
      {button("text", say("Texte", "Text"))}
      {button("eraser", say("Gomme", "Eraser"))}
      {tool === "text" && (<input type="text" className="wb-map-name-input" data-text-input maxLength={80} aria-label={say("Texte a poser", "Text to place")} placeholder={say("Tapez le texte, puis cliquez sur la carte", "Type the text, then click the map")} value={label} onChange={(event) => setLabel(event.target.value)} />)}
      {tool && (
        <>
          <span className="wb-map-label">{say("Taille :", "Size:")}</span>
          {[say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((label, index) => (
            <button key={label} type="button" data-size={index} className={"wb-map-btn" + (size === index ? " is-active" : "")} onClick={() => setSize(index)}>{label}</button>
          ))}
          <span>{tool === "eraser" ? say("Cliquez sur un tampon, un trait, un mur ou un texte pour le retirer.", "Click a stamp, stroke, wall or text to remove it.") : say("Ctrl+Z pour annuler. Recliquez sur l\u2019outil pour le ranger.", "Ctrl+Z to undo. Click the tool again to put it away.")}</span>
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
      {(liveWall ? (current.walls ?? []).concat(liveWall) : current.walls ?? []).map((wall, index) => (
        <line key={index} className="wb-draw-wall" x1={wall.x1 * 1000} y1={wall.y1 * height} x2={wall.x2 * 1000} y2={wall.y2 * height} stroke="#3a2f28" strokeWidth={wall.w * 1000} strokeLinecap="square" />
      ))}
      {current.stamps.map((stamp, index) => (
        <g key={index} className="wb-draw-stamp" transform={"translate(" + String(stamp.x * 1000) + " " + String(stamp.y * height) + ") scale(" + String(stamp.w * 10) + ")"}>{shape(stamp.k)}</g>
      ))}
      {(current.texts ?? []).map((text, index) => (
        <text key={index} className="wb-draw-text" x={text.x * 1000} y={text.y * height} textAnchor="middle" dominantBaseline="middle" fontSize={text.w * 1000} fontWeight="700" fill="#2b2118" stroke="#ffffff" strokeWidth={text.w * 180} paintOrder="stroke">{text.s}</text>
      ))}
    </svg>
  );

  return { active, handlers, toolbar, layer, clear: () => setTool(null) };
}
