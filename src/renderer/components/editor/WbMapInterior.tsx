// Formes et couleurs des interieurs : sols et mobilier.
import React from "react";
import { WB_FLOORS, type WbFloorKind, type WbPieceKind } from "../../../shared/wb-interior";

export const FLOOR_COLORS: Record<WbFloorKind, string> = { wood: "#b98a56", stone: "#9b9ba1", tile: "#d9d2c3", rug: "#9c3f45", metal: "#7f8a99" };
export const INTERIOR_NAMES: Record<WbFloorKind | WbPieceKind, [string, string]> = {
  wood: ["Parquet", "Wood"], stone: ["Pierre", "Stone"], tile: ["Carrelage", "Tiles"], rug: ["Tapis", "Rug"], metal: ["M\u00e9tal", "Metal"],
  door: ["Porte", "Door"], bed: ["Lit", "Bed"], table: ["Table", "Table"], chair: ["Chaise", "Chair"], chest: ["Coffre", "Chest"], stairs: ["Escalier", "Stairs"], window: ["Fen\u00eatre", "Window"], fireplace: ["Chemin\u00e9e", "Fireplace"], wardrobe: ["Armoire", "Wardrobe"], bookshelf: ["Biblioth\u00e8que", "Bookshelf"], barrel: ["Tonneau", "Barrel"], bathtub: ["Baignoire", "Bathtub"], sofa: ["Canap\u00e9", "Sofa"], kitchen: ["Cuisine", "Kitchen"], computer: ["Ordinateur", "Computer"], tv: ["T\u00e9l\u00e9vision", "Television"], shower: ["Douche", "Shower"], toilet: ["Toilettes", "Toilet"], console: ["Console", "Console"], pilot: ["Si\u00e8ge de pilote", "Pilot seat"], cryo: ["Capsule de sommeil", "Sleep pod"]
};

export function pieceShape(kind: WbPieceKind): React.ReactElement {
  const line = { stroke: "#3a2a1c", strokeWidth: 4 };
  if (kind === "window") return (<><rect x="-45" y="-9" width="90" height="18" fill="#bfe3f5" {...line} /><path d="M0 -9 V9" {...line} /></>);
  if (kind === "fireplace") return (<><rect x="-45" y="-25" width="90" height="50" fill="#8d8d92" {...line} /><rect x="-28" y="-8" width="56" height="33" fill="#2b2118" /><path d="M-13 23 Q-10 4 0 -3 Q12 8 13 23 Z" fill="#f08a2c" /></>);
  if (kind === "wardrobe") return (<><rect x="-45" y="-24" width="90" height="48" fill="#8a5a2b" {...line} /><path d="M0 -24 V24" {...line} /><circle cx="-8" cy="0" r="4" fill="#d9b24a" /><circle cx="8" cy="0" r="4" fill="#d9b24a" /></>);
  if (kind === "bookshelf") return (<><rect x="-48" y="-20" width="96" height="40" fill="#7a4f2a" {...line} /><path d="M-36 -13 V13 M-22 -13 V13" stroke="#b5433d" strokeWidth="9" /><path d="M-6 -13 V13 M22 -13 V13" stroke="#3f6fa8" strokeWidth="9" /><path d="M8 -13 V13 M36 -13 V13" stroke="#4f8a4a" strokeWidth="9" /></>);
  if (kind === "barrel") return (<><circle r="34" fill="#9a6a38" {...line} /><circle r="23" fill="none" {...line} /><path d="M-23 0 H23" {...line} /></>);
  if (kind === "bathtub") return (<><rect x="-30" y="-48" width="60" height="96" rx="26" fill="#f4f1ea" {...line} /><rect x="-20" y="-36" width="40" height="72" rx="18" fill="#9fd0ea" /></>);
  if (kind === "sofa") return (<><rect x="-48" y="-28" width="96" height="56" rx="10" fill="#6f8f72" {...line} /><rect x="-48" y="-28" width="96" height="18" rx="6" fill="#557258" {...line} /><path d="M-32 -10 V28 M32 -10 V28 M0 -10 V28" {...line} /></>);
  if (kind === "kitchen") return (<><rect x="-50" y="-18" width="100" height="36" fill="#cfc6b8" {...line} /><circle cx="-34" cy="0" r="9" fill="#2b2b33" /><circle cx="-12" cy="0" r="9" fill="#2b2b33" /><rect x="12" y="-11" width="28" height="22" rx="5" fill="#9fd0ea" {...line} /></>);
  if (kind === "computer") return (<><rect x="-45" y="-28" width="90" height="56" rx="4" fill="#a9743f" {...line} /><rect x="-24" y="-20" width="48" height="12" fill="#2b2b33" {...line} /><rect x="-20" y="3" width="40" height="14" rx="3" fill="#d9d9de" {...line} /></>);
  if (kind === "tv") return (<><rect x="-30" y="0" width="60" height="18" fill="#8a5a2b" {...line} /><rect x="-46" y="-12" width="92" height="14" rx="3" fill="#2b2b33" {...line} /></>);
  if (kind === "shower") return (<><rect x="-40" y="-40" width="80" height="80" rx="6" fill="#d9eef8" {...line} /><path d="M-40 -40 L40 40 M40 -40 L-40 40" stroke="#7aaac4" strokeWidth="3" /><circle r="8" fill="#8d8d92" {...line} /></>);
  if (kind === "toilet") return (<><rect x="-26" y="-46" width="52" height="22" rx="5" fill="#f4f1ea" {...line} /><ellipse cx="0" cy="10" rx="24" ry="33" fill="#f4f1ea" {...line} /><ellipse cx="0" cy="12" rx="13" ry="20" fill="#9fd0ea" /></>);
  if (kind === "console") return (<><path d="M-48 18 L-38 -20 H38 L48 18 Z" fill="#4a5568" {...line} /><rect x="-28" y="-14" width="56" height="17" fill="#35d0e0" {...line} /><circle cx="-30" cy="10" r="4" fill="#e0533d" /><circle cx="-16" cy="10" r="4" fill="#f0c23c" /><circle cx="30" cy="10" r="4" fill="#4fd07a" /></>);
  if (kind === "pilot") return (<><rect x="-28" y="-20" width="56" height="48" rx="14" fill="#5a6b8c" {...line} /><rect x="-24" y="18" width="48" height="20" rx="8" fill="#384766" {...line} /><path d="M-38 -12 V20 M38 -12 V20" stroke="#384766" strokeWidth="10" /></>);
  if (kind === "cryo") return (<><rect x="-28" y="-48" width="56" height="96" rx="28" fill="#c9d3df" {...line} /><rect x="-18" y="-36" width="36" height="60" rx="18" fill="#7fe0ee" {...line} /><circle cx="0" cy="36" r="5" fill="#4fd07a" /></>);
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
          {name === "metal" && <path d="M0 0 H28 M0 0 V28 M5 5 h1 M22 5 h1 M5 22 h1 M22 22 h1" stroke="#4d5766" strokeWidth="2" />}
          {name === "rug" && <path d="M14 5 L23 14 L14 23 L5 14 Z" fill="none" stroke="#e0b96a" strokeWidth="2" />}
        </pattern>
      ))}
    </defs>
  );
}
