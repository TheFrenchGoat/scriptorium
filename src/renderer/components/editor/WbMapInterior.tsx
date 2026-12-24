// Outils d interieur des cartes: sols et mobilier.
import React, { useRef, useState } from "react";
import { WB_FLOORS, WB_FURNITURE, type WbFloor, type WbFloorKind, type WbPieceKind } from "../../../shared/wb-interior";
import type { WbDrawing } from "../../../shared/wb-draw";
import type { WbPoint } from "../../../shared/wb-map";

type Tool = WbFloorKind | WbPieceKind | null;

const COLORS: Record<WbFloorKind, string> = { wood: "#b98a56", stone: "#9b9ba1", tile: "#d9d2c3", rug: "#9c3f45" };
const NAMES: Record<WbFloorKind | WbPieceKind, [string, string]> = {
  wood: ["Parquet", "Wood"], stone: ["Pierre", "Stone"], tile: ["Carrelage", "Tiles"], rug: ["Tapis", "Rug"],
  door: ["Porte", "Door"], bed: ["Lit", "Bed"], table: ["Table", "Table"], chair: ["Chaise", "Chair"], chest: ["Coffre", "Chest"], stairs: ["Escalier", "Stairs"]
};
const SIZES = [0.04, 0.07, 0.11];
const round = (value: number): number => Math.round(value * 10000) / 10000;
const isFloor = (tool: Tool): tool is WbFloorKind => (WB_FLOORS as readonly string[]).includes(tool || "");

function shape(kind: WbPieceKind): React.ReactElement {
  const line = { stroke: "#3a2a1c", strokeWidth: 4 };
  if (kind === "door") return (<><rect x="-45" y="-9" width="90" height="18" fill="#8a5a2b" {...line} /><path d="M-45 9 A90 90 0 0 1 19 72" fill="none" stroke="#3a2a1c" strokeWidth="3" strokeDasharray="7 6" /></>);
  if (kind === "bed") return (<><rect x="-30" y="-48" width="60" height="96" rx="6" fill="#7c93b8" {...line} /><rect x="-22" y="-42" width="44" height="22" rx="6" fill="#f4f1ea" {...line} /></>);
  if (kind === "table") return <rect x="-45" y="-30" width="90" height="60" rx="8" fill="#a9743f" {...line} />;
  if (kind === "chair") return (<><rect x="-22" y="-18" width="44" height="40" rx="6" fill="#c08a52" {...line} /><rect x="-24" y="-30" width="48" height="12" rx="3" fill="#7a4f2a" {...line} /></>);
  if (kind === "chest") return (<><rect x="-35" y="-22" width="70" height="44" rx="6" fill="#8a5a2b" {...line} /><path d="M-35 -4 H35" {...line} /><rect x="-7" y="-10" width="14" height="14" fill="#d9b24a" {...line} /></>);
  return (<><rect x="-30" y="-48" width="60" height="96" fill="#cfc6b8" {...line} /><path d="M-30 -32 H30 M-30 -16 H30 M-30 0 H30 M-30 16 H30 M-30 32 H30" {...line} /></>);
}

interface Options {
  drawing: WbDrawing | undefined;
  ratio: number;
  blocked: boolean;
  locate: (clientX: number, clientY: number) => WbPoint | null;
  save: (next: WbDrawing) => void;
  say: (fr: string, en: string) => string;
}

