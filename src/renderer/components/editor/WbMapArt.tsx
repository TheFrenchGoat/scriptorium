// Rendu d une carte : fond, puis chaque calque du plus bas au plus haut.
import React, { memo, useId } from "react";
import type { WbDrawing, WbOwnStamp, WbPath, WbStampKind, WbTerrain, WbText } from "../../../shared/wb-draw";
import { wbAngle, type WbSpin } from "../../../shared/wb-draw-edit";
import { wbLinePath } from "../../../shared/wb-path";
import { wbCoast, wbRings } from "../../../shared/wb-map-look";
import { extraStamp, variantStamp } from "./WbMapStamps";
import { sameWbList, sameWbPart, splitWb, wbLayers } from "../../../shared/wb-layers";
import { FloorPatterns, pieceShape } from "./WbMapInterior";
import { OLD_FONT, ParchmentBackground, ParchmentDecor, ParchmentDefs, SepiaFilter, parchmentStamp, wbPoints } from "./WbMapParchment";
import { SF_STAMPS, SpaceBackground, sfStamp } from "./WbMapSpace";
import { WbMapRampart, WbMapStreets, WbMapTown } from "./WbMapTown";
import { wbRoads, type WbRoad } from "../../../shared/wb-town";
import { TerrainPatterns, shadow } from "./WbMapTextures";

export const WB_COLORS: Record<WbTerrain, string> = { sea: "#5b8fc9", grass: "#8fbf5f", forest: "#3f7d3a", sand: "#e3cc8a", snow: "#f4f6f8", road: "#a8835c", river: "#4f9bd9", rail: "#4a4a52" };
export const WB_ZONE_COLORS = ["#c0392b", "#2e6fbd", "#3b8c4a", "#d08a1e", "#7a4fa8", "#2b2b33"];
// Encres des textes et des lignes ; la premiere est celle du style.
export const WB_INKS = ["#2b2118", "#a8321f", "#2e6fbd", "#2f7d45", "#c98314", "#7a4fa8", "#6b3f1c", "#ffffff"];
// Polices presentes dans Windows : l image exportee ne peut pas en utiliser d autres.
export const WB_FONTS: readonly { fr: string; en: string; family: string | undefined }[] = [
  { fr: "Par d\u00e9faut", en: "Default", family: undefined },
  { fr: "Livre", en: "Book", family: "Georgia, serif" },
  { fr: "Ancienne", en: "Old", family: OLD_FONT },
  { fr: "Plume", en: "Script", family: "Segoe Script, Brush Script MT, cursive" },
  { fr: "Gabriola", en: "Gabriola", family: "Gabriola, Monotype Corsiva, cursive" },
  { fr: "Affiche", en: "Poster", family: "Impact, Arial Narrow, sans-serif" }
];
const MODERN: readonly WbStampKind[] = ["building", "school", "hospital", "station", "factory", "airport"];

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

// Image de l auteur, dans un carre de 100 sur 100.
export function ownShape(image: WbOwnStamp | undefined, id?: string): React.ReactElement {
  if (!image) return <rect x="-40" y="-40" width="80" height="80" fill="#ffffff" fillOpacity="0.4" stroke="#8a8a94" strokeWidth="4" strokeDasharray="10 8" />;
  const w = image.r >= 1 ? 100 : 100 * image.r;
  const h = image.r >= 1 ? 100 / image.r : 100;
  return <image id={id} href={image.d} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="none" />;
}

export function wbStampShape(kind: WbStampKind | "own", old: boolean, v = 0, image?: WbOwnStamp): React.ReactElement {
  if (kind === "own") return ownShape(image);
  const other = v > 0 ? variantStamp(kind, v, old) : extraStamp(kind, old);
  if (other) return other;
  if (SF_STAMPS.includes(kind)) return sfStamp(kind);
  if (MODERN.includes(kind)) return modernStamp(kind, old);
  return old ? parchmentStamp(kind) : stampShape(kind);
}

export const wbPlacer = (height: number) => (x: number, y: number, w: number, spin: WbSpin): string => "translate(" + String(x * 1000) + " " + String(y * height) + ") rotate(" + String(wbAngle(spin)) + ") scale(" + (spin.m ? String(-w * 10) + " " : "") + String(w * 10) + ")";

