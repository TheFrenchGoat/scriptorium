// Formes et couleurs des interieurs : sols et mobilier.
import React from "react";
import { WB_FLOORS, type WbFloorKind, type WbPieceKind } from "../../../shared/wb-interior";

export const FLOOR_COLORS: Record<WbFloorKind, string> = { wood: "#b98a56", stone: "#9b9ba1", tile: "#d9d2c3", rug: "#9c3f45" };
export const INTERIOR_NAMES: Record<WbFloorKind | WbPieceKind, [string, string]> = {
  wood: ["Parquet", "Wood"], stone: ["Pierre", "Stone"], tile: ["Carrelage", "Tiles"], rug: ["Tapis", "Rug"],
  door: ["Porte", "Door"], bed: ["Lit", "Bed"], table: ["Table", "Table"], chair: ["Chaise", "Chair"], chest: ["Coffre", "Chest"], stairs: ["Escalier", "Stairs"]
};

export function pieceShape(kind: WbPieceKind): React.ReactElement {
  const line = { stroke: "#3a2a1c", strokeWidth: 4 };
  if (kind === "door") return (<><rect x="-45" y="-9" width="90" height="18" fill="#8a5a2b" {...line} /><path d="M-45 9 A90 90 0 0 1 19 72" fill="none" stroke="#3a2a1c" strokeWidth="3" strokeDasharray="7 6" /></>);
  if (kind === "bed") return (<><rect x="-30" y="-48" width="60" height="96" rx="6" fill="#7c93b8" {...line} /><rect x="-22" y="-42" width="44" height="22" rx="6" fill="#f4f1ea" {...line} /></>);
  if (kind === "table") return <rect x="-45" y="-30" width="90" height="60" rx="8" fill="#a9743f" {...line} />;
  if (kind === "chair") return (<><rect x="-22" y="-18" width="44" height="40" rx="6" fill="#c08a52" {...line} /><rect x="-24" y="-30" width="48" height="12" rx="3" fill="#7a4f2a" {...line} /></>);
  if (kind === "chest") return (<><rect x="-35" y="-22" width="70" height="44" rx="6" fill="#8a5a2b" {...line} /><path d="M-35 -4 H35" {...line} /><rect x="-7" y="-10" width="14" height="14" fill="#d9b24a" {...line} /></>);
  return (<><rect x="-30" y="-48" width="60" height="96" fill="#cfc6b8" {...line} /><path d="M-30 -32 H30 M-30 -16 H30 M-30 0 H30 M-30 16 H30 M-30 32 H30" {...line} /></>);
}

export function FloorPatterns(): React.ReactElement {
  return (
    <defs>
      {WB_FLOORS.map((name) => (
        <pattern key={name} id={"wb-floor-" + name} width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="28" height="28" fill={FLOOR_COLORS[name]} />
          {name === "wood" && <path d="M0 0 H28 M0 14 H28 M9 0 V14 M22 14 V28" stroke="#6e4a27" strokeWidth="1.5" />}
          {name === "stone" && <path d="M0 0 H28 M0 16 H28 M14 0 V16 M4 16 V28" stroke="#6c6c74" strokeWidth="2" />}
          {name === "tile" && <path d="M0 0 H28 M0 0 V28" stroke="#9d9584" strokeWidth="3" />}
          {name === "rug" && <path d="M14 5 L23 14 L14 23 L5 14 Z" fill="none" stroke="#e0b96a" strokeWidth="2" />}
        </pattern>
      ))}
    </defs>
  );
}
