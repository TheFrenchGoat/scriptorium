// Rendu d une carte : fond, puis chaque calque du plus bas au plus haut.
import React, { memo } from "react";
import type { WbDrawing, WbStampKind, WbTerrain } from "../../../shared/wb-draw";
import { wbAngle, type WbSpin } from "../../../shared/wb-draw-edit";
import { wbCoast, wbRings } from "../../../shared/wb-map-look";
import { extraStamp, variantStamp } from "./WbMapStamps";
import { splitWb, wbLayers } from "../../../shared/wb-layers";
import { FloorPatterns, pieceShape } from "./WbMapInterior";
import { OLD_FONT, ParchmentBackground, ParchmentDecor, ParchmentDefs, SepiaFilter, parchmentStamp, wbPoints } from "./WbMapParchment";
import { SF_STAMPS, SpaceBackground, sfStamp } from "./WbMapSpace";
import { TerrainPatterns, shadow } from "./WbMapTextures";

export const WB_COLORS: Record<WbTerrain, string> = { sea: "#5b8fc9", grass: "#8fbf5f", forest: "#3f7d3a", sand: "#e3cc8a", snow: "#f4f6f8", road: "#a8835c", river: "#4f9bd9", rail: "#4a4a52" };
export const WB_ZONE_COLORS = ["#c0392b", "#2e6fbd", "#3b8c4a", "#d08a1e", "#7a4fa8", "#2b2b33"];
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