// Trait au bord net ou fondu.
function Brushed({ points, width, soft, stroke, className }: { points: string; width: number; soft: number; stroke: string; className?: string }): React.ReactElement {
  const rings = wbRings(width, soft);
  return (
    <>{rings.map((ring, n) => (
      <polyline key={n} className={n === rings.length - 1 ? className : undefined} points={points} fill="none" stroke={stroke} strokeWidth={ring.w} strokeOpacity={ring.a === 1 ? undefined : ring.a} strokeLinecap="round" strokeLinejoin="round" />
    ))}</>
  );
}

function useDomId(): string {
  return "wbt" + useId().replace(/[^a-zA-Z0-9]/g, "");
}

export const WbMapText = memo(function WbMapText({ text, height, old, className }: { text: WbText; height: number; old: boolean; className: string }): React.ReactElement {
  const id = useDomId();
  const x = text.x * 1000;
  const y = text.y * height;
  const size = text.w * 1000;
  const angle = wbAngle(text);
  const look = {
    className, fontSize: size, fontWeight: 700, textAnchor: "middle" as const, paintOrder: "stroke",
    fontStyle: old && !text.f ? "italic" : undefined,
    // En style : la regle generale de la page l emporte sur un simple attribut.
    style: { fontFamily: WB_FONTS[text.f ?? 0]?.family ?? (old ? OLD_FONT : undefined) },
    letterSpacing: text.g ? size * 0.3 : undefined,
    fill: text.c ? WB_INKS[text.c] : old ? "#5a1f12" : "#2b2118",
    stroke: text.c === 7 ? "#2b2118" : old ? "#ecdcb0" : "#ffffff",
    strokeWidth: text.w * 180
  };
  if (!text.b) return <text {...look} x={x} y={y} dominantBaseline="middle" transform={angle ? "rotate(" + String(angle) + " " + String(x) + " " + String(y) + ")" : undefined}>{text.s}</text>;
  const half = text.s.length * size * 0.42 * (text.g ? 1.45 : 1) + size;
  const rise = (text.b / 100) * half * 0.8;
  return (
    <g transform={"translate(" + String(x) + " " + String(y) + ") rotate(" + String(angle) + ")"}>
      <path id={id} d={"M" + String(-half) + " " + String(rise / 2 + size * 0.35) + " Q0 " + String(-rise * 1.5 + size * 0.35) + " " + String(half) + " " + String(rise / 2 + size * 0.35)} fill="none" />
      <text {...look}><textPath href={"#" + id} startOffset="50%">{text.s}</textPath></text>
    </g>
  );
});

// Traits, dans l unite de l epaisseur.
export function wbDashes(kind: WbPath["k"], width: number): string | undefined {
  const parts = kind === "dash" ? [2.6, 2.6] : kind === "dots" ? [0, 2.2] : kind === "border" ? [4, 2.4, 0, 2.4] : null;
  return parts?.map((part) => String(part * width)).join(" ");
}

export const WbMapLine = memo(function WbMapLine({ path, height, old }: { path: WbPath; height: number; old: boolean }): React.ReactElement {
  const id = useDomId();
  const width = path.w * 1000;
  const color = WB_INKS[path.c] ?? "#2b2118";
  const d = wbLinePath(path.p, height, path.s === true);
  const round = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const last = path.p.length - 2;
  // Le nom se lit toujours de gauche a droite.
  const flipped = (path.p[0] ?? 0) > (path.p[last] ?? 0);
  const back = path.p.flatMap((_, n) => (n % 2 === 0 ? [path.p[last - n] ?? 0, path.p[last - n + 1] ?? 0] : []));
  return (
    <g>
      <path className="wb-draw-path" d={d} {...round} stroke={color} strokeWidth={width} strokeDasharray={wbDashes(path.k, width)} />
      {path.k === "double" && <path d={d} {...round} stroke={path.c === 7 ? "#2b2118" : old ? "#ecdcb0" : "#ffffff"} strokeWidth={width * 0.45} />}
      {path.n && (
        <>
   <path id={id} d={flipped ? wbLinePath(back, height, path.s === true) : d} fill="none" />
   <text className="wb-draw-path-name" dy={-width / 2 - 5} fontSize="17" fontWeight="700" fontStyle={old ? "italic" : undefined} style={{ fontFamily: old ? OLD_FONT : undefined }} textAnchor="middle" fill={color} stroke={path.c === 7 ? "#2b2118" : old ? "#ecdcb0" : "#ffffff"} strokeWidth="3.5" paintOrder="stroke"><textPath href={"#" + id} startOffset="50%">{path.n}</textPath></text>
        </>
      )}
    </g>
  );
});

