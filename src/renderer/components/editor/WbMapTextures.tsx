// Textures des terrains et ombres des objets des cartes.
import React from "react";

export function TerrainPatterns(): React.ReactElement {
  const tile = (name: string, color: string, size: number, content: React.ReactNode): React.ReactElement => (
    <pattern id={"wb-terrain-" + name} width={size} height={size} patternUnits="userSpaceOnUse">
      <rect width={size} height={size} fill={color} />
      {content}
    </pattern>
  );
  return (
    <defs>
      {tile("sea", "#5b8fc9", 40, <path d="M2 12 Q8 6 14 12 T26 12 M20 32 Q26 26 32 32 T44 32" fill="none" stroke="#a9cbec" strokeWidth="2" />)}
      {tile("grass", "#8fbf5f", 26, <path d="M5 12 L7 6 L9 12 M17 23 L19 17 L21 23" fill="none" stroke="#5f8f3a" strokeWidth="1.5" />)}
      {tile("forest", "#2c5a2c", 64, forestCrowns())}
      {tile("sand", "#e3cc8a", 18, <><circle cx="4" cy="5" r="1.3" fill="#b99b55" /><circle cx="13" cy="13" r="1.3" fill="#b99b55" /><circle cx="14" cy="3" r="1" fill="#f3e3b0" /></>)}
      {tile("snow", "#f4f6f8", 30, <path d="M7 5 V11 M4 8 H10 M21 19 V25 M18 22 H24" stroke="#b9cbdc" strokeWidth="1.2" />)}
    </defs>
  );
}

export function shadow(id: string, height: number): React.ReactElement {
  return (
    <defs>
      <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height={height}>
        <feDropShadow dx="3" dy="4" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.45" />
      </filter>
    </defs>
  );
}

// Cimes vues du dessus, repetees sur les bords pour un motif sans raccord.
function forestCrowns(): React.ReactNode {
  const crowns: [number, number, number, string][] = [
    [10, 12, 11, "#3f7d3a"], [31, 8, 9, "#4f8f42"], [52, 14, 12, "#356b33"],
    [21, 29, 12, "#356b33"], [43, 31, 10, "#478a3e"], [63, 36, 9, "#3f7d3a"],
    [9, 47, 10, "#4f8f42"], [31, 51, 11, "#3f7d3a"], [52, 53, 12, "#4a8540"]
  ];
  return crowns.map(([x, y, r, color], index) => (
    <g key={index}>
      {[-64, 0, 64].map((dx) => [-64, 0, 64].map((dy) => (
        <g key={String(dx) + "/" + String(dy)} transform={"translate(" + String(x + dx) + " " + String(y + dy) + ")"}>
          <circle cx="2" cy="3" r={r} fill="#1c3a1e" opacity="0.7" />
          <circle r={r} fill={color} stroke="#24492a" strokeWidth="1" />
          <circle cx={-r * 0.25} cy={-r * 0.3} r={r * 0.5} fill="#74ad5c" opacity="0.55" />
          <circle cx={-r * 0.35} cy={-r * 0.4} r={r * 0.2} fill="#a6cf85" opacity="0.7" />
        </g>
      )))}
    </g>
  ));
}
