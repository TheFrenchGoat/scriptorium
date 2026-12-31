// Style parchemin des cartes : papier vieilli, encre brune, cadre et rose des vents.
import React from "react";
import type { WbDecor, WbStampKind } from "../../../shared/wb-draw";

const INK = "#4a2c12";
const PAPER = "#e6d09a";
export const OLD_FONT = "Palatino Linotype, Book Antiqua, Palatino, serif";

export function wbPoints(p: readonly number[], height: number): string[] {
  const points: string[] = [];
  for (let n = 0; n < p.length; n += 2) points.push(String((p[n] ?? 0) * 1000) + "," + String((p[n + 1] ?? 0) * height));
  if (points.length === 1) points.push(String((p[0] ?? 0) * 1000 + 0.1) + "," + String((p[1] ?? 0) * height));
  return points;
}

export function SepiaFilter({ id, height }: { id: string; height: number }): React.ReactElement {
  return (
    <defs>
      <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height={height} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.36 0.50 0.12 0 0.04  0.29 0.45 0.10 0 0.01  0.19 0.31 0.08 0 0  0 0 0 1 0" />
      </filter>
    </defs>
  );
}

export function ParchmentBackground({ height }: { height: number }): React.ReactElement {
  return (
    <g className="wb-map-paper">
      <defs>
        <filter id="wb-stains" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height={height}>
          <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves="5" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.26  0 0 0 0 0.07  0 0 0 2.2 -0.9" />
        </filter>
        <radialGradient id="wb-burnt" cx="50%" cy="50%" r="72%">
          <stop offset="55%" stopColor="#5a3208" stopOpacity="0" />
          <stop offset="100%" stopColor="#3b1f05" stopOpacity="0.65" />
        </radialGradient>
      </defs>
      <rect width="1000" height={height} fill="#dcbd7c" opacity="0.7" />
      <rect width="1000" height={height} filter="url(#wb-stains)" />
      <rect width="1000" height={height} fill="url(#wb-burnt)" />
    </g>
  );
}

export function ParchmentDefs({ height }: { height: number }): React.ReactElement {
  const tile = (name: string, color: string, size: number, content: React.ReactNode): React.ReactElement => (
    <pattern id={"wb-terrain-" + name} width={size} height={size} patternUnits="userSpaceOnUse">
      <rect width={size} height={size} fill={color} />
      {content}
    </pattern>
  );
  const trees: [number, number][] = [[7, 9], [19, 7], [31, 10], [13, 19], [25, 20], [37, 21], [6, 30], [19, 31], [31, 32]];
  return (
    <defs>
      {tile("sea", "#c4a56c", 36, <path d="M3 10 q5 -5 10 0 t10 0 M18 28 q4 -4 8 0 t8 0" fill="none" stroke="#7d5c30" strokeWidth="1.1" />)}
      {tile("grass", "#dcc388", 30, <path d="M6 13 L8 7 L10 13 M20 26 L22 21 L24 26" fill="none" stroke="#7a5a2c" strokeWidth="1" />)}
      {tile("forest", "#cbae72", 42, trees.map(([x, y]) => (
        <g key={String(x) + "/" + String(y)} stroke={INK} strokeWidth="1">
          <path d={"M" + String(x) + " " + String(y + 3) + " v5"} />
          <circle cx={x} cy={y} r="5" fill="#b4975a" />
          <path d={"M" + String(x + 1) + " " + String(y + 3) + " q4 -1 3 -5"} fill="none" />
        </g>
      )))}
      {tile("sand", "#e8d29a", 16, <><circle cx="4" cy="4" r="0.9" fill={INK} /><circle cx="12" cy="11" r="0.9" fill={INK} /></>)}
      {tile("snow", "#f0e4c2", 28, <path d="M5 9 l6 -4 M17 23 l6 -4" stroke="#9a8560" strokeWidth="0.9" />)}
      <filter id="wb-rough" filterUnits="userSpaceOnUse" x="-30" y="-30" width="1060" height={height + 60}>
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="16" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  );
}