// Hauts-fonds et rivage autour des cotes naturelles : couleur, largeur, opacite.
const SHORE: readonly [string, number, number][] = [["#86b6e2", 62, 0.35], ["#a4cbec", 40, 0.5], ["#cbe4f4", 22, 0.75]];
const OLD_SHORE: readonly [string, number, number][] = [["#8a6a3a", 56, 0.45], ["#c9ac72", 53, 1], ["#7d5c30", 37, 0.65], ["#cdb179", 34, 1], ["#6b4a22", 20, 0.9], ["#d4b87e", 16.5, 1]];

const StampItem = memo(function StampItem({ stamp, height, old, known }: { stamp: WbDrawing["stamps"][number]; height: number; old: boolean; known: boolean }): React.ReactElement {
  return <g className="wb-draw-stamp" transform={wbPlacer(height)(stamp.x, stamp.y, stamp.w, stamp)}>{stamp.k !== "own" ? wbStampShape(stamp.k, old, stamp.v) : known ? <use href={"#wb-own-" + String(stamp.i)} /> : ownShape(undefined)}</g>;
});

const PieceItem = memo(function PieceItem({ item, height }: { item: NonNullable<WbDrawing["items"]>[number]; height: number }): React.ReactElement {
  return <g className="wb-draw-piece" transform={wbPlacer(height)(item.x, item.y, item.w, item)}>{pieceShape(item.k)}</g>;
});

const StrokeItem = memo(function StrokeItem({ stroke, height, old }: { stroke: WbDrawing["strokes"][number]; height: number; old: boolean }): React.ReactElement {
  const points = wbPoints(stroke.p, height);
  const soft = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
   const line = stroke.t === "rail"
     ? <>
         <path d={smooth(points)} fill="none" stroke={old ? "#4a2c12" : WB_COLORS.rail} strokeWidth={stroke.w * 350} strokeDasharray="3 9" />
         <path className="wb-draw-stroke" d={smooth(points)} {...soft} stroke={old ? "#4a2c12" : WB_COLORS.rail} strokeWidth={stroke.w * 110} />
       </>
     : stroke.t === "road" || stroke.t === "river"
     ? <>
         {old && stroke.t === "river" && <path d={smooth(points)} {...soft} stroke="#4a2c12" strokeWidth={stroke.w * 350 + 4} />}
         <path className="wb-draw-stroke" d={smooth(points)} {...soft} stroke={old ? (stroke.t === "road" ? "#6b3f1c" : "#c4a56c") : WB_COLORS[stroke.t]} strokeWidth={stroke.w * (old && stroke.t === "road" ? 130 : 350)} strokeDasharray={old && stroke.t === "road" ? "9 11" : undefined} />
       </>
     : <Brushed className="wb-draw-stroke" points={points.join(" ")} width={stroke.w * 1000} soft={stroke.f ?? 0} stroke={"url(#wb-terrain-" + stroke.t + ")"} />;
  return stroke.o === undefined ? line : <g opacity={stroke.o / 100}>{line}</g>;
});

interface LayerProps { own: readonly WbOwnStamp[]; roads: readonly WbRoad[]; part: WbDrawing; height: number; old: boolean; sea: boolean; water: boolean }

// Contenu d un calque : surfaces, traces, objets, puis textes. Un calque dont rien n a change n est pas repris.
const LayerContent = memo(LayerItems, (a, b) => a.height === b.height && a.old === b.old && a.sea === b.sea && a.water === b.water && a.own === b.own && a.roads === b.roads && sameWbPart(a.part, b.part));

