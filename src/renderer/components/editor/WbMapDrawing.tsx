// Outils de dessin des cartes : selection, terrains, tampons, murs, textes, interieurs et gomme.
import React, { useEffect, useRef, useState } from "react";
import { WB_STAMPS, WB_TERRAINS, eraseWbAt, type WbDrawing, type WbStampKind, type WbTerrain } from "../../../shared/wb-draw";
import { WB_FLOORS, WB_FURNITURE, findWbFloor, findWbPiece, type WbFloorKind, type WbPieceKind } from "../../../shared/wb-interior";
import type { WbPoint } from "../../../shared/wb-map";
import { FLOOR_COLORS, FloorPatterns, INTERIOR_NAMES, pieceShape } from "./WbMapInterior";
import { WB_TEMPLATES, buildWbTemplate } from "../../../shared/wb-templates";
import { SF_STAMPS, SpaceBackground, sfStamp } from "./WbMapSpace";
import { TerrainPatterns, shadow } from "./WbMapTextures";
import type { WbDecorKey } from "../../../shared/wb-draw";
import { decorBoxes, OLD_FONT, ParchmentBackground, ParchmentDecor, ParchmentDefs, SepiaFilter, parchmentStamp, wbPoints } from "./WbMapParchment";

type Tool = WbTerrain | WbStampKind | WbFloorKind | WbPieceKind | "select" | "eraser" | "wall" | "text" | "room" | "land" | "zone" | null;
type Kind = "strokes" | "stamps" | "walls" | "texts" | "floors" | "items" | "lands" | "zones";
interface Sel { kind: Kind; index: number }

const KINDS: readonly Kind[] = ["items", "texts", "stamps", "walls", "strokes", "zones", "floors", "lands"];
const COLORS: Record<WbTerrain, string> = { sea: "#5b8fc9", grass: "#8fbf5f", forest: "#3f7d3a", sand: "#e3cc8a", snow: "#f4f6f8", road: "#a8835c", river: "#4f9bd9", rail: "#4a4a52" };
const ZONE_COLORS = ["#c0392b", "#2e6fbd", "#3b8c4a", "#d08a1e", "#7a4fa8", "#2b2b33"];
const MODERN: readonly WbStampKind[] = ["building", "school", "hospital", "station", "factory", "airport"];
const NAMES: Record<WbTerrain | WbStampKind, [string, string]> = {
  sea: ["Mer", "Sea"], grass: ["Herbe", "Grass"], forest: ["For\u00eat", "Forest"], sand: ["Sable", "Sand"], snow: ["Neige", "Snow"],
  mountain: ["Montagne", "Mountain"], tree: ["Arbre", "Tree"], house: ["Maison", "House"], castle: ["Ch\u00e2teau", "Castle"], bridge: ["Pont", "Bridge"], tower: ["Tour", "Tower"], ruins: ["Ruines", "Ruins"], boat: ["Bateau", "Boat"], village: ["Village", "Village"], road: ["Route", "Road"], river: ["Rivi\u00e8re", "River"], rail: ["Voie ferr\u00e9e", "Railway"], building: ["Immeuble", "Building"], school: ["\u00c9cole", "School"], hospital: ["H\u00f4pital", "Hospital"], station: ["Gare", "Station"], factory: ["Usine", "Factory"], airport: ["A\u00e9roport", "Airport"], planet: ["Plan\u00e8te", "Planet"], ringed: ["Plan\u00e8te \u00e0 anneaux", "Ringed planet"], moon: ["Lune", "Moon"], sun: ["\u00c9toile", "Star"], asteroids: ["Ast\u00e9ro\u00efdes", "Asteroids"], orbital: ["Station spatiale", "Space station"], dome: ["D\u00f4me habit\u00e9", "Habitat dome"], spire: ["Tour futuriste", "Future tower"], spaceport: ["Spatioport", "Spaceport"], ship: ["Vaisseau", "Spaceship"]
};
const BRUSH = [0.02, 0.05, 0.1];
const STAMP = [0.03, 0.05, 0.08];
const PIECE = [0.04, 0.07, 0.11];
const WALL = [0.004, 0.008, 0.016];
const TEXT = [0.008, 0.013, 0.022, 0.034, 0.055];
const GRID = 40;

const isTerrain = (tool: Tool): tool is WbTerrain => (WB_TERRAINS as readonly string[]).includes(tool ?? "");
const isStamp = (tool: Tool): tool is WbStampKind => (WB_STAMPS as readonly string[]).includes(tool ?? "");
const isFloor = (tool: Tool): tool is WbFloorKind => (WB_FLOORS as readonly string[]).includes(tool ?? "");
const isPiece = (tool: Tool): tool is WbPieceKind => (WB_FURNITURE as readonly string[]).includes(tool ?? "");
const round = (value: number): number => Math.round(value * 10000) / 10000;
const unit = (value: number): number => round(Math.min(1, Math.max(0, value)));

// Trace arrondi passant entre les points (routes et rivieres).
function smooth(points: string[]): string {
  const xy = points.map((point) => point.split(",").map(Number));
  let path = "M" + points[0];
  for (let n = 1; n < xy.length - 1; n += 1) {
    const a = xy[n] || [0, 0];
    const b = xy[n + 1] || a;
    path += " Q" + String(a[0]) + "," + String(a[1]) + " " + String(((a[0] || 0) + (b[0] || 0)) / 2) + "," + String(((a[1] || 0) + (b[1] || 0)) / 2);
  }
  return path + " L" + points[points.length - 1];
}

