// Science-fiction : fond etoile et tampons de l espace.
import React from "react";
import type { WbStampKind } from "../../../shared/wb-draw";

export const SF_STAMPS: readonly WbStampKind[] = ["planet", "ringed", "moon", "sun", "asteroids", "orbital", "dome", "spire", "spaceport", "ship"];

export function SpaceBackground({ height }: { height: number }): React.ReactElement {
  // Positions calculees : le ciel reste identique a chaque affichage.
  const stars = Array.from({ length: 280 }, (_, i) => ({ x: (i * 379.7 + 53) % 1000, y: (((i * i * 97.3 + i * 211.9) % 1000) / 1000) * height, r: i % 29 === 0 ? 2.4 : i % 7 === 0 ? 1.5 : 0.8 }));
  return (
    <g className="wb-map-space">
      <defs>
        <radialGradient id="wb-nebula">
          <stop offset="0%" stopColor="#6b3fa0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#6b3fa0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1000" height={height} fill="#0b1026" />
      <ellipse cx="280" cy={height * 0.35} rx="330" ry={height * 0.3} fill="url(#wb-nebula)" />
      <ellipse cx="760" cy={height * 0.72} rx="260" ry={height * 0.24} fill="url(#wb-nebula)" />
      {stars.map((star, i) => (<circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#ffffff" opacity={i % 3 === 0 ? 0.55 : 0.9} />))}
    </g>
  );
}

export function sfStamp(kind: WbStampKind): React.ReactElement {
  const line = { stroke: "#1f2638", strokeWidth: 3 };
  if (kind === "planet") return (<><circle r="44" fill="#3f86c9" {...line} /><path d="M-30 -20 Q-8 -36 8 -20 Q0 -4 -18 -2 Z M6 8 Q30 2 34 18 Q18 38 6 28 Z" fill="#5fae63" /></>);
  if (kind === "ringed") return (<><circle r="30" fill="#d9a15a" {...line} /><path d="M-27 -8 H27 M-28 10 H28" stroke="#b9783a" strokeWidth="6" /><ellipse rx="49" ry="13" fill="none" stroke="#e8d6a8" strokeWidth="6" transform="rotate(-18)" /></>);
  if (kind === "moon") return (<><circle r="32" fill="#c7c9d1" {...line} /><circle cx="-10" cy="-10" r="8" fill="#9a9daa" /><circle cx="12" cy="8" r="11" fill="#9a9daa" /><circle cx="-8" cy="17" r="4" fill="#9a9daa" /></>);
  if (kind === "sun") return (<><circle r="48" fill="#f6a623" opacity="0.35" /><circle r="34" fill="#ffd84a" stroke="#e0871e" strokeWidth="5" /></>);
  if (kind === "asteroids") return (<path d="M-40 -10 l12 -16 l18 6 l2 18 l-18 8 Z M8 -34 l16 -4 l10 14 l-12 10 l-14 -6 Z M4 14 l20 -8 l20 12 l-8 20 l-24 2 Z M-30 26 l10 -6 l8 10 l-10 10 Z" fill="#8b7f74" {...line} />);
  if (kind === "orbital") return (<><circle r="28" fill="none" stroke="#c9d3df" strokeWidth="9" /><path d="M-48 0 H48 M0 -28 V28" stroke="#c9d3df" strokeWidth="5" /><circle r="11" fill="#7fe0ee" {...line} /><rect x="-50" y="-14" width="14" height="28" fill="#3f6fa8" {...line} /><rect x="36" y="-14" width="14" height="28" fill="#3f6fa8" {...line} /></>);
  if (kind === "dome") return (<><path d="M-46 30 A46 56 0 0 1 46 30 Z" fill="#a9e4f0" {...line} /><path d="M-24 30 V6 H-10 V30 M2 30 V-8 H18 V30" fill="#5a6b8c" {...line} /><path d="M-50 34 H50" stroke="#1f2638" strokeWidth="8" /></>);
  if (kind === "spire") return (<><path d="M-18 42 L-8 -20 L0 -48 L8 -20 L18 42 Z" fill="#c9d3df" {...line} /><ellipse cx="0" cy="-12" rx="24" ry="7" fill="#7fe0ee" {...line} /><path d="M0 2 V34" stroke="#35a7c0" strokeWidth="5" /></>);
  if (kind === "spaceport") return (<><circle r="46" fill="#7f8a99" {...line} /><circle r="33" fill="none" stroke="#f0c23c" strokeWidth="4" strokeDasharray="10 7" /><path d="M0 -26 L12 8 L24 20 L6 16 L0 24 L-6 16 L-24 20 L-12 8 Z" fill="#f4f1ea" {...line} /></>);
  return (<><path d="M0 -48 Q18 -24 16 6 L40 30 V38 L12 28 H-12 L-40 38 V30 L-16 6 Q-18 -24 0 -48 Z" fill="#c9d3df" {...line} /><circle cx="0" cy="-16" r="9" fill="#35d0e0" {...line} /><path d="M-9 30 L0 48 L9 30 Z" fill="#f08a2c" /></>);
}
