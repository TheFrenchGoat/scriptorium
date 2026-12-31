// Rendu des villes : quartiers, rues et remparts, vus de dessus.
import React, { memo } from "react";
import type { WbPath, WbTown } from "../../../shared/wb-draw";
import { wbLinePath } from "../../../shared/wb-path";
import { wbCorners, wbGates, wbHouses, type WbRoad } from "../../../shared/wb-town";
import { OLD_FONT } from "./WbMapParchment";

const ROOFS: readonly (readonly string[])[] = [["#b5654a", "#a4553c", "#c27a52"], ["#6f7f93", "#7f8fa3", "#5f6f84"], ["#c9ccd2", "#b4b8c0", "#dcdee3"]];
const OLD_ROOFS: readonly (readonly string[])[] = [["#b98a55", "#a87a48", "#c79a63"], ["#94703f", "#a5804b", "#866237"], ["#d8bd82", "#c9ad72", "#e3cb95"]];
const GROUND = ["#cdb690", "#b9c39a", "#a9adb5"];
const text = (value: number): string => String(Math.round(value * 10) / 10);

// Toutes les maisons d une teinte tiennent dans un seul trace : une grande ville reste legere.
export const WbMapTown = memo(function WbMapTown({ town, roads, height, old }: { town: WbTown; roads: readonly WbRoad[]; height: number; old: boolean }): React.ReactElement {
  const houses = wbHouses(town, roads, height);
  const tones = ["", "", ""];
  let half = "";
  let ridge = "";
  let shade = "";
  for (const house of houses) {
    const corners = wbCorners(house);
    const shape = (points: readonly [number, number][], move = 0): string => "M" + points.map(([x, y]) => text(x + move) + " " + text(y + move)).join("L") + "Z";
    tones[house.t] = (tones[house.t] ?? "") + shape(corners);
    shade += shape(corners, 1.6);
    if (town.k === 2) continue;
    const [a, b, c, d] = corners;
    if (!a || !b || !c || !d) continue;
    const from: [number, number] = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2];
    const to: [number, number] = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    half += shape([from, to, c, d]);
    ridge += "M" + text(from[0]) + " " + text(from[1]) + "L" + text(to[0]) + " " + text(to[1]);
  }
  const roofs = (old ? OLD_ROOFS : ROOFS)[town.k] ?? [];
  const ink = old ? "#4a2c12" : town.k === 2 ? "#5d626c" : "#4a2a1e";
  const outline = town.p.map((value, n) => text(value * (n % 2 === 0 ? 1000 : height))).join(" ");
  return (
    <g className="wb-draw-town" data-houses={houses.length}>
      <polygon points={outline} fill={old ? "#c9a968" : GROUND[town.k]} fillOpacity="0.4" strokeLinejoin="round" stroke={old ? "#c9a968" : GROUND[town.k]} strokeOpacity="0.4" strokeWidth="6" />
      <path d={shade} fill="#1c120a" fillOpacity="0.28" />
      {tones.map((d, n) => (d ? <path key={n} d={d} fill={roofs[n]} stroke={ink} strokeWidth="0.9" strokeLinejoin="round" /> : null))}
      {half && <path d={half} fill="#1c120a" fillOpacity="0.17" />}
      {ridge && <path d={ridge} fill="none" stroke={ink} strokeWidth="0.7" />}
    </g>
  );
});