function stampShape(kind: WbStampKind): React.ReactElement {
  if (kind === "mountain") return (<><path d="M-50 35 L-12 -35 L5 -5 L18 -22 L50 35 Z" fill="#8b7a6a" stroke="#4a3f35" strokeWidth="3" /><path d="M-23 -15 L-12 -35 L-2 -17 L-12 -23 Z" fill="#ffffff" /></>);
  if (kind === "tree") return (<><rect x="-6" y="10" width="12" height="30" fill="#6b4a2f" /><circle cx="0" cy="-8" r="30" fill="#2f6b32" stroke="#1d4420" strokeWidth="3" /></>);
  if (kind === "house") return (<><path d="M-30 40 V0 H30 V40 Z" fill="#d9b48a" stroke="#5a3d25" strokeWidth="3" /><path d="M-40 3 L0 -35 L40 3 Z" fill="#a4442f" stroke="#5a2014" strokeWidth="3" /></>);
  if (kind === "bridge") return (<><rect x="-50" y="-20" width="100" height="40" fill="#b08d64" /><path d="M-30 -20 V20 M-10 -20 V20 M10 -20 V20 M30 -20 V20" stroke="#7a5c3c" strokeWidth="3" /><path d="M-50 -20 H50 M-50 20 H50" stroke="#4a3520" strokeWidth="8" /></>);
  if (kind === "tower") return (<><path d="M-20 42 V-22 H-27 V-42 H-15 V-32 H-6 V-42 H6 V-32 H15 V-42 H27 V-22 H20 V42 Z" fill="#b9b9c2" stroke="#44444e" strokeWidth="3" /><rect x="-7" y="-8" width="14" height="20" rx="7" fill="#2b2b33" /></>);
  if (kind === "ruins") return (<><path d="M-42 38 V-20 L-34 -28 L-26 -14 V38 Z M-8 38 V6 L0 -4 L8 10 V38 Z M26 38 V-8 L34 2 L42 -12 V38 Z" fill="#cfc6b8" stroke="#5c554a" strokeWidth="3" /><path d="M-48 40 H48" stroke="#5c554a" strokeWidth="5" /></>);
  if (kind === "boat") return (<><path d="M-42 12 H42 L26 34 H-26 Z" fill="#8a5a2b" stroke="#3a2a1c" strokeWidth="3" /><path d="M0 12 V-42" stroke="#3a2a1c" strokeWidth="5" /><path d="M4 -40 L34 4 H4 Z" fill="#f4f1ea" stroke="#3a2a1c" strokeWidth="3" /></>);
  if (kind === "village") return (<><path d="M-46 8 V-14 H-18 V8 Z M14 2 V-20 H44 V2 Z M-18 42 V18 H14 V42 Z" fill="#d9b48a" stroke="#5a3d25" strokeWidth="3" /><path d="M-52 -12 L-32 -36 L-12 -12 Z M8 -18 L29 -42 L50 -18 Z M-24 20 L-2 -6 L20 20 Z" fill="#a4442f" stroke="#5a2014" strokeWidth="3" /></>);
  return <path d="M-40 40 V-30 H-28 V-18 H-16 V-30 H-4 V-5 H4 V-30 H16 V-18 H28 V-30 H40 V40 H10 V18 H-10 V40 Z" fill="#b9b9c2" stroke="#44444e" strokeWidth="3" />;
}

// Tampons modernes, en couleurs ou a l encre.
function modernStamp(kind: WbStampKind, old: boolean): React.ReactElement {
  const wall = old ? "#e6d09a" : "#d9d9de";
  const roof = old ? "#8d4a2a" : "#5a6b8c";
  const ink = old ? "#4a2c12" : "#2b2b33";
  const glass = old ? "#4a2c12" : "#4f8fc0";
  const line = { stroke: ink, strokeWidth: 3 };
  if (kind === "building") return (<><rect x="-28" y="-46" width="56" height="88" fill={wall} {...line} /><path d="M-16 -32 h10 M6 -32 h10 M-16 -14 h10 M6 -14 h10 M-16 4 h10 M6 4 h10" stroke={glass} strokeWidth="11" /><rect x="-8" y="22" width="16" height="20" fill={ink} /></>);
  if (kind === "school") return (<><rect x="-46" y="-6" width="92" height="46" fill={wall} {...line} /><path d="M-22 -6 L0 -28 L22 -6 Z" fill={roof} {...line} /><path d="M0 -28 V-48" {...line} /><path d="M0 -48 H20 L14 -42 L20 -36 H0 Z" fill={roof} {...line} /><path d="M-36 14 h12 M24 14 h12" stroke={glass} strokeWidth="14" /><rect x="-8" y="14" width="16" height="26" fill={ink} /></>);
  if (kind === "hospital") return (<><rect x="-42" y="-32" width="84" height="72" fill={wall} {...line} /><path d="M-7 -24 h14 v13 h13 v14 h-13 v13 h-14 v-13 h-13 v-14 h13 Z" fill={old ? roof : "#c0392b"} /><rect x="-10" y="20" width="20" height="20" fill={ink} /></>);
  if (kind === "station") return (<><rect x="-48" y="-8" width="96" height="40" fill={wall} {...line} /><path d="M-48 -8 Q0 -48 48 -8 Z" fill={roof} {...line} /><circle cx="0" cy="-12" r="9" fill="#ffffff" {...line} /><path d="M0 -12 V-18 M0 -12 H5" stroke={ink} strokeWidth="2" /><path d="M-30 32 V14 M-10 32 V14 M10 32 V14 M30 32 V14" stroke={glass} strokeWidth="10" /><path d="M-50 42 H50" {...line} /></>);
  if (kind === "factory") return (<><path d="M-46 40 V-4 L-22 10 V-4 L2 10 V-4 L26 10 V40 Z" fill={wall} {...line} /><rect x="28" y="-36" width="16" height="76" fill={roof} {...line} /><circle cx="32" cy="-44" r="7" fill={wall} {...line} /><path d="M-34 26 h10 M-10 26 h10 M10 26 h8" stroke={glass} strokeWidth="10" /></>);
  return (<><circle r="46" fill={wall} {...line} /><path d="M0 -34 L6 -10 L34 8 V16 L6 8 L4 24 L14 32 V37 L0 33 L-14 37 V32 L-4 24 L-6 8 L-34 16 V8 L-6 -10 Z" fill={ink} /></>);
}

// Rectangle qui entoure un element, en proportion de la carte.
function boxOf(drawing: WbDrawing, sel: Sel, ratio: number): { x: number; y: number; w: number; h: number } | null {
  const around = (x: number, y: number, w: number, h: number) => ({ x: x - w / 2, y: y - h / 2, w, h });
  const span = (xs: number[], ys: number[], pad: number) => ({ x: Math.min(...xs) - pad, y: Math.min(...ys) - pad * ratio, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * ratio * 2 });
  if (sel.kind === "items") { const s = drawing.items?.[sel.index]; return s ? around(s.x, s.y, s.w, s.w * ratio) : null; }
  if (sel.kind === "stamps") { const s = drawing.stamps[sel.index]; return s ? around(s.x, s.y, s.w, s.w * ratio) : null; }
  if (sel.kind === "texts") { const s = drawing.texts?.[sel.index]; return s ? around(s.x, s.y, s.s.length * s.w * 0.6, s.w * ratio) : null; }
  if (sel.kind === "walls") { const s = drawing.walls?.[sel.index]; return s ? span([s.x1, s.x2], [s.y1, s.y2], s.w) : null; }
  if (sel.kind === "floors") { const s = drawing.floors?.[sel.index]; return s ? { x: s.x, y: s.y, w: s.w, h: s.h } : null; }
  if (sel.kind === "zones") { const s = drawing.zones?.[sel.index]; return s ? span(s.p.filter((_, n) => n % 2 === 0), s.p.filter((_, n) => n % 2 === 1), 0) : null; }
  if (sel.kind === "lands") { const s = drawing.lands?.[sel.index]; return s ? span(s.p.filter((_, n) => n % 2 === 0), s.p.filter((_, n) => n % 2 === 1), 0) : null; }
  const s = drawing.strokes[sel.index];
  return s ? span(s.p.filter((_, n) => n % 2 === 0), s.p.filter((_, n) => n % 2 === 1), s.w / 2) : null;
}

