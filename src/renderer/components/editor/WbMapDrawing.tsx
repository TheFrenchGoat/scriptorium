// Outils de dessin des cartes : selection, terrains, tampons, murs, textes, interieurs et gomme.
import React, { useEffect, useRef, useState } from "react";
import { WB_STAMPS, WB_TERRAINS, WB_VARIANTS, type WbDrawing, type WbStampKind, type WbTerrain } from "../../../shared/wb-draw";
import { WB_FLOORS, WB_FURNITURE, type WbFloorKind, type WbPieceKind } from "../../../shared/wb-interior";
import type { WbPoint } from "../../../shared/wb-map";
import { FLOOR_COLORS, INTERIOR_NAMES, pieceShape } from "./WbMapInterior";
import { WB_TEMPLATES, buildWbTemplate } from "../../../shared/wb-templates";
import { SF_STAMPS } from "./WbMapSpace";
import { changeWbLayer, fileWb, isWbLayerOpen, sendWbTo, wbLayerOfSel, wbLayers, wbTargetLayer, type WbKind, type WbSel } from "../../../shared/wb-layers";
import { SearchSelect } from "../common/SearchSelect";
import { WB_COLORS as COLORS, WB_ZONE_COLORS as ZONE_COLORS, WbMapArt, wbPlacer, wbStampShape } from "./WbMapArt";
import { WbMapLayersPanel, wbLayerName } from "./WbMapLayersPanel";
import type { WbDecorKey } from "../../../shared/wb-draw";
import { allWbSels, canSpinWb, duplicateWb, isWbSelOpen, makeWbSpin, moveWb, removeWb, sameWbSel, scaleWb, spinWb, wbAngle, wbBoxOf, wbHitAt, wbSelsIn, type WbSpin } from "../../../shared/wb-draw-edit";
import { WbMapRange, WbMapSection, WbMapTurn } from "./WbMapPanels";
import { wbSow } from "../../../shared/wb-map-look";
import { decorBoxes } from "./WbMapParchment";

type Tool = WbTerrain | WbStampKind | WbFloorKind | WbPieceKind | "select" | "eraser" | "wall" | "text" | "room" | "land" | "zone" | "mask" | null;
const NAMES: Record<WbTerrain | WbStampKind, [string, string]> = {
  sea: ["Mer", "Sea"], grass: ["Herbe", "Grass"], forest: ["For\u00eat", "Forest"], sand: ["Sable", "Sand"], snow: ["Neige", "Snow"],
  mountain: ["Montagne", "Mountain"], tree: ["Arbre", "Tree"], house: ["Maison", "House"], castle: ["Ch\u00e2teau", "Castle"], bridge: ["Pont", "Bridge"], tower: ["Tour", "Tower"], ruins: ["Ruines", "Ruins"], boat: ["Bateau", "Boat"], village: ["Village", "Village"], road: ["Route", "Road"], river: ["Rivi\u00e8re", "River"], rail: ["Voie ferr\u00e9e", "Railway"], building: ["Immeuble", "Building"], school: ["\u00c9cole", "School"], hospital: ["H\u00f4pital", "Hospital"], station: ["Gare", "Station"], factory: ["Usine", "Factory"], airport: ["A\u00e9roport", "Airport"], planet: ["Plan\u00e8te", "Planet"], ringed: ["Plan\u00e8te \u00e0 anneaux", "Ringed planet"], moon: ["Lune", "Moon"], sun: ["\u00c9toile", "Star"], asteroids: ["Ast\u00e9ro\u00efdes", "Asteroids"], orbital: ["Station spatiale", "Space station"], dome: ["D\u00f4me habit\u00e9", "Habitat dome"], spire: ["Tour futuriste", "Future tower"], spaceport: ["Spatioport", "Spaceport"], ship: ["Vaisseau", "Spaceship"],
  hill: ["Colline", "Hill"], volcano: ["Volcan", "Volcano"], cliff: ["Falaise", "Cliff"], rock: ["Rochers", "Rocks"], cave: ["Grotte", "Cave"], palm: ["Palmier", "Palm tree"], cactus: ["Cactus", "Cactus"], monster: ["Monstre marin", "Sea monster"], temple: ["Temple", "Temple"], inn: ["Auberge", "Inn"], farm: ["Ferme", "Farm"], mill: ["Moulin", "Mill"], camp: ["Camp", "Camp"], harbor: ["Port", "Harbor"], lighthouse: ["Phare", "Lighthouse"], rampart: ["Rempart", "Rampart"], gate: ["Porte fortifi\u00e9e", "Gatehouse"], statue: ["Statue", "Statue"]
};
const NATURE: readonly WbStampKind[] = ["mountain", "hill", "volcano", "cliff", "rock", "cave", "tree", "palm", "cactus", "monster"];
const TODAY: readonly WbStampKind[] = ["building", "school", "hospital", "station", "factory", "airport"];
const PATHS: readonly WbTerrain[] = ["road", "river", "rail"];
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
const EMPTY: WbDrawing = { strokes: [], stamps: [] };
// Genres d elements poses par un outil.
function kindsOf(tool: Tool): readonly WbKind[] {
  if (tool === null || tool === "select" || tool === "eraser" || tool === "mask") return [];
  if (isTerrain(tool)) return ["strokes"];
  if (isStamp(tool)) return ["stamps"];
  if (isFloor(tool)) return ["floors"];
  if (isPiece(tool)) return ["items"];
  if (tool === "room") return ["floors", "walls"];
  return [tool === "text" ? "texts" : tool === "zone" ? "zones" : tool === "land" ? "lands" : "walls"];
}
const round = (value: number): number => Math.round(value * 10000) / 10000;
const unit = (value: number): number => round(Math.min(1, Math.max(0, value)));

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