// Les bords de toutes les rues d abord, puis les chaussees : les carrefours sont ouverts.
export function WbMapStreets({ paths, height, old, id }: { paths: readonly WbPath[]; height: number; old: boolean; id: string }): React.ReactElement {
  const shapes = paths.map((path) => wbLinePath(path.p, height, path.s === true));
  const round = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      {paths.map((path, n) => (<path key={"a" + String(n)} d={shapes[n]} {...round} stroke={old ? "#4a2c12" : "#8b7d6b"} strokeWidth={path.w * 1000 + 2.4} />))}
      {paths.map((path, n) => (<path key={"b" + String(n)} className="wb-draw-path wb-draw-street" d={shapes[n]} {...round} stroke={old ? "#eddcae" : "#efe6d2"} strokeWidth={path.w * 1000} />))}
      {paths.map((path, n) => {
        if (!path.n) return null;
        const last = path.p.length - 2;
        const flipped = (path.p[0] ?? 0) > (path.p[last] ?? 0);
        const back = path.p.flatMap((_, i) => (i % 2 === 0 ? [path.p[last - i] ?? 0, path.p[last - i + 1] ?? 0] : []));
 const size = Math.max(8, path.w * 780);
 return (
          <g key={"c" + String(n)}>
     <path id={id + String(n)} d={flipped ? wbLinePath(back, height, path.s === true) : shapes[n]} fill="none" />
     <text className="wb-draw-path-name" dy={size * 0.33} fontSize={size} fontWeight="700" style={{ fontFamily: old ? OLD_FONT : undefined }} textAnchor="middle" fill={old ? "#4a2c12" : "#4d4032"} stroke={old ? "#eddcae" : "#efe6d2"} strokeWidth="2" paintOrder="stroke"><textPath href={"#" + id + String(n)} startOffset="50%">{path.n}</textPath></text>
          </g>
        );
      })}
    </g>
  );
}

// Rempart : une tour a chaque point, une porte a chaque rue.
export const WbMapRampart = memo(function WbMapRampart({ path, roads, height, old }: { path: WbPath; roads: readonly WbRoad[]; height: number; old: boolean }): React.ReactElement {
  const width = path.w * 1000;
  const d = wbLinePath(path.p, height, path.s === true);
  const ink = old ? "#4a2c12" : "#4b4b55";
  const stone = old ? "#e0c990" : "#c3c3ca";
  const dark = old ? "#a5844c" : "#92929d";
  const join = { fill: "none", strokeLinejoin: "round" as const };
  const last = path.p.length - 2;
  const loop = path.p[0] === path.p[last] && path.p[1] === path.p[last + 1];
  const towers = path.p.flatMap((x, n) => (n % 2 === 0 && !(loop && n === last) ? [{ x: x * 1000, y: (path.p[n + 1] ?? 0) * height }] : []));
  return (
    <g>
      <path className="wb-draw-path wb-draw-rampart" d={d} {...join} stroke={ink} strokeWidth={width + 2.6} />
      <path d={d} {...join} stroke={stone} strokeWidth={width} />
      <path d={d} {...join} stroke={dark} strokeWidth={width} strokeDasharray={"1 " + String(width * 0.75)} />
      {towers.map((tower, n) => (
        <g key={n} className="wb-draw-tower">
          <circle cx={tower.x} cy={tower.y} r={width * 1.05} fill={stone} stroke={ink} strokeWidth="1.6" />
   <circle cx={tower.x} cy={tower.y} r={width * 0.55} fill={dark} stroke={ink} strokeWidth="0.8" />
        </g>
      ))}
      {wbGates(path, roads, height).map((gate, n) => (
        <g key={n} className="wb-draw-gate" transform={"translate(" + text(gate.x) + " " + text(gate.y) + ") rotate(" + text((gate.a * 180) / Math.PI) + ")"}>
   <rect x={-gate.w / 2} y={-width * 0.75} width={gate.w} height={width * 1.5} fill={old ? "#7b5426" : "#7d5a38"} stroke={ink} strokeWidth="1.2" />
   {[-1, 1].map((side) => (<rect key={side} x={side * (gate.w / 2 + width * 0.35) - width * 0.65} y={-width} width={width * 1.3} height={width * 2} fill={stone} stroke={ink} strokeWidth="1.5" />))}
        </g>
      ))}
      {path.n && <text className="wb-draw-path-name" x={(Math.min(...towers.map((t) => t.x)) + Math.max(...towers.map((t) => t.x))) / 2} y={Math.min(...towers.map((t) => t.y)) - width * 1.05 - 7} fontSize="17" fontWeight="700" fontStyle={old ? "italic" : undefined} style={{ fontFamily: old ? OLD_FONT : undefined }} textAnchor="middle" fill={old ? "#5a1f12" : "#2b2118"} stroke={old ? "#ecdcb0" : "#ffffff"} strokeWidth="3.5" paintOrder="stroke">{path.n}</text>}
    </g>
  );
});