export function wbStampShape(kind: WbStampKind, old: boolean, v = 0): React.ReactElement {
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

// Hauts-fonds et rivage autour des cotes naturelles : couleur, largeur, opacite.
const SHORE: readonly [string, number, number][] = [["#86b6e2", 62, 0.35], ["#a4cbec", 40, 0.5], ["#cbe4f4", 22, 0.75]];
const OLD_SHORE: readonly [string, number, number][] = [["#8a6a3a", 56, 0.45], ["#c9ac72", 53, 1], ["#7d5c30", 37, 0.65], ["#cdb179", 34, 1], ["#6b4a22", 20, 0.9], ["#d4b87e", 16.5, 1]];

// Contenu d un calque : surfaces, traces, objets, puis textes.
function LayerContent({ part, height, old, sea, water }: { part: WbDrawing; height: number; old: boolean; sea: boolean; water: boolean }): React.ReactElement {
  const place = wbPlacer(height);
  // Une mer au bord fondu ou transparente n a pas de cote a l encre.
  const hard = (entry: WbDrawing["strokes"][number]): boolean => entry.t === "sea" && !entry.f && !entry.o;
  const lands = part.lands ?? [];
  const shapes = lands.map((land) => (land.e ? wbCoast(land.p, height, land.e) : wbPoints(land.p, height)).join(" "));
  const wild = shapes.filter((_, n) => lands[n]?.e);
  const edge = (outline: string, key: string, color: string, width: number): React.ReactElement => (<polygon key={key} points={outline} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" />);
  const floors = part.floors ?? [];
  const items = part.items ?? [];
  return (
    <>
      {floors.length > 0 && <g filter={old ? "url(#wb-sepia-floors)" : undefined}>{floors.map((floor, index) => (
        <rect key={index} className="wb-draw-floor" x={floor.x * 1000} y={floor.y * height} width={floor.w * 1000} height={floor.h * height} fill={"url(#wb-floor-" + floor.k + ")"} />
      ))}</g>}
      {(lands.length > 0 || part.strokes.length > 0) && <g filter={old ? "url(#wb-rough)" : undefined}>
        {lands.length > 0 && (
          <g className="wb-map-lands">
            {sea && <rect x="-20" y="-20" width="1040" height={height + 40} fill="url(#wb-terrain-sea)" opacity={old ? 0.75 : 1} />}
     {water && wild.length > 0 && (old ? OLD_SHORE : SHORE).map(([color, width, alpha]) => (<g key={width} className="wb-map-shore" opacity={alpha}>{wild.map((outline, n) => edge(outline, String(n), color, width))}</g>))}
     {(old ? [["#6b4a22", 24], ["#d9c088", 19], ["#4a2c12", 7]] : [["#e3cc8a", 16]]).map(([color, width]) => shapes.map((outline, n) => (lands[n]?.e ? null : edge(outline, String(width) + "-" + String(n), String(color), Number(width)))))}
     {wild.map((outline, n) => edge(outline, "shore" + String(n), old ? "#4a2c12" : "#e3cc8a", old ? 6 : 9))}
     {shapes.map((outline, n) => (<polygon key={n} className="wb-draw-land" points={outline} fill={old ? "#dfc78b" : "url(#wb-terrain-grass)"} />))}
          </g>
        )}
        {part.strokes.map((stroke, index) => {
          const points = wbPoints(stroke.p, height);
   const soft = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
          // Les cotes sont tracees une seule fois, juste avant la premiere mer.
   const coast = old && index === part.strokes.findIndex(hard);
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
   return (
     <React.Fragment key={index}>
       {coast && [["#6b4a22", 22], ["#d9c088", 18], ["#4a2c12", 7]].map(([color, extra]) => part.strokes.filter(hard).map((entry, n) => (
  <polyline key={String(extra) + "-" + String(n)} points={wbPoints(entry.p, height).join(" ")} {...soft} stroke={String(color)} strokeWidth={entry.w * 1000 + Number(extra)} />
       )))}
       {stroke.o === undefined ? line : <g opacity={stroke.o / 100}>{line}</g>}
     </React.Fragment>
          );
        })}
      </g>}
      {(part.zones ?? []).map((zone, index) => {
 const xs = zone.p.filter((_, n) => n % 2 === 0);
        const ys = zone.p.filter((_, n) => n % 2 === 1);
        const color = WB_ZONE_COLORS[zone.c] ?? "#c0392b";
        return (
   <g key={"zone" + String(index)}>
     <polygon className="wb-draw-zone" points={wbPoints(zone.p, height).join(" ")} fill={color} fillOpacity="0.24" stroke={color} strokeWidth="4" strokeDasharray="14 7" strokeLinejoin="round" />
     {zone.n && <text className="wb-draw-zone-name" x={(Math.min(...xs) + Math.max(...xs)) * 500} y={((Math.min(...ys) + Math.max(...ys)) / 2) * height} textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="700" fontFamily={old ? OLD_FONT : undefined} fill={color} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth="5" paintOrder="stroke">{zone.n}</text>}
          </g>
        );
      })}
      {(part.walls ?? []).map((wall, index) => (
 <line key={"wall" + String(index)} className="wb-draw-wall" x1={wall.x1 * 1000} y1={wall.y1 * height} x2={wall.x2 * 1000} y2={wall.y2 * height} stroke="#3a2f28" strokeWidth={wall.w * 1000} strokeLinecap="square" />
      ))}
      {part.stamps.length > 0 && <g filter={old ? undefined : "url(#wb-shadow-stamps)"}>{part.stamps.map((stamp, index) => (<g key={index} className="wb-draw-stamp" transform={place(stamp.x, stamp.y, stamp.w, stamp)}>{wbStampShape(stamp.k, old, stamp.v)}</g>))}</g>}
      {(part.texts ?? []).map((text, index) => (
        <text key={"text" + String(index)} className="wb-draw-text" x={text.x * 1000} y={text.y * height} textAnchor="middle" dominantBaseline="middle" fontSize={text.w * 1000} fontWeight="700" fontStyle={old ? "italic" : undefined} fontFamily={old ? OLD_FONT : undefined} fill={old ? "#5a1f12" : "#2b2118"} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth={text.w * 180} paintOrder="stroke">{text.s}</text>
      ))}
      {items.length > 0 && <g filter={old ? "url(#wb-sepia-items)" : "url(#wb-shadow-items)"}>{items.map((item, index) => (<g key={index} className="wb-draw-piece" transform={place(item.x, item.y, item.w, item)}>{pieceShape(item.k)}</g>))}</g>}
    </>
  );
}

// Redessine seulement si le dessin change, et non a chaque mouvement de souris.
export const WbMapArt = memo(function WbMapArt({ drawing, height, title }: { drawing: WbDrawing; height: number; title: string }): React.ReactElement {
  const old = drawing.style === "parchment";
  const parts = splitWb(drawing);
  const layers = [...wbLayers(drawing)].reverse().filter((layer) => !layer.h && (parts[layer.id]?.count ?? 0) > 0);
  // La mer autour des continents est posee une fois, sous le plus bas d entre eux.
  const lowest = drawing.noSea ? null : layers.find((layer) => (parts[layer.id]?.drawing.lands ?? []).length > 0)?.id;
  return (
    <svg className="wb-draw-layer wb-draw-art" viewBox={"0 0 1000 " + String(height)} preserveAspectRatio="none" aria-hidden="true">
      <FloorPatterns />
      {old ? <ParchmentDefs height={height} /> : <TerrainPatterns />}
      {old && <SepiaFilter id="wb-sepia-floors" height={height} />}
      {old && <SepiaFilter id="wb-sepia-items" height={height} />}
      {shadow("wb-shadow-stamps", height)}
      {shadow("wb-shadow-items", height)}
      {old && <ParchmentBackground height={height} />}
      {drawing.style === "space" && <SpaceBackground height={height} />}
      <defs>{layers.map((layer, n) => (layer.m && !layer.x ? (
        <mask key={layer.id} id={"wb-mask-" + String(n)} maskUnits="userSpaceOnUse" x="-20" y="-20" width="1040" height={height + 40}>
          <rect x="-20" y="-20" width="1040" height={height + 40} fill="#ffffff" />
   {layer.m.map((stroke, index) => (<Brushed key={index} points={wbPoints(stroke.p, height).join(" ")} width={stroke.w * 1000} soft={stroke.f ?? 0} stroke={stroke.s ? "#ffffff" : "#000000"} />))}
        </mask>
      ) : null))}</defs>
      {layers.map((layer, n) => (
        <g key={layer.id} mask={layer.m && !layer.x ? "url(#wb-mask-" + String(n) + ")" : undefined} data-art-layer={layer.id} opacity={layer.o === undefined ? undefined : layer.o / 100}>
          <LayerContent part={parts[layer.id]?.drawing ?? { strokes: [], stamps: [] }} height={height} old={old} sea={layer.id === lowest} water={!drawing.noSea} />
 </g>
      ))}
      {old && <ParchmentDecor height={height} title={title} decor={drawing.decor} />}
    </svg>
  );
});
