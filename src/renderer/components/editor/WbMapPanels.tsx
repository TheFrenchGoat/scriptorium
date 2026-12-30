// Morceaux du volet de la carte : rubriques repliables, calques et orientation.
import React, { useState } from "react";
import { WB_LAYERS, type WbDrawing, type WbLayerKey } from "../../../shared/wb-draw";
import { toggleWbLayer } from "../../../shared/wb-draw-edit";
import { Icon } from "../common/Icon";

type Say = (fr: string, en: string) => string;

const FOLDED = "scriptorium-map-folded";

function readFolded(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FOLDED) ?? "[]");
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

// Rubrique du volet ; son etat replie est garde d une fois sur l autre.
export function WbMapSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }): React.ReactElement {
  const [open, setOpen] = useState(() => !readFolded().includes(id));
  const toggle = (): void => {
    const others = readFolded().filter((entry) => entry !== id);
    try {
      localStorage.setItem(FOLDED, JSON.stringify(open ? others.concat(id) : others));
    } catch {
      // Sans stockage, la rubrique se replie quand meme pour cette fois.
    }
    setOpen(!open);
  };
  return (
    <div className="wb-map-section" data-section={id}>
      <button type="button" className="wb-map-label wb-map-fold" aria-expanded={open} onClick={toggle}>
        <span>{title}</span>
 <Icon name={open ? "chevronDown" : "chevronRight"} size={12} />
      </button>
      {open && children}
    </div>
  );
}

export const WB_LAYER_NAMES: Record<WbLayerKey, [string, string]> = {
  pins: ["Fiches", "Sheets"],
  texts: ["Textes", "Texts"],
  interior: ["Murs et int\u00e9rieurs", "Walls and interiors"],
  stamps: ["Tampons", "Stamps"],
  zones: ["Territoires", "Territories"],
  terrain: ["Terrains", "Terrains"]
};

export function WbMapLayers({ drawing, save, say }: { drawing: WbDrawing; save: (next: WbDrawing) => void; say: Say }): React.ReactElement {
  return (
    <>
    <p className="wb-map-help">{say("L\u2019\u0153il cache une partie de la carte. Le cadenas la prot\u00e8ge : on la voit, mais on ne peut plus la modifier. Rien n\u2019est effac\u00e9.", "The eye hides a part of the map. The padlock protects it: still visible, but it can no longer be changed. Nothing is erased.")}</p>
    <ul className="wb-map-layers">
      {WB_LAYERS.map((key) => {
        const name = say(...WB_LAYER_NAMES[key]);
        const hidden = (drawing.hidden ?? []).includes(key);
        const locked = (drawing.locked ?? []).includes(key);
        const see = (hidden ? say("Afficher : ", "Show: ") : say("Masquer : ", "Hide: ")) + name;
        const hold = (locked ? say("D\u00e9verrouiller : ", "Unlock: ") : say("Verrouiller : ", "Lock: ")) + name;
        return (
   <li key={key} className={hidden ? "is-hidden" : ""} data-layer={key}>
            <span>{name}</span>
     <button type="button" data-layer-hide aria-pressed={hidden} title={see} aria-label={see} className={hidden ? "is-on" : ""} onClick={() => save(toggleWbLayer(drawing, "hidden", key))}><Icon name={hidden ? "eyeOff" : "eye"} size={15} /></button>
     <button type="button" data-layer-lock aria-pressed={locked} title={hold} aria-label={hold} className={locked ? "is-on" : ""} onClick={() => save(toggleWbLayer(drawing, "locked", key))}><Icon name={locked ? "lock" : "unlock"} size={15} /></button>
          </li>
        );
      })}
    </ul>
    </>
  );
}

interface TurnProps {
  // Null quand plusieurs elements sont choisis : seuls les boutons restent.
  angle: number | null;
  mirror: boolean;
  say: Say;
  onPreview: (angle: number) => void;
  onCommit: () => void;
  onStep: (degrees: number) => void;
  onMirror: () => void;
}

export function WbMapTurn({ angle, mirror, say, onPreview, onCommit, onStep, onMirror }: TurnProps): React.ReactElement {
  return (
    <div className="wb-map-turn">
      {angle !== null && (
        <label className="wb-map-range">
          <span>{say("Rotation", "Rotation")}</span>
   <input type="range" data-angle min={0} max={359} step={1} value={angle} onChange={(event) => onPreview(Number(event.target.value))} onPointerUp={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
          <output>{String(angle) + "\u00b0"}</output>
        </label>
      )}
      <div className="wb-map-row">
        <button type="button" data-turn-step="-15" className="wb-map-btn" title={say("Tourner de 15\u00b0 vers la gauche", "Rotate 15\u00b0 left")} onClick={() => onStep(-15)}>{"-15\u00b0"}</button>
 <button type="button" data-turn-step="15" className="wb-map-btn" title={say("Tourner de 15\u00b0 vers la droite", "Rotate 15\u00b0 right")} onClick={() => onStep(15)}>{"+15\u00b0"}</button>
        <button type="button" data-mirror aria-pressed={mirror} className={"wb-map-btn" + (mirror ? " is-active" : "")} onClick={onMirror}>{say("Miroir", "Mirror")}</button>
      </div>
    </div>
  );
}