// Continents : cotes et rivages, repris seulement si un continent change.
const LandsItem = memo(function LandsItem({ lands, height, old, sea, water }: { lands: NonNullable<WbDrawing["lands"]>; height: number; old: boolean; sea: boolean; water: boolean }): React.ReactElement {
  const shapes = lands.map((land) => (land.e ? wbCoast(land.p, height, land.e) : wbPoints(land.p, height)).join(" "));
  const wild = shapes.filter((_, n) => lands[n]?.e);
  const edge = (outline: string, key: string, color: string, width: number): React.ReactElement => (<polygon key={key} points={outline} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" />);
  return (
          <g className="wb-map-lands">
            {sea && <rect x="-20" y="-20" width="1040" height={height + 40} fill="url(#wb-terrain-sea)" opacity={old ? 0.75 : 1} />}
     {water && wild.length > 0 && (old ? OLD_SHORE : SHORE).map(([color, width, alpha]) => (<g key={width} className="wb-map-shore" opacity={alpha}>{wild.map((outline, n) => edge(outline, String(n), color, width))}</g>))}
     {(old ? [["#6b4a22", 24], ["#d9c088", 19], ["#4a2c12", 7]] : [["#e3cc8a", 16]]).map(([color, width]) => shapes.map((outline, n) => (lands[n]?.e ? null : edge(outline, String(width) + "-" + String(n), String(color), Number(width)))))}
     {wild.map((outline, n) => edge(outline, "shore" + String(n), old ? "#4a2c12" : "#e3cc8a", old ? 6 : 9))}
     {shapes.map((outline, n) => (<polygon key={n} className="wb-draw-land" points={outline} fill={old ? "#dfc78b" : "url(#wb-terrain-grass)"} />))}
          </g>
  );
}, (a, b) => a.height === b.height && a.old === b.old && a.sea === b.sea && a.water === b.water && sameWbList(a.lands, b.lands));

function LayerItems({ part, height, old, sea, water, own, roads }: LayerProps): React.ReactElement {
  const streetId = useDomId();
  const streets = (part.paths ?? []).filter((path) => path.k === "street");
  // Une mer au bord fondu ou transparente n a pas de cote a l encre.
  const hard = (entry: WbDrawing["strokes"][number]): boolean => entry.t === "sea" && !entry.f && !entry.o;
  const lands = part.lands ?? [];
  const coast = old ? part.strokes.findIndex(hard) : -1;
  const floors = part.floors ?? [];
  const items = part.items ?? [];
  return (
    <>
      {floors.length > 0 && <g filter={old ? "url(#wb-sepia-floors)" : undefined}>{floors.map((floor, index) => (
        <rect key={index} className="wb-draw-floor" x={floor.x * 1000} y={floor.y * height} width={floor.w * 1000} height={floor.h * height} fill={"url(#wb-floor-" + floor.k + ")"} />
      ))}</g>}
      {(lands.length > 0 || part.strokes.length > 0) && <g filter={old ? "url(#wb-rough)" : undefined}>
        {lands.length > 0 && <LandsItem lands={lands} height={height} old={old} sea={sea} water={water} />}
        {part.strokes.map((stroke, index) => {
   const soft = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
          // Les cotes sont tracees une seule fois, juste avant la premiere mer.
   const first = index === coast;
   return (
     <React.Fragment key={index}>
       {first && [["#6b4a22", 22], ["#d9c088", 18], ["#4a2c12", 7]].map(([color, extra]) => part.strokes.filter(hard).map((entry, n) => (
  <polyline key={String(extra) + "-" + String(n)} points={wbPoints(entry.p, height).join(" ")} {...soft} stroke={String(color)} strokeWidth={entry.w * 1000 + Number(extra)} />
       )))}
     <StrokeItem stroke={stroke} height={height} old={old} />
     </React.Fragment>
          );
        })}
      </g>}
      {(part.towns ?? []).map((town, index) => (<WbMapTown key={"town" + String(index)} town={town} roads={roads} height={height} old={old} />))}
      {streets.length > 0 && <WbMapStreets paths={streets} height={height} old={old} id={streetId} />}
      {(part.paths ?? []).map((path, index) => (path.k === "street" ? null : path.k === "wall" ? <WbMapRampart key={"path" + String(index)} path={path} roads={roads} height={height} old={old} /> : <WbMapLine key={"path" + String(index)} path={path} height={height} old={old} />))}
      {(part.zones ?? []).map((zone, index) => {
 const xs = zone.p.filter((_, n) => n % 2 === 0);
        const ys = zone.p.filter((_, n) => n % 2 === 1);
        const color = WB_ZONE_COLORS[zone.c] ?? "#c0392b";
        return (
   <g key={"zone" + String(index)}>
     <polygon className="wb-draw-zone" points={wbPoints(zone.p, height).join(" ")} fill={color} fillOpacity="0.24" stroke={color} strokeWidth="4" strokeDasharray="14 7" strokeLinejoin="round" />
     {zone.n && <text className="wb-draw-zone-name" x={(Math.min(...xs) + Math.max(...xs)) * 500} y={((Math.min(...ys) + Math.max(...ys)) / 2) * height} textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="700" style={{ fontFamily: old ? OLD_FONT : undefined }} fill={color} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth="5" paintOrder="stroke">{zone.n}</text>}
          </g>
        );
      })}
      {(part.walls ?? []).map((wall, index) => (
 <line key={"wall" + String(index)} className="wb-draw-wall" x1={wall.x1 * 1000} y1={wall.y1 * height} x2={wall.x2 * 1000} y2={wall.y2 * height} stroke="#3a2f28" strokeWidth={wall.w * 1000} strokeLinecap="square" />
      ))}
      {part.stamps.length > 0 && <g filter={old ? undefined : "url(#wb-shadow-stamps)"}>{part.stamps.map((stamp, index) => (<StampItem key={index} stamp={stamp} height={height} old={old} known={stamp.k === "own" && own.some((image) => image.id === stamp.i)} />))}</g>}
      {(part.texts ?? []).map((text, index) => (
        <WbMapText key={"text" + String(index)} className="wb-draw-text" text={text} height={height} old={old} />
      ))}
      {items.length > 0 && <g filter={old ? "url(#wb-sepia-items)" : "url(#wb-shadow-items)"}>{items.map((item, index) => (<PieceItem key={index} item={item} height={height} />))}</g>}
    </>
  );
}

const NO_ROADS: readonly WbRoad[] = [];

// Motifs, ombres et fond : ils ne dependent que du style.
const Backdrop = memo(function Backdrop({ height, old, space }: { height: number; old: boolean; space: boolean }): React.ReactElement {
  return (
    <>
      <FloorPatterns />
      {old ? <ParchmentDefs height={height} /> : <TerrainPatterns />}
      {old && <SepiaFilter id="wb-sepia-floors" height={height} />}
      {old && <SepiaFilter id="wb-sepia-items" height={height} />}
      {shadow("wb-shadow-stamps", height)}
      {shadow("wb-shadow-items", height)}
      {old && <ParchmentBackground height={height} />}
      {space && <SpaceBackground height={height} />}
    </>
  );
});

// Redessine seulement si le dessin change, et non a chaque mouvement de souris.
export const WbMapArt = memo(function WbMapArt({ drawing, height, title, own }: { own: readonly WbOwnStamp[]; drawing: WbDrawing; height: number; title: string }): React.ReactElement {
  const old = drawing.style === "parchment";
  const parts = splitWb(drawing);
  const roads = (drawing.towns?.length ?? 0) > 0 || drawing.paths?.some((path) => path.k === "wall") ? wbRoads(drawing, height) : NO_ROADS;
  // Chaque image n est ecrite qu une fois, meme posee cent fois.
  const used = own.filter((image) => drawing.stamps.some((stamp) => stamp.k === "own" && stamp.i === image.id));
  const layers = [...wbLayers(drawing)].reverse().filter((layer) => !layer.h && (parts[layer.id]?.count ?? 0) > 0);
  // La mer autour des continents est posee une fois, sous le plus bas d entre eux.
  const lowest = drawing.noSea ? null : layers.find((layer) => (parts[layer.id]?.drawing.lands ?? []).length > 0)?.id;
  return (
    <svg className="wb-draw-layer wb-draw-art" viewBox={"0 0 1000 " + String(height)} preserveAspectRatio="none" aria-hidden="true">
      <Backdrop height={height} old={old} space={drawing.style === "space"} />
      {used.length > 0 && <defs>{used.map((image) => (<React.Fragment key={image.id}>{ownShape(image, "wb-own-" + image.id)}</React.Fragment>))}</defs>}
      <defs>{layers.map((layer, n) => (layer.m && !layer.x ? (
        <mask key={layer.id} id={"wb-mask-" + String(n)} maskUnits="userSpaceOnUse" x="-20" y="-20" width="1040" height={height + 40}>
          <rect x="-20" y="-20" width="1040" height={height + 40} fill="#ffffff" />
   {layer.m.map((stroke, index) => (<Brushed key={index} points={wbPoints(stroke.p, height).join(" ")} width={stroke.w * 1000} soft={stroke.f ?? 0} stroke={stroke.s ? "#ffffff" : "#000000"} />))}
        </mask>
      ) : null))}</defs>
      {layers.map((layer, n) => (
        <g key={layer.id} mask={layer.m && !layer.x ? "url(#wb-mask-" + String(n) + ")" : undefined} data-art-layer={layer.id} opacity={layer.o === undefined ? undefined : layer.o / 100}>
          <LayerContent part={parts[layer.id]?.drawing ?? { strokes: [], stamps: [] }} height={height} old={old} own={own} roads={roads} sea={layer.id === lowest} water={!drawing.noSea} />
 </g>
      ))}
      {old && <ParchmentDecor height={height} title={title} decor={drawing.decor} />}
    </svg>
  );
});