interface Gesture { start: WbPoint; end: WbPoint; path: number[]; sels: WbSel[]; decor?: WbDecorKey; frame?: boolean; add?: boolean; hit?: WbSel | null }
const sameSpot = (g: Gesture): boolean => Math.abs(g.end.x - g.start.x) + Math.abs(g.end.y - g.start.y) < 0.004;

export function useWbDrawing({ drawing, ratio, blocked, locate, visible, save, say, title }: Options) {
  const [tool, setTool] = useState<Tool>(null);
  const [inside, setInsideState] = useState(false);
  const [size, setSize] = useState(1);
  // Orientation du prochain element pose, et essai en cours sur l element choisi.
  const [turn, setTurn] = useState(0);
  const [mirror, setMirror] = useState(false);
  const [trial, setTrial] = useState<number | null>(null);
  // Pinceau, semis, variante (null : au hasard), cote et masque.
  const [soft, setSoft] = useState(0);
  const [flow, setFlow] = useState(100);
  const [sowing, setSowing] = useState(false);
  const [spread, setSpread] = useState(30);
  const [gap, setGap] = useState(80);
  const [variant, setVariant] = useState<number | null>(null);
  const [dice, setDice] = useState(0);
  const [coast, setCoast] = useState<0 | 1 | 2>(1);
  const [reveal, setReveal] = useState(false);
  const [grid, setGrid] = useState(false);
  const [label, setLabel] = useState("");
  const [textSize, setTextSize] = useState(3);
  const [floorKind, setFloorKind] = useState<WbFloorKind>("wood");
  const [hover, setHover] = useState<WbPoint | null>(null);
  const [sel, setSel] = useState<readonly WbSel[]>([]);
  const [pending, setPending] = useState("");
  const [zoneName, setZoneName] = useState("");
  const [zoneColor, setZoneColor] = useState(0);
  const [gesture, setGestureState] = useState<Gesture | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const current: WbDrawing = drawing ?? EMPTY;
  const old = current.style === "parchment";
  const space = current.style === "space";
  // Calque en cours : null, chaque element va dans le calque de son genre.
  const [picked, setPicked] = useState<string | null>(null);
  const [fade, setFade] = useState<{ id: string; o: number } | null>(null);
  const layers = wbLayers(current);
  const onLayer = picked !== null && layers.some((layer) => layer.id === picked) ? picked : null;
  const area = isTerrain(tool) && !PATHS.includes(tool);
  const sow = isStamp(tool) && sowing;
  const free = isTerrain(tool) || tool === "land" || tool === "zone" || tool === "mask" || sow;
  const radius = spread / 200;
  const softness = soft > 0 ? { f: soft } : {};
  const closedId = tool === "mask" ? (onLayer !== null && !isWbLayerOpen(current, onLayer) ? onLayer : undefined) : kindsOf(tool).map((kind) => wbTargetLayer(current, kind, onLayer)).find((id) => !isWbLayerOpen(current, id));
  const shut = layers.find((layer) => layer.id === closedId) ?? null;
  const active = tool !== null && !blocked && shut === null && (tool !== "mask" || onLayer !== null);
  const chosen = tool === "select" ? sel.filter((entry) => isWbSelOpen(current, entry)) : [];
  const single = chosen.length === 1 ? chosen[0] ?? null : null;
  const spinners = chosen.filter(canSpinWb);
  const spinner: WbSpin | null = single && spinners.length === 1 ? (single.kind === "stamps" ? current.stamps[single.index] : current.items?.[single.index]) ?? null : null;

  const setGesture = (next: Gesture | null): void => {
    gestureRef.current = next;
    setGestureState(next);
  };
  const pick = (next: Tool): void => {
    setTool(tool === next ? null : next);
    if (isFloor(next)) setFloorKind(next); if (isStamp(next) !== isStamp(tool)) { setTurn(0); setMirror(false); }
    setSel([]);
    setTrial(null);
    setVariant(null);
  };
  const setInside = (next: boolean): void => {
    setInsideState(next);
    setTool(null);
    setSel([]);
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
    const next = change(g);
    return next && g.sels.length === 0 && !g.decor ? fileWb(current, next, onLayer) : next;
  };
  const change = (g: Gesture): WbDrawing | null => {
    if (g.decor) {
      const box = decorBoxes(current.decor, title, height)[g.decor];
      const dx = g.end.x - g.start.x;
      const dy = g.end.y - g.start.y;
      if (!box || Math.abs(dx) + Math.abs(dy) < 0.003) return null;
      return { ...current, decor: { ...current.decor, [g.decor]: { x: unit(box.x / 1000 + dx), y: unit(box.y / height + dy) } } };
    }
    if (g.frame) return null;
    if (g.sels.length > 0) {
      const from = onGrid(g.start);
      const to = onGrid(g.end);
      return from.x === to.x && from.y === to.y ? null : moveWb(current, g.sels, to.x - from.x, to.y - from.y);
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
      return big && lands.length < 200 ? { ...current, lands: lands.concat({ p: g.path, ...(coast !== 0 ? { e: coast } : {}) }) } : null;
    }
    if (tool === "zone") {
      const zones = current.zones ?? [];
      const xs = g.path.filter((_, n) => n % 2 === 0);
      const ys = g.path.filter((_, n) => n % 2 === 1);
      const big = g.path.length >= 6 && Math.max(...xs) - Math.min(...xs) > 0.03 && Math.max(...ys) - Math.min(...ys) > 0.03;
      const name = zoneName.trim().slice(0, 80);
      return big && zones.length < 200 ? { ...current, zones: zones.concat({ p: g.path, c: zoneColor, ...(name ? { n: name } : {}) }) } : null;
    }
    if (isTerrain(tool)) return current.strokes.length < 2000 ? { ...current, strokes: current.strokes.concat({ t: tool, w: BRUSH[size] ?? 0.05, p: g.path, ...(area ? softness : {}), ...(flow < 100 ? { o: flow } : {}) }) } : null;
    if (tool === "mask") {
      const mask = layers.find((layer) => layer.id === onLayer)?.m ?? [];
      if (onLayer === null || mask.length >= 500) return null;
      return changeWbLayer(current, onLayer, { m: mask.concat({ w: BRUSH[size] ?? 0.05, p: g.path, ...softness, ...(reveal ? { s: true as const } : {}) }), x: undefined });
    }
    if (isStamp(tool)) {
      const w = STAMP[size] ?? 0.05;
      const seeds = wbSow(g.path, { ratio, radius, gap: (w * gap) / 100, size: w, variants: WB_VARIANTS[tool] ?? 1 }).slice(0, 3000 - current.stamps.length);
      const stamps = seeds.map((seed) => {
 const v = variant ?? seed.v;
        return { ...makeWbSpin(turn, seed.m !== mirror), ...(v > 0 ? { v } : {}), k: tool, x: seed.x, y: seed.y, w: seed.w };
      });
      return stamps.length > 0 ? { ...current, stamps: current.stamps.concat(stamps) } : null;
    }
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
    setSel([]);
    save({ ...current, ...built });
  };

  const put = (next: WbDrawing): void => save(fileWb(current, next, onLayer));
  const finish = (): void => {
    const g = gestureRef.current;
    if (!g) return;
    setGesture(null);
    if (g.frame) {
      const hit = g.hit;
      if (!sameSpot(g)) {
 const found = wbSelsIn(current, rect(g.start, g.end), ratio);
        setSel(g.add ? chosen.concat(found.filter((entry) => !chosen.some((other) => sameWbSel(other, entry)))) : found);
      } else if (hit) setSel(chosen.some((entry) => sameWbSel(entry, hit)) ? chosen.filter((entry) => !sameWbSel(entry, hit)) : chosen.concat(hit));
      return;
    }
    // Simple clic sur un element du groupe : lui seul reste choisi.
    if (g.hit && sameSpot(g)) setSel([g.hit]);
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
               setSel([]);
        event.currentTarget.setPointerCapture(event.pointerId);
        setGesture({ start: point, end: point, path: [], sels: [], decor });
      } else if (tool === "eraser") {
        const found = wbHitAt(current, point.x, point.y, ratio);
        if (found) save(removeWb(current, [found]));
      } else if (tool === "text") {
        const texts = current.texts ?? [];
        const s = label.trim().slice(0, 80);
        if (s && texts.length < 1000) put({ ...current, texts: texts.concat({ ...spot, w: TEXT[textSize] ?? 0.034, s }) });
      } else if (isStamp(tool) && !sow) {
        if (current.stamps.length < 3000) put({ ...current, stamps: current.stamps.concat({ ...makeWbSpin(turn, mirror), ...(nextVariant > 0 ? { v: nextVariant } : {}), k: tool, ...spot, w: STAMP[size] ?? 0.05 }) });
 setDice(Math.floor(Math.random() * 60));
      } else if (isPiece(tool)) {
        const items = current.items ?? [];
        if (items.length < 3000) put({ ...current, items: items.concat({ k: tool, ...spot, w: PIECE[size] ?? 0.07, ...makeWbSpin(turn, mirror) }) });
      } else if (tool === "select") {
        // Un texte en cours de correction est garde avant de changer de selection.
        const field = document.activeElement;
        if (field instanceof HTMLInputElement && field.hasAttribute("data-edit-text")) field.blur();
        const found = wbHitAt(current, point.x, point.y, ratio);
        event.currentTarget.setPointerCapture(event.pointerId);
 // Majuscule, ou depart dans le vide : cadre de selection.
        if (event.shiftKey || !found) {
   if (!event.shiftKey) setSel([]);
   setGesture({ start: point, end: point, path: [], sels: [], frame: true, add: event.shiftKey, hit: event.shiftKey ? found : null });
          return;
 }
        const group = chosen.some((entry) => sameWbSel(entry, found)) ? chosen : [found];
        setSel(group);
 setGesture({ start: point, end: point, path: [], sels: [...group], hit: group.length > 1 ? found : null });
      } else {
        event.currentTarget.setPointerCapture(event.pointerId);
        const start = tool === "wall" ? snap(point) : free ? { x: round(point.x), y: round(point.y) } : spot;
        setGesture({ start, end: start, path: [start.x, start.y], sels: [] });
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>): void => {
      const point = active ? locate(event.clientX, event.clientY) : null;
      if (!point) return;
      setHover(point);
      const g = gestureRef.current;
      if (!g) return;
      if (g.sels.length > 0 || g.decor || g.frame) setGesture({ ...g, end: point });
      else if (tool === "wall") setGesture({ ...g, end: wallEnd(g.start, point) });
      else if (free) {
        const n = g.path.length;
        if (n < 4000 && Math.hypot(point.x - (g.path[n - 2] ?? 0), point.y - (g.path[n - 1] ?? 0)) >= 0.004) setGesture({ ...g, path: g.path.concat(round(point.x), round(point.y)) });
      } else setGesture({ ...g, end: onGrid(point) });
    },
    onPointerLeave: (): void => setHover(null),
    onPointerUp: finish,
    onPointerCancel: finish
  };

  const nextVariant = isStamp(tool) ? variant ?? dice % (WB_VARIANTS[tool] ?? 1) : 0;
  const chooseVariant = (v: number | null): void => {
    if (single?.kind !== "stamps") { setVariant(v); return; }
    save({ ...current, stamps: current.stamps.map((stamp, n) => {
      if (n !== single.index) return stamp;
      const next = { ...stamp };
      delete next.v;
      return v ? { ...next, v } : next;
    }) });
  };
  const chooseCoast = (level: 0 | 1 | 2): void => {
    setCoast(level);
    const some = chosen.filter((entry) => entry.kind === "lands").map((entry) => entry.index);
    if (some.length > 0) save({ ...current, lands: (current.lands ?? []).map((land, n) => {
      if (!some.includes(n)) return land;
      const next = { ...land };
      delete next.e;
      return level !== 0 ? { ...next, e: level } : next;
    }) });
  };
  // Tourne la selection, ou le prochain element a poser.
  const rotate = (degrees: number): void => {
    if (spinners.length > 0) save(spinWb(current, spinners, (angle, now) => ({ angle: angle + degrees, mirror: now })));
    else setTurn((turn + degrees + 360) % 360);
  };
  const flip = (): void => {
    if (spinners.length > 0) save(spinWb(current, spinners, (angle, now) => ({ angle, mirror: !now })));
    else setMirror(!mirror);
  };
  const commitTrial = (): void => {
    if (trial === null) return;
    if (spinner && trial !== wbAngle(spinner)) save(spinWb(current, spinners, (_, now) => ({ angle: trial, mirror: now })));
    setTrial(null);
  };
  const removeSelected = (): void => {
    if (chosen.length === 0) return;
    save(removeWb(current, chosen));
    setSel([]);
  };
  const duplicate = (): void => {
    const copy = chosen.length > 0 ? duplicateWb(current, chosen, ratio) : null;
    if (!copy) return;
    save(copy.drawing);
    setSel(copy.sels);
  };
  const resize = (k: number): void => {
    if (chosen.length > 0) save(scaleWb(current, chosen, k));
  };
  const editable = single && (single.kind === "texts" || single.kind === "zones") ? single : null;
  const edited = !editable ? "" : editable.kind === "texts" ? current.texts?.[editable.index]?.s ?? "" : current.zones?.[editable.index]?.n ?? "";
  const rewrite = (value: string): void => {
    const next = value.trim().slice(0, 80);
    if (!editable || next === edited) return;
    if (editable.kind === "texts") {
      if (next) save({ ...current, texts: (current.texts ?? []).map((s, n) => (n === editable.index ? { ...s, s: next } : s)) });
    } else save({ ...current, zones: (current.zones ?? []).map((s, n) => (n === editable.index ? { p: s.p, c: s.c, ...(s.l ? { l: s.l } : {}), ...(next ? { n: next } : {}) } : s)) });
  };
  const colorZone = (c: number): void => {
    setZoneColor(c);
    const some = chosen.filter((entry) => entry.kind === "zones").map((entry) => entry.index);
    if (some.length > 0) save({ ...current, zones: (current.zones ?? []).map((s, n) => (some.includes(n) ? { ...s, c } : s)) });
  };
  const swatches = (chosen: number): React.ReactElement => (
    <div className="wb-map-swatches">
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
      const turns = (key === "ArrowLeft" || key === "ArrowRight") && (isPiece(tool) || isStamp(tool) || spinners.length > 0);
      const some = chosen.length > 0;
      const letter = event.ctrlKey || event.metaKey ? key.toLowerCase() : "";
      if (turns) rotate((key === "ArrowRight" ? 1 : -1) * (event.shiftKey ? 15 : 90));
      else if ((key === "Delete" || key === "Backspace") && some) removeSelected();
      else if (letter === "d" && some) duplicate();
      else if (letter === "a" && tool === "select") setSel(allWbSels(current));
      else if ((key === "+" || key === "=") && some && !event.ctrlKey) resize(1.2);
      else if (key === "-" && some && !event.ctrlKey) resize(1 / 1.2);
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
  const section = (id: string, name: string, content: React.ReactNode): React.ReactElement => (<WbMapSection key={id} id={id} title={name}>{content}</WbMapSection>);
  const turner = spinners.length > 0
    ? <WbMapTurn angle={spinner ? trial ?? wbAngle(spinner) : null} mirror={spinner?.m === true} say={say} onPreview={setTrial} onCommit={commitTrial} onStep={rotate} onMirror={flip} />
    : <WbMapTurn angle={turn} mirror={mirror} say={say} onPreview={setTurn} onCommit={() => undefined} onStep={rotate} onMirror={flip} />;

  const thumb = (kind: WbStampKind, v = 0): React.ReactElement => (<svg className="wb-map-thumb" viewBox="-58 -58 116 116" aria-hidden="true">{wbStampShape(kind, old, v)}</svg>);
  const stampButton = (kind: WbStampKind): React.ReactElement => (
    <button key={kind} type="button" data-tool={kind} aria-pressed={tool === kind} title={say(...NAMES[kind])} className={"wb-map-btn wb-map-tile" + (tool === kind ? " is-active" : "")} onClick={() => pick(kind)}>
      {thumb(kind)}
      <span>{say(...NAMES[kind])}</span>
    </button>
  );
  const tiles = (kinds: readonly WbStampKind[]): React.ReactElement => (<div className="wb-map-tiles">{kinds.map(stampButton)}</div>);
  const choice = (name: string, options: readonly [string, string, boolean, () => void][]): React.ReactElement => (
    <div className="wb-map-row">
      {options.map(([id, text, on, run]) => (<button key={id} type="button" data-choice={name + "-" + id} aria-pressed={on} className={"wb-map-btn" + (on ? " is-active" : "")} onClick={run}>{text}</button>))}
    </div>
  );
  const coasts = (level: number): React.ReactElement => choice("coast", [["0", say("Lisse", "Smooth"), level === 0, () => chooseCoast(0)], ["1", say("Naturelle", "Natural"), level === 1, () => chooseCoast(1)], ["2", say("D\u00e9coup\u00e9e", "Jagged"), level === 2, () => chooseCoast(2)]]);
  const variants = (kind: WbStampKind, value: number | null, any: boolean): React.ReactElement | null => {
    const count = WB_VARIANTS[kind] ?? 1;
    if (count < 2) return null;
    return (
      <div className="wb-map-variants">
        {any && <button type="button" data-variant="any" aria-pressed={value === null} className={"wb-map-btn" + (value === null ? " is-active" : "")} title={say("Un dessin diff\u00e9rent \u00e0 chaque fois", "A different drawing each time")} onClick={() => chooseVariant(null)}>{say("Vari\u00e9", "Mixed")}</button>}
 {Array.from({ length: count }, (_, v) => (<button key={v} type="button" data-variant={v} aria-pressed={value === v} aria-label={say("Dessin ", "Drawing ") + String(v + 1)} className={"wb-map-btn" + (value === v ? " is-active" : "")} onClick={() => chooseVariant(v)}>{thumb(kind, v)}</button>))}
      </div>
    );
  };
  // Reglages de l outil en main, toujours visibles sous la liste des outils.
  const settings = isTerrain(tool) || isStamp(tool) || tool === "wall" || tool === "land" || isPiece(tool) || (tool === "mask" && onLayer !== null);
  const options = !settings ? null : (
    <div className="wb-map-options" data-options>
      <strong>{tool === "mask" ? say("Masque du calque", "Layer mask") : tool === "land" ? say("C\u00f4te", "Coast") : tool === "wall" ? say("Mur", "Wall") : isPiece(tool) ? say(...INTERIOR_NAMES[tool]) : isTerrain(tool) || isStamp(tool) ? say(...NAMES[tool]) : ""}</strong>
      {tool === "land" && coasts(coast)}
      {tool === "mask" && choice("mask", [["hide", say("Cacher", "Hide"), !reveal, () => setReveal(false)], ["show", say("R\u00e9v\u00e9ler", "Reveal"), reveal, () => setReveal(true)]])}
      {tool !== "land" && !isPiece(tool) && sizes(false)}
      {(area || tool === "mask") && <WbMapRange name="soft" label={say("Douceur", "Softness")} value={soft} min={0} max={100} step={5} onChange={setSoft} />}
      {isTerrain(tool) && <WbMapRange name="flow" label={say("Opacit\u00e9", "Opacity")} value={flow} min={10} max={100} step={5} onChange={setFlow} />}
      {isStamp(tool) && variants(tool, variant, true)}
      {isStamp(tool) && choice("sow", [["one", say("Un par un", "One by one"), !sowing, () => setSowing(false)], ["many", say("Semer", "Scatter"), sowing, () => setSowing(true)]])}
      {sow && <WbMapRange name="spread" label={say("Largeur", "Width")} value={spread} min={5} max={60} step={5} onChange={setSpread} />}
      {sow && <WbMapRange name="gap" label={say("Espacement", "Spacing")} value={gap} min={30} max={250} step={10} onChange={setGap} />}
      {(isStamp(tool) || isPiece(tool)) && turner}
    </div>
  );

  const homes = [...new Set(chosen.map((entry) => wbLayerOfSel(current, entry)))];
  const tools = (
    <>
      <div className="wb-map-row wb-map-section">
        <button type="button" aria-pressed={!inside} className={"wb-map-btn wb-map-outside" + (inside ? "" : " is-active")} onClick={() => setInside(false)}>{say("Ext\u00e9rieur", "Outdoor")}</button>
        <button type="button" aria-pressed={inside} className={"wb-map-btn wb-map-inside" + (inside ? " is-active" : "")} onClick={() => setInside(!inside)}>{say("Int\u00e9rieur", "Interior")}</button>
      </div>
      {section("style", say("Style de la carte", "Map style"), (
        <div className="wb-map-grid">
          <button type="button" data-style="color" aria-pressed={!old && !space} className={"wb-map-btn" + (old || space ? "" : " is-active")} onClick={() => { const next: WbDrawing = { ...current }; delete next.style; if (old || space) save(next); }}>{say("Couleurs", "Colors")}</button>
          <button type="button" data-style="parchment" aria-pressed={old} className={"wb-map-btn" + (old ? " is-active" : "")} onClick={() => { if (!old) save({ ...current, style: "parchment" }); }}>{say("Parchemin", "Parchment")}</button>
          <button type="button" data-style="space" aria-pressed={space} className={"wb-map-btn" + (space ? " is-active" : "")} onClick={() => { if (!space) save({ ...current, style: "space" }); }}>{say("Espace", "Space")}</button>
               </div>
      ))}
      {old && section("decor", say("D\u00e9corations", "Decorations"), (
        <div className="wb-map-grid">
   {(["title", "compass"] as const).map((key) => (<button key={key} type="button" data-decor={key} title={say("Afficher ou masquer. Avec Selection, glissez-le pour le deplacer.", "Show or hide. With Select, drag it to move it.")} aria-pressed={current.decor?.[key] !== false} className={"wb-map-btn" + (current.decor?.[key] === false ? "" : " is-active")} onClick={() => toggleDecor(key)}>{key === "title" ? say("Titre", "Title") : say("Boussole", "Compass")}</button>))}
        </div>
      ))}
      {section("tools", say("Outils", "Tools"), (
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
                 {tool === "text" && (
     <div className="wb-map-grid wb-map-text-sizes">
       {[say("Minuscule", "Tiny"), say("Tr\u00e8s petit", "Very small"), say("Petit", "Small"), say("Moyen", "Medium"), say("Grand", "Large")].map((text, index) => (
  <button key={text} type="button" data-text-size={index} aria-pressed={textSize === index} className={"wb-map-btn" + (textSize === index ? " is-active" : "")} onClick={() => setTextSize(index)}>{text}</button>
       ))}
            </div>
          )}
        </>
      ))}
      {chosen.length > 0 && section("selected", chosen.length === 1 ? say("\u00c9l\u00e9ment choisi", "Selected item") : String(chosen.length) + say(" \u00e9l\u00e9ments choisis", " selected items"), (
        <>
          <div className="wb-map-grid">
            <button type="button" data-resize="down" className="wb-map-btn" onClick={() => resize(1 / 1.2)}>{say("Plus petit", "Smaller")}</button>
            <button type="button" data-resize="up" className="wb-map-btn" onClick={() => resize(1.2)}>{say("Plus grand", "Bigger")}</button>
            <button type="button" className="wb-map-btn" onClick={duplicate}>{say("Dupliquer", "Duplicate")}</button>
            <button type="button" className="wb-map-btn" onClick={removeSelected}>{say("Supprimer", "Delete")}</button>
          </div>
   {spinners.length > 0 && turner}
   {single?.kind === "stamps" && current.stamps[single.index] && variants(current.stamps[single.index]?.k ?? "house", current.stamps[single.index]?.v ?? 0, false)}
   {single?.kind === "lands" && coasts(current.lands?.[single.index]?.e ?? 0)}
          {editable && (<input key={editable.kind + String(editable.index) + edited} type="text" className="wb-map-name-input" data-edit-text maxLength={80} aria-label={say("Modifier le texte", "Edit the text")} placeholder={say("Nom ou texte", "Name or text")} defaultValue={edited} onBlur={(event) => rewrite(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />)}
                        <label className="wb-map-to-layer">
     <span>{say("Calque", "Layer")}</span>
     <SearchSelect id="wbMapToLayer" ariaLabel={say("Calque de la s\u00e9lection", "Layer of the selection")} value={homes.length === 1 ? homes[0] ?? "" : ""} placeholder={say("Plusieurs", "Several")} options={layers.filter((layer) => layer.id !== "pins").map((layer) => ({ value: layer.id, label: wbLayerName(layer, say) }))} onChange={(id) => { if (id) save(sendWbTo(current, chosen, id)); }} />
   </label>
   {single?.kind === "zones" && swatches(current.zones?.[single.index]?.c ?? 0)}
        </>
      ))}
      {!inside && section("zones", say("Territoires", "Territories"), (
        <>
          <div className="wb-map-row">{button("zone", say("Entourer", "Outline"))}</div>
          {tool === "zone" && (<><input type="text" className="wb-map-name-input" data-zone-name maxLength={80} aria-label={say("Nom du territoire", "Territory name")} placeholder={say("Nom du territoire", "Territory name")} value={zoneName} onChange={(event) => setZoneName(event.target.value)} />{swatches(zoneColor)}</>)}
        </>
      ))}
      {!inside && section("land", say("Continent", "Continent"), (
        <div className="wb-map-row">
          {button("land", say("Tracer", "Draw"))}
          {(current.lands?.length ?? 0) > 0 && <button type="button" data-sea aria-pressed={!current.noSea} className={"wb-map-btn" + (current.noSea ? "" : " is-active")} onClick={() => save({ ...current, noSea: !current.noSea })}>{say("Mer autour", "Sea around")}</button>}
        </div>
      ))}
      {!inside && section("terrain", say("Terrains et chemins", "Terrains and paths"), <div className="wb-map-grid">{WB_TERRAINS.map((name) => button(name, say(...NAMES[name]), COLORS[name]))}</div>)}
      {!inside && section("nature", "Nature", tiles(NATURE))}
      {!inside && section("stamps", say("Lieux et b\u00e2timents", "Places and buildings"), tiles(WB_STAMPS.filter((name) => ![...SF_STAMPS, ...NATURE, ...TODAY].includes(name))))}
      {!inside && section("today", say("Monde moderne", "Modern world"), tiles(TODAY))}
      {!inside && section("sf", say("Science-fiction et espace", "Science fiction and space"), tiles(SF_STAMPS))}
      {inside && section("models", say("Mod\u00e8les tout pr\u00eats", "Templates"), (
        <div className="wb-map-grid">
          {WB_TEMPLATES.map((model) => (<button key={model.id} type="button" data-template={model.id} className={"wb-map-btn" + (pending === model.id + "|" + title ? " is-active" : "")} onClick={() => applyTemplate(model.id)}>{pending === model.id + "|" + title ? say("Cliquez encore : remplacer", "Click again: replace") : say(...model.name)}</button>))}
        </div>
      ))}
      {inside && section("floors", say("Sols", "Floors"), <div className="wb-map-grid">{WB_FLOORS.map((name) => button(name, say(...INTERIOR_NAMES[name]), FLOOR_COLORS[name]))}</div>)}
      {inside && section("items", say("Mobilier", "Furniture"), (
        <>
          <div className="wb-map-grid">{WB_FURNITURE.map((name) => button(name, say(...INTERIOR_NAMES[name])))}</div>
          <div className="wb-map-row"><button type="button" className="wb-map-btn wb-draw-turn" onClick={() => rotate(90)}>{say("Tourner", "Rotate") + " (" + String(turn) + "\u00b0)"}</button></div>
          {sizes(true)}
        </>
      ))}
    </>
  );

  const hint = tool === null ? say("Choisissez un outil \u00e0 gauche, ou glissez la carte pour vous d\u00e9placer. Ctrl + molette : zoom.", "Pick a tool on the left, or drag the map to move around. Ctrl + wheel: zoom.")
    : shut ? say("Le calque \u00ab " + wbLayerName(shut, say) + " \u00bb est masqu\u00e9 ou verrouill\u00e9 : rouvrez-le dans Calques pour dessiner dessus.", "The \"" + wbLayerName(shut, say) + "\" layer is hidden or locked: open it in Layers to draw on it.")
    : tool === "select" ? say("Glissez pour d\u00e9placer. Maj + clic ou Maj + glisser : choisir plusieurs \u00e9l\u00e9ments. Fl\u00e8ches \u2190 \u2192 : tourner. + et - : taille. Ctrl+D : dupliquer. Suppr : supprimer.", "Drag to move. Shift + click or Shift + drag: select several items. Left and right arrows: rotate. + and -: size. Ctrl+D: duplicate. Del: delete.")
    : tool === "mask" ? say("Peignez pour cacher ce calque \u00e0 cet endroit. \u00ab R\u00e9v\u00e9ler \u00bb le fait revenir : rien n\u2019est effac\u00e9.", "Paint to hide this layer there. \"Reveal\" brings it back: nothing is erased.")
    : sow ? say("Glissez pour semer. La largeur et l\u2019espacement se r\u00e8glent \u00e0 gauche. Ctrl+Z retire tout le semis.", "Drag to scatter. Width and spacing are set on the left. Ctrl+Z removes the whole stroke.")
    : tool === "zone" ? say("Choisissez un nom et une couleur, puis glissez pour entourer le territoire.", "Pick a name and a color, then drag around the territory.")
    : tool === "land" ? say("Glissez pour tracer le contour : il se referme tout seul au rel\u00e2chement.", "Drag to trace the outline: it closes by itself.")
    : tool === "eraser" ? say("L\u2019\u00e9l\u00e9ment entour\u00e9 sera retir\u00e9 au clic.", "The outlined element is removed on click.")
    : tool === "room" ? say("Glissez d\u2019un coin \u00e0 l\u2019autre : sol et quatre murs, avec le dernier sol choisi.", "Drag corner to corner: floor and four walls.")
    : isPiece(tool) ? say("Fl\u00e8ches \u2190 \u2192 : tourner avant de poser. Cliquez pour poser.", "Left and right arrows rotate. Click to place.")
    : isFloor(tool) ? say("Glissez d\u2019un coin \u00e0 l\u2019autre.", "Drag from corner to corner.")
    : say("Cliquez ou glissez sur la carte. Ctrl+Z pour annuler, \u00c9chap pour ranger l\u2019outil.", "Click or drag on the map. Ctrl+Z to undo, Esc to put the tool away.");

  const height = 1000 / ratio;
  const view = "0 0 1000 " + String(height);
  const draft = trial !== null && spinner ? spinWb(current, spinners, (_, now) => ({ angle: trial, mirror: now })) : (gesture && result(gesture)) || current;
  const shown = fade ? changeWbLayer(draft, fade.id, { o: fade.o }) : draft;
  const place = wbPlacer(height);
  const art = <WbMapArt drawing={shown} height={height} title={title} />;

  const ghost = active && hover && !gesture ? hover : null;
  const spot = ghost ? onGrid(ghost) : null;
  const doomed = tool === "eraser" && ghost ? wbHitAt(current, ghost.x, ghost.y, ratio) : null;
  const outlines = (doomed ? [doomed] : chosen).flatMap((entry) => wbBoxOf(shown, entry, ratio) ?? []);
  const frame = gesture?.frame && !sameSpot(gesture) ? rect(gesture.start, gesture.end) : null;
  const lines: React.ReactElement[] = [];
  if (grid) {
    const step = 1000 / GRID;
    for (let x = step; x < 1000; x += step) lines.push(<line key={"x" + String(x)} x1={x} y1={0} x2={x} y2={height} />);
    for (let y = step; y < height; y += step) lines.push(<line key={"y" + String(y)} x1={0} y1={y} x2={1000} y2={y} />);
  }
  const overlay = (
    <svg className="wb-draw-layer" viewBox={view} preserveAspectRatio="none" aria-hidden="true">
      {grid && <g stroke="#000000" strokeOpacity="0.18" strokeWidth="1">{lines}</g>}
      {ghost && spot && isPiece(tool) && <g className="wb-draw-ghost" data-turn={Math.floor(turn / 90)} transform={place(spot.x, spot.y, PIECE[size] ?? 0.07, makeWbSpin(turn, mirror))}>{pieceShape(tool)}</g>}
      {ghost && (sow || tool === "mask") && <circle className="wb-draw-frame" cx={ghost.x * 1000} cy={ghost.y * height} r={sow ? radius * 1000 : (BRUSH[size] ?? 0.05) * 500} />}
      {ghost && spot && isStamp(tool) && !sow && <g className="wb-draw-ghost" transform={place(spot.x, spot.y, STAMP[size] ?? 0.05, makeWbSpin(turn, mirror))}>{wbStampShape(tool, old, nextVariant)}</g>}
      {ghost && isTerrain(tool) && <circle className="wb-draw-ghost" cx={ghost.x * 1000} cy={ghost.y * height} r={(tool === "road" || tool === "river" || tool === "rail" ? 0.35 : 1) * (BRUSH[size] ?? 0.05) * 500} fill={COLORS[tool]} stroke="#000000" />}
      {spot && tool === "text" && label.trim() && <text className="wb-draw-ghost" x={spot.x * 1000} y={spot.y * height} textAnchor="middle" dominantBaseline="middle" fontSize={(TEXT[textSize] ?? 0.034) * 1000} fontWeight="700" fill="#2b2118">{label.trim()}</text>}
      {spot && (tool === "wall" || tool === "room" || tool === "land" || tool === "zone" || isFloor(tool)) && <circle cx={spot.x * 1000} cy={spot.y * height} r="5" fill="#e0533d" />}
      {frame && <rect className="wb-draw-frame" x={frame.x * 1000} y={frame.y * height} width={frame.w * 1000} height={frame.h * height} />}
      {outlines.map((outline, index) => (<rect key={index} className="wb-draw-selection" x={outline.x * 1000} y={outline.y * height} width={outline.w * 1000} height={outline.h * height} fill="none" stroke={tool === "eraser" ? "#e0533d" : "#3b82f6"} strokeWidth="2" strokeDasharray="8 5" vectorEffect="non-scaling-stroke" />))}
    </svg>
  );

  return { active, tool, handlers, tools, options, hint, art, overlay, setInside,
    layersPanel: <WbMapLayersPanel drawing={current} inside={inside} active={onLayer} onActive={(id) => { setPicked(id); if (tool === "mask" && id === null) setTool(null); }} masking={tool === "mask"} onMask={() => pick("mask")} onOpacity={setFade} save={save} say={say} />,
    pinsHidden: layers[0]?.h === true, pinsLocked: layers[0]?.k === true, clearSelection: () => { setSel([]); setPicked(null); } };
}