// Element que la gomme retirerait sous ce point.
function hitAt(drawing: WbDrawing, x: number, y: number, ratio: number): Sel | null {
  const piece = findWbPiece(drawing.items ?? [], x, y, ratio);
  if (piece >= 0) return { kind: "items", index: piece };
  const next = eraseWbAt(drawing, x, y, ratio);
  if (next) {
    for (const kind of KINDS) {
      const before: readonly unknown[] = drawing[kind] ?? [];
      const after: readonly unknown[] = next[kind] ?? [];
      if (before.length !== after.length) return { kind, index: before.findIndex((entry, n) => entry !== after[n]) };
    }
  }
  const floor = findWbFloor(drawing.floors ?? [], x, y);
  return floor >= 0 ? { kind: "floors", index: floor } : null;
}

// Deplace un element sans le faire sortir de la carte.
function moved(drawing: WbDrawing, sel: Sel, dx: number, dy: number): WbDrawing {
  const at = <T,>(list: readonly T[] | undefined, change: (entry: T) => T): T[] => (list ?? []).map((entry, n) => (n === sel.index ? change(entry) : entry));
  if (sel.kind === "items") return { ...drawing, items: at(drawing.items, (s) => ({ ...s, x: unit(s.x + dx), y: unit(s.y + dy) })) };
  if (sel.kind === "stamps") return { ...drawing, stamps: at(drawing.stamps, (s) => ({ ...s, x: unit(s.x + dx), y: unit(s.y + dy) })) };
  if (sel.kind === "texts") return { ...drawing, texts: at(drawing.texts, (s) => ({ ...s, x: unit(s.x + dx), y: unit(s.y + dy) })) };
  if (sel.kind === "walls") return { ...drawing, walls: at(drawing.walls, (s) => ({ ...s, x1: unit(s.x1 + dx), y1: unit(s.y1 + dy), x2: unit(s.x2 + dx), y2: unit(s.y2 + dy) })) };
  if (sel.kind === "floors") return { ...drawing, floors: at(drawing.floors, (s) => ({ ...s, x: unit(s.x + dx), y: unit(s.y + dy) })) };
  if (sel.kind === "zones") return { ...drawing, zones: at(drawing.zones, (s) => ({ ...s, p: s.p.map((value, n) => unit(value + (n % 2 === 0 ? dx : dy))) })) };
  if (sel.kind === "lands") return { ...drawing, lands: at(drawing.lands, (s) => ({ p: s.p.map((value, n) => unit(value + (n % 2 === 0 ? dx : dy))) })) };
  return { ...drawing, strokes: at(drawing.strokes, (s) => ({ ...s, p: s.p.map((value, n) => unit(value + (n % 2 === 0 ? dx : dy))) })) };
}

// Agrandit ou reduit un element autour de son centre.
function scaled(drawing: WbDrawing, sel: Sel, k: number): WbDrawing {
  const at = <T,>(list: readonly T[] | undefined, change: (entry: T) => T): T[] => (list ?? []).map((entry, n) => (n === sel.index ? change(entry) : entry));
  const size = (w: number): number => round(Math.min(0.4, Math.max(0.006, w * k)));
  const around = (p: number[]): number[] => {
    const xs = p.filter((_, n) => n % 2 === 0);
    const ys = p.filter((_, n) => n % 2 === 1);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return p.map((value, n) => unit((n % 2 === 0 ? cx : cy) + (value - (n % 2 === 0 ? cx : cy)) * k));
  };
  if (sel.kind === "items") return { ...drawing, items: at(drawing.items, (s) => ({ ...s, w: size(s.w) })) };
  if (sel.kind === "stamps") return { ...drawing, stamps: at(drawing.stamps, (s) => ({ ...s, w: size(s.w) })) };
  if (sel.kind === "texts") return { ...drawing, texts: at(drawing.texts, (s) => ({ ...s, w: size(s.w) })) };
  if (sel.kind === "walls") return { ...drawing, walls: at(drawing.walls, (s) => { const q = around([s.x1, s.y1, s.x2, s.y2]); return { ...s, x1: q[0] ?? s.x1, y1: q[1] ?? s.y1, x2: q[2] ?? s.x2, y2: q[3] ?? s.y2 }; }) };
  if (sel.kind === "floors") return { ...drawing, floors: at(drawing.floors, (s) => { const q = around([s.x, s.y, unit(s.x + s.w), unit(s.y + s.h)]); const x = q[0] ?? s.x; const y = q[1] ?? s.y; return { ...s, x, y, w: round((q[2] ?? x) - x), h: round((q[3] ?? y) - y) }; }) };
  if (sel.kind === "lands") return { ...drawing, lands: at(drawing.lands, (s) => ({ p: around(s.p) })) };
  if (sel.kind === "zones") return { ...drawing, zones: at(drawing.zones, (s) => ({ ...s, p: around(s.p) })) };
  return { ...drawing, strokes: at(drawing.strokes, (s) => ({ ...s, w: size(s.w) })) };
}

interface Options {
  drawing: WbDrawing | undefined;
  ratio: number;
  blocked: boolean;
  locate: (clientX: number, clientY: number) => WbPoint | null;
  visible: () => boolean;
  save: (next: WbDrawing) => void;
  say: (fr: string, en: string) => string;
  title: string;
}

interface Gesture { start: WbPoint; end: WbPoint; path: number[]; sel: Sel | null; decor?: WbDecorKey }

