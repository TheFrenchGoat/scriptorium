// Morceaux du volet de la carte : rubriques repliables et orientation.
import React, { useState } from "react";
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

export function WbMapRange({ name, label, value, min, max, step, onChange, onCommit }: { name: string; label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; onCommit?: () => void }): React.ReactElement {
  return (
    <label className="wb-map-range">
      <span>{label}</span>
      <input type="range" data-range={name} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} onPointerUp={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
      <output>{String(value) + "%"}</output>
    </label>
  );
}

interface TurnProps {
  // Null quand plusieurs elements sont choisis : seuls les boutons restent.
  angle: number | null;
  // Null : pas de miroir (un texte a l envers ne se lit plus).
  mirror: boolean | null;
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
        {mirror !== null && <button type="button" data-mirror aria-pressed={mirror} className={"wb-map-btn" + (mirror ? " is-active" : "")} onClick={onMirror}>{say("Miroir", "Mirror")}</button>}
      </div>
    </div>
  );
}