export function useWbInterior({ drawing, ratio, blocked, locate, save, say }: Options) {
  const [tool, setTool] = useState<Tool>(null);
  const [size, setSize] = useState(1);
  const [turn, setTurn] = useState(0);
  const [live, setLive] = useState<WbFloor | null>(null);
  const liveRef = useRef<WbFloor | null>(null);
  const startRef = useRef<WbPoint | null>(null);
  const current: WbDrawing = drawing || { strokes: [], stamps: [] };
  const active = tool !== null && !blocked;

  const finish = (): void => {
    const floor = liveRef.current;
    liveRef.current = null;
    startRef.current = null;
    setLive(null);
    const floors = current.floors ?? [];
    if (floor && floor.w >= 0.01 && floor.h >= 0.01 && floors.length < 1000) save({ ...current, floors: floors.concat(floor) });
  };

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>): void => {
      if (!active || tool === null || event.button !== 0 || (event.target as Element).closest(".wb-map-pin")) return;
      const point = locate(event.clientX, event.clientY);
      if (!point) return;
      const x = round(point.x);
      const y = round(point.y);
      if (isFloor(tool)) {
        event.currentTarget.setPointerCapture(event.pointerId);
        startRef.current = { x, y };
        liveRef.current = { k: tool, x, y, w: 0, h: 0 };
        setLive(liveRef.current);
      } else {
        const items = current.items ?? [];
        if (items.length < 3000) save({ ...current, items: items.concat({ k: tool, x, y, w: SIZES[size] ?? 0.07, r: turn }) });
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>): void => {
      const start = startRef.current;
      const floor = liveRef.current;
      const point = start && floor ? locate(event.clientX, event.clientY) : null;
      if (!start || !floor || !point) return;
      liveRef.current = { k: floor.k, x: round(Math.min(start.x, point.x)), y: round(Math.min(start.y, point.y)), w: round(Math.abs(point.x - start.x)), h: round(Math.abs(point.y - start.y)) };
      setLive(liveRef.current);
    },
    onPointerUp: finish,
    onPointerCancel: finish
  };

  const button = (value: Exclude<Tool, null>, color?: string): React.ReactElement => (
    <button key={value} type="button" data-tool={value} aria-pressed={tool === value} className={"wb-map-btn" + (tool === value ? " is-active" : "")} onClick={() => setTool(tool === value ? null : value)}>
      {color && <span className="wb-draw-swatch" style={{ background: color }} />}
      {say(...NAMES[value])}
    </button>
  );

  const toolbar = (
    <div className="wb-map-bar">
      <span className="wb-map-label">{say("Sols:", "Floors:")}</span>
      {WB_FLOORS.map((name) => button(name, COLORS[name]))}
      <span className="wb-map-label">{say("Mobilier:", "Furniture:")}</span>
      {WB_FURNITURE.map((name) => button(name))}
      <button type="button" className="wb-map-btn wb-draw-turn" onClick={() => setTurn((turn + 1) % 4)}>{say("Tourner", "Rotate") + " (" + String(turn * 90) + "\u00b0)"}</button>
      {[say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((label, index) => (
        <button key={label} type="button" data-piece-size={index} className={"wb-map-btn" + (size === index ? " is-active" : "")} onClick={() => setSize(index)}>{label}</button>
      ))}
      <span>{say("Sol: glissez d\u2019un coin \u00e0 l\u2019autre. Meuble: cliquez.", "Floor: drag from corner to corner. Furniture: click.")}</span>
    </div>
  );

  const height = 1000 / ratio;
  const floors = current.floors ?? [];
  const floorLayer = (
    <svg className="wb-draw-layer" viewBox={"0 0 1000 " + String(height)} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {WB_FLOORS.map((name) => (
          <pattern key={name} id={"wb-floor-" + name} width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill={COLORS[name]} />
            {name === "wood" && <path d="M0 0 H28 M0 14 H28 M9 0 V14 M22 14 V28" stroke="#6e4a27" strokeWidth="1.5" />}
            {name === "stone" && <path d="M0 0 H28 M0 16 H28 M14 0 V16 M4 16 V28" stroke="#6c6c74" strokeWidth="2" />}
            {name === "tile" && <path d="M0 0 H28 M0 0 V28" stroke="#9d9584" strokeWidth="3" />}
            {name === "rug" && <path d="M14 5 L23 14 L14 23 L5 14 Z" fill="none" stroke="#e0b96a" strokeWidth="2" />}
          </pattern>
        ))}
      </defs>
      {(live ? floors.concat(live) : floors).map((floor, index) => (
        <rect key={index} className="wb-draw-floor" x={floor.x * 1000} y={floor.y * height} width={floor.w * 1000} height={floor.h * height} fill={"url(#wb-floor-" + floor.k + ")"} />
      ))}
    </svg>
  );
  const itemLayer = (
    <svg className="wb-draw-layer" viewBox={"0 0 1000 " + String(height)} preserveAspectRatio="none" aria-hidden="true">
      {(current.items ?? []).map((item, index) => (
        <g key={index} className="wb-draw-piece" transform={"translate(" + String(item.x * 1000) + " " + String(item.y * height) + ") rotate(" + String(item.r * 90) + ") scale(" + String(item.w * 10) + ")"}>{shape(item.k)}</g>
      ))}
    </svg>
  );

  return { active, handlers, toolbar, floorLayer, itemLayer, clear: () => setTool(null) };
}