export function parchmentStamp(kind: WbStampKind): React.ReactElement {
  const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const thin = { stroke: INK, strokeWidth: 1.8, fill: "none", strokeLinecap: "round" as const };
  if (kind === "mountain") return (<><path d="M-55 34 L-32 2 L-22 -8 L-8 -40 L6 -16 L16 -24 L32 6 L55 34" fill={PAPER} {...line} /><path d="M-8 -40 L-2 -12 L-10 4 L2 34 L30 34 L18 10 L20 -4 L6 -16 Z" fill="#a5844c" /><path d="M2 -10 l14 16 M2 2 l18 22 M6 18 l14 15 M16 -14 l12 20 M28 12 l14 18 M-30 10 l-8 14 M-22 8 l-6 18 M-8 -18 l-10 18" {...thin} /></>);
  if (kind === "tree") return (<><path d="M0 14 V40 M-10 40 H10" {...line} /><path d="M-26 6 q-14 -16 4 -24 q0 -22 22 -18 q24 -4 22 18 q18 10 2 24 q-4 16 -24 10 q-22 8 -26 -10 Z" fill="#b99c5f" {...line} /><path d="M4 8 q18 2 18 -18 M-4 -2 q10 4 14 -6" {...thin} /></>);
  if (kind === "house") return (<><path d="M-28 36 V-2 H28 V36 Z" fill={PAPER} {...line} /><path d="M-38 0 L0 -32 L38 0 Z" fill="#8d4a2a" {...line} /><path d="M-7 36 V16 H7 V36" {...thin} /></>);
  if (kind === "castle") return (<><path d="M-42 40 V-28 H-32 V-18 H-24 V-28 H-16 V4 H-10 V-12 L0 -42 L10 -12 V4 H16 V-28 H24 V-18 H32 V-28 H42 V40 Z" fill={PAPER} {...line} /><path d="M-10 40 V22 q10 -12 20 0 V40" fill={INK} /><path d="M24 -6 V36 M32 -6 V36 M0 -42 v-10 l14 4 l-14 5" {...thin} /></>);
  if (kind === "bridge") return (<><path d="M-52 22 V-6 Q0 -34 52 -6 V22 H34 Q22 0 10 22 H-10 Q-22 0 -34 22 Z" fill={PAPER} {...line} /><path d="M-52 -16 Q0 -44 52 -16" {...thin} /></>);
  if (kind === "tower") return (<><path d="M-18 40 L-14 -18 H-24 V-36 H-14 V-28 H-5 V-36 H5 V-28 H14 V-36 H24 V-18 H14 L18 40 Z" fill={PAPER} {...line} /><path d="M4 -16 L10 38 M9 -16 L14 36 M-6 -4 v10" {...thin} /></>);
  if (kind === "ruins") return (<><path d="M-40 36 V-18 L-34 -28 L-30 -16 L-24 -22 V36 M-6 36 V2 L2 8 L8 -2 V36 M24 36 V-10 L32 -2 L40 -14 V36" fill={PAPER} {...line} /><path d="M-50 38 H50 M-18 32 h8 M14 30 h6" {...line} /></>);
  if (kind === "boat") return (<><path d="M-46 8 Q0 44 46 4 L30 26 Q0 40 -30 26 Z" fill="#a5844c" {...line} /><path d="M0 20 V-42" {...line} /><path d="M3 -38 Q40 -20 28 8 L3 6 Z M-3 -30 Q-32 -10 -24 8 L-3 8 Z" fill={PAPER} {...line} /><path d="M-52 36 q8 -6 16 0 M30 36 q8 -6 16 0" {...thin} /></>);
  return (<><path d="M-46 10 V-8 H-20 V10 Z M14 2 V-16 H42 V2 Z M-16 40 V20 H14 V40 Z" fill={PAPER} {...line} /><path d="M-52 -7 L-33 -30 L-14 -7 Z M8 -15 L28 -38 L48 -15 Z M-22 21 L-1 -4 L20 21 Z" fill="#8d4a2a" {...line} /></>);
}

// Position du titre et de la boussole (centre, en unites du dessin). Null : masque.
export function decorBoxes(decor: WbDecor | undefined, title: string, height: number) {
  const width = Math.min(360, Math.max(170, title.length * 17 + 60));
  const c = decor?.compass;
  const t = decor?.title;
  return {
    compass: c === false ? null : { x: c ? c.x * 1000 : 920, y: c ? c.y * height : 92, w: 104, h: 112 },
    title: t === false ? null : { x: t ? t.x * 1000 : 34 + width / 2, y: t ? t.y * height : height - 63, w: width, h: 58 }
  };
}

export function ParchmentDecor({ height, title, decor }: { height: number; title: string; decor: WbDecor | undefined }): React.ReactElement {
  const boxes = decorBoxes(decor, title, height);
  const width = Math.min(360, Math.max(170, title.length * 17 + 60));
  const spikes = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g className="wb-map-frame" style={{ fontFamily: OLD_FONT }}>
      <rect x="6" y="6" width="988" height={Math.max(0, height - 12)} fill="none" stroke={INK} strokeWidth="6" />
      <rect x="16" y="16" width="968" height={Math.max(0, height - 32)} fill="none" stroke={INK} strokeWidth="1.5" />
      {boxes.compass && (
        <g className="wb-map-compass" transform={"translate(" + String(boxes.compass.x) + " " + String(boxes.compass.y) + ")"}>
          <circle r="34" fill="none" stroke={INK} strokeWidth="2" />
          <circle r="27" fill="none" stroke={INK} strokeWidth="0.8" />
          {spikes.map((angle) => (<path key={angle} transform={"rotate(" + String(angle) + ")"} d={angle % 90 === 0 ? "M0 -48 L8 -9 L0 0 L-8 -9 Z" : "M0 -30 L5 -7 L0 0 L-5 -7 Z"} fill={angle % 90 === 0 ? "#7a2e14" : PAPER} stroke={INK} strokeWidth="1.2" />))}
          <text y="-54" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK}>N</text>
        </g>
      )}
      {boxes.title && (
        <g className="wb-map-title-box" transform={"translate(" + String(boxes.title.x - width / 2) + " " + String(boxes.title.y - 29) + ")"}>
          <path d={"M0 6 Q14 0 14 29 Q14 58 0 52 M" + String(width) + " 6 Q" + String(width - 14) + " 0 " + String(width - 14) + " 29 Q" + String(width - 14) + " 58 " + String(width) + " 52"} fill="none" stroke={INK} strokeWidth="3" />
          <rect x="7" y="4" width={width - 14} height="50" fill={PAPER} stroke={INK} strokeWidth="2.5" />
          <text className="wb-map-title" x={width / 2} y="31" textAnchor="middle" dominantBaseline="middle" fontSize="27" fontStyle="italic" fontWeight="700" fill="#5a1f12">{title.length > 20 ? title.slice(0, 19) + "." : title}</text>
        </g>
      )}
    </g>
  );
}