export function useWbDrawing({ drawing, ratio, blocked, locate, visible, save, say, title }: Options) {
  const [tool, setTool] = useState<Tool>(null);
  const [inside, setInsideState] = useState(false);
  const [size, setSize] = useState(1);
  const [turn, setTurn] = useState(0);
  const [grid, setGrid] = useState(false);
  const [label, setLabel] = useState("");
  const [textSize, setTextSize] = useState(3);
  const [floorKind, setFloorKind] = useState<WbFloorKind>("wood");
  const [hover, setHover] = useState<WbPoint | null>(null);
  const [sel, setSel] = useState<Sel | null>(null);
  const [pending, setPending] = useState("");
  const [zoneName, setZoneName] = useState("");
  const [zoneColor, setZoneColor] = useState(0);
  const [gesture, setGestureState] = useState<Gesture | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const current: WbDrawing = drawing ?? { strokes: [], stamps: [] };
  const old = current.style === "parchment";
  const space = current.style === "space";
  const stampOf = (kind: WbStampKind): React.ReactElement => (SF_STAMPS.includes(kind) ? sfStamp(kind) : MODERN.includes(kind) ? modernStamp(kind, old) : old ? parchmentStamp(kind) : stampShape(kind));
  const active = tool !== null && !blocked;
  const selected = tool === "select" && sel && boxOf(current, sel, ratio) ? sel : null;

  const setGesture = (next: Gesture | null): void => {
    gestureRef.current = next;
    setGestureState(next);
  };
  const pick = (next: Tool): void => {
    setTool(tool === next ? null : next);
    if (isFloor(next)) setFloorKind(next); if (isStamp(next) !== isStamp(tool)) setTurn(0);
    setSel(null);
  };
  const setInside = (next: boolean): void => {
    setInsideState(next);
    setTool(null);
    setSel(null);
  };

  const onGrid = (point: WbPoint): WbPoint => (grid ? { x: unit(Math.round(point.x * GRID) / GRID), y: unit((Math.round((point.y * GRID) / ratio) * ratio) / GRID) } : { x: round(point.x), y: round(point.y) });
  // Accroche un point au bout d un mur tout proche, pour fermer les pieces.
  const snap = (point: WbPoint): WbPoint => {
    for (const wall of current.walls ?? []) {
      for (const end of [{ x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 }]) {
        if (Math.hypot(end.x - point.x, (end.y - point.y) / ratio) < 0.015) return end;
      }
    }
    return onGrid(point);
  };
  const wallEnd = (start: WbPoint, target: WbPoint): WbPoint => {
    let { x, y } = target;
    const dx = Math.abs(x - start.x);
    const dy = Math.abs(y - start.y) / ratio;
    // Presque horizontal ou vertical : le mur est redresse.
    if (dy < dx * 0.08) y = start.y;
    else if (dx < dy * 0.08) x = start.x;
    return snap({ x, y });
  };
  const rect = (a: WbPoint, b: WbPoint) => ({ x: round(Math.min(a.x, b.x)), y: round(Math.min(a.y, b.y)), w: round(Math.abs(b.x - a.x)), h: round(Math.abs(b.y - a.y)) });

  // Le dessin tel qu il sera quand le geste en cours sera termine.
  const result = (g: Gesture): WbDrawing | null => {
    if (g.decor) {
      const box = decorBoxes(current.decor, title, height)[g.decor];
      const dx = g.end.x - g.start.x;
      const dy = g.end.y - g.start.y;
      if (!box || Math.abs(dx) + Math.abs(dy) < 0.003) return null;
      return { ...current, decor: { ...current.decor, [g.decor]: { x: unit(box.x / 1000 + dx), y: unit(box.y / height + dy) } } };
    }
    if (g.sel) {
      const from = onGrid(g.start);
      const to = onGrid(g.end);
      return from.x === to.x && from.y === to.y ? null : moved(current, g.sel, to.x - from.x, to.y - from.y);
    }
    if (tool === "wall") {
      const walls = current.walls ?? [];
      const long = Math.hypot(g.end.x - g.start.x, (g.end.y - g.start.y) / ratio) >= 0.01;
      return long && walls.length < 3000 ? { ...current, walls: walls.concat({ x1: g.start.x, y1: g.start.y, x2: g.end.x, y2: g.end.y, w: WALL[size] ?? 0.008 }) } : null;
    }
    if (tool === "land") {
      const lands = current.lands ?? [];
      const xs = g.path.filter((_, n) => n % 2 === 0);
      const ys = g.path.filter((_, n) => n % 2 === 1);
      const big = g.path.length >= 6 && Math.max(...xs) - Math.min(...xs) > 0.03 && Math.max(...ys) - Math.min(...ys) > 0.03;
      return big && lands.length < 200 ? { ...current, lands: lands.concat({ p: g.path }) } : null;
    }
    if (tool === "zone") {
      const zones = current.zones ?? [];
      const xs = g.path.filter((_, n) => n % 2 === 0);
      const ys = g.path.filter((_, n) => n % 2 === 1);
      const big = g.path.length >= 6 && Math.max(...xs) - Math.min(...xs) > 0.03 && Math.max(...ys) - Math.min(...ys) > 0.03;
      const name = zoneName.trim().slice(0, 80);
      return big && zones.length < 200 ? { ...current, zones: zones.concat({ p: g.path, c: zoneColor, ...(name ? { n: name } : {}) }) } : null;
    }
    if (isTerrain(tool)) return current.strokes.length < 2000 ? { ...current, strokes: current.strokes.concat({ t: tool, w: BRUSH[size] ?? 0.05, p: g.path }) } : null;
    const box = rect(g.start, g.end);
    const floors = current.floors ?? [];
    if (floors.length >= 1000) return null;
    if (isFloor(tool)) return box.w >= 0.01 && box.h >= 0.01 ? { ...current, floors: floors.concat({ k: tool, ...box }) } : null;
    if (tool !== "room" || box.w < 0.02 || box.h < 0.02) return null;
    const right = unit(box.x + box.w);
    const bottom = unit(box.y + box.h);
    const w = 0.008;
    const walls = [{ x1: box.x, y1: box.y, x2: right, y2: box.y, w }, { x1: right, y1: box.y, x2: right, y2: bottom, w }, { x1: right, y1: bottom, x2: box.x, y2: bottom, w }, { x1: box.x, y1: bottom, x2: box.x, y2: box.y, w }];
    return { ...current, floors: floors.concat({ k: floorKind, ...box }), walls: (current.walls ?? []).concat(walls) };
  };

  const decorHit = (point: WbPoint): WbDecorKey | null => {
    if (!old) return null;
    const boxes = decorBoxes(current.decor, title, height);
    for (const key of ["compass", "title"] as const) {
      const box = boxes[key];
      if (box && Math.abs(point.x * 1000 - box.x) <= box.w / 2 && Math.abs(point.y * height - box.y) <= box.h / 2) return key;
    }
    return null;
  };
  const toggleDecor = (key: WbDecorKey): void => {
    const next = { ...current.decor };
    if (next[key] === false) delete next[key];
    else next[key] = false;
    save({ ...current, decor: next });
  };

  // Un modele remplace les sols, murs et meubles ; un second clic est demande s il y en a deja.
  const applyTemplate = (id: string): void => {
    const built = buildWbTemplate(id, ratio);
    if (!built) return;
    const used = (current.floors?.length ?? 0) + (current.walls?.length ?? 0) + (current.items?.length ?? 0) > 0;
    if (used && pending !== id + "|" + title) {
      setPending(id + "|" + title);
      return;
    }
    setPending("");
    setTool(null);
    setSel(null);
    save({ ...current, ...built });
  };

  const finish = (): void => {
    const g = gestureRef.current;
    if (!g) return;
    setGesture(null);
    const next = result(g);
    if (next) save(next);
  };

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>): void => {
      if (!active || event.button !== 0 || (event.target as Element).closest(".wb-map-pin")) return;
      const point = locate(event.clientX, event.clientY);
      if (!point) return;
      const spot = onGrid(point);
      const decor = tool === "eraser" || tool === "select" ? decorHit(point) : null;
      if (decor && tool === "eraser") {
        toggleDecor(decor);
      } else if (decor) {
        setSel(null);
        event.currentTarget.setPointerCapture(event.pointerId);
        setGesture({ start: point, end: point, path: [], sel: null, decor });
      } else if (tool === "eraser") {
        const next = eraseWbAt(current, point.x, point.y, ratio);
        if (next) save(next);
      } else if (tool === "text") {
        const texts = current.texts ?? [];
        const s = label.trim().slice(0, 80);
        if (s && texts.length < 1000) save({ ...current, texts: texts.concat({ ...spot, w: TEXT[textSize] ?? 0.034, s }) });
      } else if (isStamp(tool)) {
        if (current.stamps.length < 3000) save({ ...current, stamps: current.stamps.concat({ r: turn, k: tool, ...spot, w: STAMP[size] ?? 0.05 }) });
      } else if (isPiece(tool)) {
        const items = current.items ?? [];
        if (items.length < 3000) save({ ...current, items: items.concat({ k: tool, ...spot, w: PIECE[size] ?? 0.07, r: turn }) });
      } else if (tool === "select") {
        // Un texte en cours de correction est garde avant de changer de selection.
        const field = document.activeElement;
        if (field instanceof HTMLInputElement && field.hasAttribute("data-edit-text")) field.blur();
        const found = hitAt(current, point.x, point.y, ratio);
        setSel(found);
        if (!found) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setGesture({ start: point, end: point, path: [], sel: found });
      } else {
        event.currentTarget.setPointerCapture(event.pointerId);
        const start = tool === "wall" ? snap(point) : isTerrain(tool) || tool === "land" || tool === "zone" ? { x: round(point.x), y: round(point.y) } : spot;
        setGesture({ start, end: start, path: [start.x, start.y], sel: null });
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>): void => {
      const point = active ? locate(event.clientX, event.clientY) : null;
      if (!point) return;
      setHover(point);
      const g = gestureRef.current;
      if (!g) return;
      if (g.sel || g.decor) setGesture({ ...g, end: point });
      else if (tool === "wall") setGesture({ ...g, end: wallEnd(g.start, point) });
      else if (isTerrain(tool) || tool === "land" || tool === "zone") {
        const n = g.path.length;
        if (n < 4000 && Math.hypot(point.x - (g.path[n - 2] ?? 0), point.y - (g.path[n - 1] ?? 0)) >= 0.004) setGesture({ ...g, path: g.path.concat(round(point.x), round(point.y)) });
      } else setGesture({ ...g, end: onGrid(point) });
    },
    onPointerLeave: (): void => setHover(null),
    onPointerUp: finish,
    onPointerCancel: finish
  };

  const rotate = (step: number): void => {
    if (selected && selected.kind === "stamps") { save({ ...current, stamps: current.stamps.map((s, n) => (n === selected.index ? { ...s, r: ((s.r || 0) + step + 4) % 4 } : s)) }); return; }
    if (selected?.kind === "items") save({ ...current, items: (current.items ?? []).map((item, n) => (n === selected.index ? { ...item, r: (item.r + step + 4) % 4 } : item)) });
    else setTurn((turn + step + 4) % 4);
  };
  const removeSelected = (): void => {
    if (!selected) return;
    const list: readonly unknown[] = current[selected.kind] ?? [];
    save({ ...current, [selected.kind]: list.filter((_, n) => n !== selected.index) } as WbDrawing);
    setSel(null);
  };
  const duplicate = (): void => {
    if (!selected) return;
    const list: readonly unknown[] = current[selected.kind] ?? [];
    const copy = { kind: selected.kind, index: list.length };
    const next = { ...current, [selected.kind]: list.concat(list[selected.index]) } as WbDrawing;
    save(moved(next, copy, 0.025, 0.025 * ratio));
    setSel(copy);
  };

  const resize = (k: number): void => {
    if (selected) save(scaled(current, selected, k));
  };
  const editable = selected && (selected.kind === "texts" || selected.kind === "zones") ? selected : null;
  const edited = !editable ? "" : editable.kind === "texts" ? current.texts?.[editable.index]?.s ?? "" : current.zones?.[editable.index]?.n ?? "";
  const rewrite = (value: string): void => {
    const next = value.trim().slice(0, 80);
    if (!editable || next === edited) return;
    if (editable.kind === "texts") {
      if (next) save({ ...current, texts: (current.texts ?? []).map((s, n) => (n === editable.index ? { ...s, s: next } : s)) });
    } else save({ ...current, zones: (current.zones ?? []).map((s, n) => (n === editable.index ? { p: s.p, c: s.c, ...(next ? { n: next } : {}) } : s)) });
  };
  const colorZone = (c: number): void => {
    setZoneColor(c);
    if (selected?.kind === "zones") save({ ...current, zones: (current.zones ?? []).map((s, n) => (n === selected.index ? { ...s, c } : s)) });
  };
  const swatches = (chosen: number): React.ReactElement => (
    <div className="wb-map-row">
      {ZONE_COLORS.map((color, index) => (
        <button key={color} type="button" data-zone-color={index} aria-label={say("Couleur ", "Color ") + String(index + 1)} aria-pressed={chosen === index} className={"wb-map-btn" + (chosen === index ? " is-active" : "")} onClick={() => colorZone(index)}><span className="wb-draw-swatch" style={{ background: color }} /></button>
      ))}
    </div>
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!visible() || tool === null) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const key = event.key;
      const turns = (key === "ArrowLeft" || key === "ArrowRight") && (isPiece(tool) || isStamp(tool) || (selected && selected.kind === "stamps") || selected?.kind === "items");
      if (turns) rotate(key === "ArrowRight" ? 1 : -1);
      else if ((key === "Delete" || key === "Backspace") && selected) removeSelected();
      else if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === "d" && selected) duplicate();
      else if ((key === "+" || key === "=") && selected && !event.ctrlKey) resize(1.2);
      else if (key === "-" && selected && !event.ctrlKey) resize(1 / 1.2);
      else if (key === "Escape") pick(tool);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const button = (value: Exclude<Tool, null>, text: string, color?: string): React.ReactElement => (
    <button key={value} type="button" data-tool={value} aria-pressed={tool === value} className={"wb-map-btn" + (tool === value ? " is-active" : "")} onClick={() => pick(value)}>
      {color && <span className="wb-draw-swatch" style={{ background: color }} />}
      {text}
    </button>
  );
  const sizes = (piece: boolean): React.ReactElement => (
    <div className="wb-map-row">
      {[say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((text, index) => (
        <button key={text} type="button" {...(piece ? { "data-piece-size": index } : { "data-size": index })} className={"wb-map-btn" + (size === index ? " is-active" : "")} onClick={() => setSize(index)}>{text}</button>
      ))}
    </div>
  );
  const section = (title: string, content: React.ReactNode): React.ReactElement => (
    <div className="wb-map-section"><span className="wb-map-label">{title}</span>{content}</div>
  );

  const tools = (
    <>
      <div className="wb-map-row wb-map-section">
        <button type="button" aria-pressed={!inside} className={"wb-map-btn wb-map-outside" + (inside ? "" : " is-active")} onClick={() => setInside(false)}>{say("Ext\u00e9rieur", "Outdoor")}</button>
        <button type="button" aria-pressed={inside} className={"wb-map-btn wb-map-inside" + (inside ? " is-active" : "")} onClick={() => setInside(!inside)}>{say("Int\u00e9rieur", "Interior")}</button>
      </div>
      {section(say("Style de la carte", "Map style"), (
        <div className="wb-map-grid">
          <button type="button" data-style="color" aria-pressed={!old && !space} className={"wb-map-btn" + (old || space ? "" : " is-active")} onClick={() => { const next: WbDrawing = { ...current }; delete next.style; if (old || space) save(next); }}>{say("Couleurs", "Colors")}</button>
          <button type="button" data-style="parchment" aria-pressed={old} className={"wb-map-btn" + (old ? " is-active" : "")} onClick={() => { if (!old) save({ ...current, style: "parchment" }); }}>{say("Parchemin", "Parchment")}</button>
          <button type="button" data-style="space" aria-pressed={space} className={"wb-map-btn" + (space ? " is-active" : "")} onClick={() => { if (!space) save({ ...current, style: "space" }); }}>{say("Espace", "Space")}</button>
               </div>
      ))}
      {old && section(say("D\u00e9corations", "Decorations"), (
        <div className="wb-map-grid">
   {(["title", "compass"] as const).map((key) => (<button key={key} type="button" data-decor={key} title={say("Afficher ou masquer. Avec Selection, glissez-le pour le deplacer.", "Show or hide. With Select, drag it to move it.")} aria-pressed={current.decor?.[key] !== false} className={"wb-map-btn" + (current.decor?.[key] === false ? "" : " is-active")} onClick={() => toggleDecor(key)}>{key === "title" ? say("Titre", "Title") : say("Boussole", "Compass")}</button>))}
        </div>
      ))}
      {section(say("Outils", "Tools"), (
        <>
          <div className="wb-map-grid">
            {button("select", say("S\u00e9lection", "Select"))}
            {button("eraser", say("Gomme", "Eraser"))}
            {button("wall", say("Mur", "Wall"))}
            {button("text", say("Texte", "Text"))}
            {inside && button("room", say("Pi\u00e8ce", "Room"))}
            <button type="button" data-grid aria-pressed={grid} className={"wb-map-btn" + (grid ? " is-active" : "")} onClick={() => setGrid(!grid)}>{say("Quadrillage", "Grid")}</button>
          </div>
          {tool === "text" && (<input type="text" className="wb-map-name-input" data-text-input maxLength={80} aria-label={say("Texte \u00e0 poser", "Text to place")} placeholder={say("Votre texte", "Your text")} value={label} onChange={(event) => setLabel(event.target.value)} />)}
          {(isTerrain(tool) || isStamp(tool) || tool === "wall") && sizes(false)}
          {tool === "text" && (
     <div className="wb-map-grid wb-map-text-sizes">
       {[say("Minuscule", "Tiny"), say("Tr\u00e8s petit", "Very small"), say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((text, index) => (
  <button key={text} type="button" data-text-size={index} aria-pressed={textSize === index} className={"wb-map-btn" + (textSize === index ? " is-active" : "")} onClick={() => setTextSize(index)}>{text}</button>
       ))}
            </div>
          )}
        </>
      ))}
      {selected && section(say("\u00c9l\u00e9ment choisi", "Selected item"), (
        <>
          <div className="wb-map-grid">
            <button type="button" data-resize="down" className="wb-map-btn" onClick={() => resize(1 / 1.2)}>{say("Plus petit", "Smaller")}</button>
            <button type="button" data-resize="up" className="wb-map-btn" onClick={() => resize(1.2)}>{say("Plus grand", "Bigger")}</button>
            <button type="button" className="wb-map-btn" onClick={duplicate}>{say("Dupliquer", "Duplicate")}</button>
            <button type="button" className="wb-map-btn" onClick={removeSelected}>{say("Supprimer", "Delete")}</button>
          </div>
          {editable && (<input key={editable.kind + String(editable.index) + edited} type="text" className="wb-map-name-input" data-edit-text maxLength={80} aria-label={say("Modifier le texte", "Edit the text")} placeholder={say("Nom ou texte", "Name or text")} defaultValue={edited} onBlur={(event) => rewrite(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />)}
          {selected.kind === "zones" && swatches(current.zones?.[selected.index]?.c ?? 0)}
        </>
      ))}
      {!inside && section(say("Territoires", "Territories"), (
        <>
          <div className="wb-map-row">{button("zone", say("Entourer", "Outline"))}</div>
          {tool === "zone" && (<><input type="text" className="wb-map-name-input" data-zone-name maxLength={80} aria-label={say("Nom du territoire", "Territory name")} placeholder={say("Nom du territoire", "Territory name")} value={zoneName} onChange={(event) => setZoneName(event.target.value)} />{swatches(zoneColor)}</>)}
        </>
      ))}
      {!inside && section(say("Continent", "Continent"), (
        <div className="wb-map-row">
          {button("land", say("Tracer", "Draw"))}
          {(current.lands?.length ?? 0) > 0 && <button type="button" data-sea aria-pressed={!current.noSea} className={"wb-map-btn" + (current.noSea ? "" : " is-active")} onClick={() => save({ ...current, noSea: !current.noSea })}>{say("Mer autour", "Sea around")}</button>}
        </div>
      ))}
      {!inside && section(say("Terrains et chemins", "Terrains and paths"), <div className="wb-map-grid">{WB_TERRAINS.map((name) => button(name, say(...NAMES[name]), COLORS[name]))}</div>)}
      {!inside && section(say("Tampons (\u2190 \u2192 : tourner)", "Stamps (arrows rotate)"), <div className="wb-map-grid">{WB_STAMPS.filter((name) => !SF_STAMPS.includes(name)).map((name) => button(name, say(...NAMES[name])))}</div>)}
      {!inside && section(say("Science-fiction et espace", "Science fiction and space"), <div className="wb-map-grid">{SF_STAMPS.map((name) => button(name, say(...NAMES[name])))}</div>)}
      {inside && section(say("Mod\u00e8les tout pr\u00eats", "Templates"), (
        <div className="wb-map-grid">
          {WB_TEMPLATES.map((model) => (<button key={model.id} type="button" data-template={model.id} className={"wb-map-btn" + (pending === model.id + "|" + title ? " is-active" : "")} onClick={() => applyTemplate(model.id)}>{pending === model.id + "|" + title ? say("Cliquez encore : remplacer", "Click again: replace") : say(...model.name)}</button>))}
        </div>
      ))}
      {inside && section(say("Sols", "Floors"), <div className="wb-map-grid">{WB_FLOORS.map((name) => button(name, say(...INTERIOR_NAMES[name]), FLOOR_COLORS[name]))}</div>)}
      {inside && section(say("Mobilier", "Furniture"), (
        <>
          <div className="wb-map-grid">{WB_FURNITURE.map((name) => button(name, say(...INTERIOR_NAMES[name])))}</div>
          <div className="wb-map-row"><button type="button" className="wb-map-btn wb-draw-turn" onClick={() => rotate(1)}>{say("Tourner", "Rotate") + " (" + String(turn * 90) + "\u00b0)"}</button></div>
          {sizes(true)}
        </>
      ))}
    </>
  );

  const hint = tool === null ? say("Choisissez un outil \u00e0 gauche.", "Pick a tool on the left.")
    : tool === "select" ? say("Cliquez puis glissez pour d\u00e9placer. Fl\u00e8ches \u2190 \u2192 : tourner un meuble. + et - : agrandir ou r\u00e9duire. Ctrl+D : dupliquer. Suppr : supprimer.", "Click and drag to move. Left and right arrows: rotate furniture. + and -: resize. Ctrl+D: duplicate. Del: delete.")
    : tool === "zone" ? say("Choisissez un nom et une couleur, puis glissez pour entourer le territoire.", "Pick a name and a color, then drag around the territory.")
    : tool === "land" ? say("Glissez pour tracer le contour : il se referme tout seul au rel\u00e2chement.", "Drag to trace the outline: it closes by itself.")
    : tool === "eraser" ? say("L\u2019\u00e9l\u00e9ment entour\u00e9 sera retir\u00e9 au clic.", "The outlined element is removed on click.")
    : tool === "room" ? say("Glissez d\u2019un coin \u00e0 l\u2019autre : sol et quatre murs, avec le dernier sol choisi.", "Drag corner to corner: floor and four walls.")
    : isPiece(tool) ? say("Fl\u00e8ches \u2190 \u2192 : tourner avant de poser. Cliquez pour poser.", "Left and right arrows rotate. Click to place.")
    : isFloor(tool) ? say("Glissez d\u2019un coin \u00e0 l\u2019autre.", "Drag from corner to corner.")
    : say("Cliquez ou glissez sur la carte. Ctrl+Z pour annuler, \u00c9chap pour ranger l\u2019outil.", "Click or drag on the map. Ctrl+Z to undo, Esc to put the tool away.");

  const height = 1000 / ratio;
  const view = "0 0 1000 " + String(height);
  const shown = (gesture && result(gesture)) || current;
  const place = (x: number, y: number, w: number, r: number): string => "translate(" + String(x * 1000) + " " + String(y * height) + ") rotate(" + String(r * 90) + ") scale(" + String(w * 10) + ")";
  const floorLayer = (
    <svg className="wb-draw-layer" viewBox={view} preserveAspectRatio="none" aria-hidden="true">
      <FloorPatterns />
      {old && <ParchmentBackground height={height} />}
      {space && <SpaceBackground height={height} />}
      {old && <SepiaFilter id="wb-sepia-floors" height={height} />}
      <g filter={old ? "url(#wb-sepia-floors)" : undefined}>{(shown.floors ?? []).map((floor, index) => (
        <rect key={index} className="wb-draw-floor" x={floor.x * 1000} y={floor.y * height} width={floor.w * 1000} height={floor.h * height} fill={"url(#wb-floor-" + floor.k + ")"} />
      ))}</g>
    </svg>
  );
  const layer = (
    <svg className="wb-draw-layer" viewBox={view} preserveAspectRatio="none" aria-hidden="true">
      {old ? <ParchmentDefs height={height} /> : <TerrainPatterns />}
      <g filter={old ? "url(#wb-rough)" : undefined}>
      {(shown.lands ?? []).length > 0 && (
        <g className="wb-map-lands">
          {!shown.noSea && <rect x="-20" y="-20" width="1040" height={height + 40} fill="url(#wb-terrain-sea)" opacity={old ? 0.75 : 1} />}
          {(old ? [["#6b4a22", 24], ["#d9c088", 19], ["#4a2c12", 7]] : [["#e3cc8a", 16]]).map(([color, width]) => (shown.lands ?? []).map((land, n) => (
            <polygon key={String(width) + "-" + String(n)} points={wbPoints(land.p, height).join(" ")} fill="none" stroke={String(color)} strokeWidth={Number(width)} strokeLinejoin="round" />
          )))}
          {(shown.lands ?? []).map((land, n) => (<polygon key={n} className="wb-draw-land" points={wbPoints(land.p, height).join(" ")} fill={old ? "#dfc78b" : "url(#wb-terrain-grass)"} />))}
        </g>
      )}
      {shown.strokes.map((stroke, index) => {
        const points = wbPoints(stroke.p, height);
        const soft = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
        // Les cotes sont tracees une seule fois, juste avant la premiere mer.
        const coast = old && index === shown.strokes.findIndex((entry) => entry.t === "sea");
        const line = stroke.t === "rail"
          ? <>
              <path d={smooth(points)} fill="none" stroke={old ? "#4a2c12" : COLORS.rail} strokeWidth={stroke.w * 350} strokeDasharray="3 9" />
              <path className="wb-draw-stroke" d={smooth(points)} {...soft} stroke={old ? "#4a2c12" : COLORS.rail} strokeWidth={stroke.w * 110} />
            </>
          : stroke.t === "road" || stroke.t === "river"
          ? <>
              {old && stroke.t === "river" && <path d={smooth(points)} {...soft} stroke="#4a2c12" strokeWidth={stroke.w * 350 + 4} />}
              <path className="wb-draw-stroke" d={smooth(points)} {...soft} stroke={old ? (stroke.t === "road" ? "#6b3f1c" : "#c4a56c") : COLORS[stroke.t]} strokeWidth={stroke.w * (old && stroke.t === "road" ? 130 : 350)} strokeDasharray={old && stroke.t === "road" ? "9 11" : undefined} />
            </>
          : <polyline className="wb-draw-stroke" points={points.join(" ")} {...soft} stroke={"url(#wb-terrain-" + stroke.t + ")"} strokeWidth={stroke.w * 1000} />;
        return (
          <React.Fragment key={index}>
            {coast && [["#6b4a22", 22], ["#d9c088", 18], ["#4a2c12", 7]].map(([color, extra]) => shown.strokes.filter((entry) => entry.t === "sea").map((sea, n) => (
              <polyline key={String(extra) + "-" + String(n)} points={wbPoints(sea.p, height).join(" ")} {...soft} stroke={String(color)} strokeWidth={sea.w * 1000 + Number(extra)} />
            )))}
            {line}
          </React.Fragment>
        );
      })}
      </g>
      {(shown.zones ?? []).map((zone, index) => {
        const xs = zone.p.filter((_, n) => n % 2 === 0);
        const ys = zone.p.filter((_, n) => n % 2 === 1);
        const color = ZONE_COLORS[zone.c] ?? "#c0392b";
        return (
          <g key={"zone" + String(index)}>
            <polygon className="wb-draw-zone" points={wbPoints(zone.p, height).join(" ")} fill={color} fillOpacity="0.24" stroke={color} strokeWidth="4" strokeDasharray="14 7" strokeLinejoin="round" />
            {zone.n && <text className="wb-draw-zone-name" x={(Math.min(...xs) + Math.max(...xs)) * 500} y={((Math.min(...ys) + Math.max(...ys)) / 2) * height} textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="700" fontFamily={old ? OLD_FONT : undefined} fill={color} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth="5" paintOrder="stroke">{zone.n}</text>}
          </g>
        );
      })}
      {(shown.walls ?? []).map((wall, index) => (
        <line key={index} className="wb-draw-wall" x1={wall.x1 * 1000} y1={wall.y1 * height} x2={wall.x2 * 1000} y2={wall.y2 * height} stroke="#3a2f28" strokeWidth={wall.w * 1000} strokeLinecap="square" />
      ))}
      {shadow("wb-shadow-stamps", height)}
      <g filter={old ? undefined : "url(#wb-shadow-stamps)"}>{shown.stamps.map((stamp, index) => (<g key={index} className="wb-draw-stamp" transform={place(stamp.x, stamp.y, stamp.w, stamp.r || 0)}>{stampOf(stamp.k)}</g>))}</g>
      {(shown.texts ?? []).map((text, index) => (
        <text key={index} className="wb-draw-text" x={text.x * 1000} y={text.y * height} textAnchor="middle" dominantBaseline="middle" fontSize={text.w * 1000} fontWeight="700" fontStyle={old ? "italic" : undefined} fontFamily={old ? OLD_FONT : undefined} fill={old ? "#5a1f12" : "#2b2118"} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth={text.w * 180} paintOrder="stroke">{text.s}</text>
      ))}
    </svg>
  );
  const itemLayer = (
    <svg className="wb-draw-layer" viewBox={view} preserveAspectRatio="none" aria-hidden="true">
      {shadow("wb-shadow-items", height)}
      {old && <SepiaFilter id="wb-sepia-items" height={height} />}
      <g filter={old ? "url(#wb-sepia-items)" : "url(#wb-shadow-items)"}>{(shown.items ?? []).map((item, index) => (<g key={index} className="wb-draw-piece" transform={place(item.x, item.y, item.w, item.r)}>{pieceShape(item.k)}</g>))}</g>
      {old && <ParchmentDecor height={height} title={title} decor={shown.decor} />}
    </svg>
  );

  const ghost = active && hover && !gesture ? hover : null;
  const spot = ghost ? onGrid(ghost) : null;
  const target = tool === "eraser" && ghost ? hitAt(current, ghost.x, ghost.y, ratio) : selected;
  const outline = target ? boxOf(shown, target, ratio) : null;
  const lines: React.ReactElement[] = [];
  if (grid) {
    const step = 1000 / GRID;
    for (let x = step; x < 1000; x += step) lines.push(<line key={"x" + String(x)} x1={x} y1={0} x2={x} y2={height} />);
    for (let y = step; y < height; y += step) lines.push(<line key={"y" + String(y)} x1={0} y1={y} x2={1000} y2={y} />);
  }
  const overlay = (
    <svg className="wb-draw-layer" viewBox={view} preserveAspectRatio="none" aria-hidden="true">
      {grid && <g stroke="#000000" strokeOpacity="0.18" strokeWidth="1">{lines}</g>}
      {ghost && spot && isPiece(tool) && <g className="wb-draw-ghost" data-turn={turn} transform={place(spot.x, spot.y, PIECE[size] ?? 0.07, turn)}>{pieceShape(tool)}</g>}
      {ghost && spot && isStamp(tool) && <g className="wb-draw-ghost" transform={place(spot.x, spot.y, STAMP[size] ?? 0.05, turn)}>{stampOf(tool)}</g>}
      {ghost && isTerrain(tool) && <circle className="wb-draw-ghost" cx={ghost.x * 1000} cy={ghost.y * height} r={(tool === "road" || tool === "river" || tool === "rail" ? 0.35 : 1) * (BRUSH[size] ?? 0.05) * 500} fill={COLORS[tool]} stroke="#000000" />}
      {spot && tool === "text" && label.trim() && <text className="wb-draw-ghost" x={spot.x * 1000} y={spot.y * height} textAnchor="middle" dominantBaseline="middle" fontSize={(TEXT[size] ?? 0.034) * 1000} fontWeight="700" fill="#2b2118">{label.trim()}</text>}
      {spot && (tool === "wall" || tool === "room" || tool === "land" || tool === "zone" || isFloor(tool)) && <circle cx={spot.x * 1000} cy={spot.y * height} r="5" fill="#e0533d" />}
      {outline && <rect className="wb-draw-selection" x={outline.x * 1000} y={outline.y * height} width={outline.w * 1000} height={outline.h * height} fill="none" stroke={tool === "eraser" ? "#e0533d" : "#3b82f6"} strokeWidth="3" strokeDasharray="8 5" />}
    </svg>
  );

  return { active, tool, handlers, tools, hint, floorLayer, layer, itemLayer, overlay, setInside, clearSelection: () => setSel(null) };
}
