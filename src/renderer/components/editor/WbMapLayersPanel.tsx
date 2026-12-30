// Panneau des calques, a droite de la carte.
import React, { useRef, useState } from "react";
import type { WbDrawing, WbLayer } from "../../../shared/wb-draw";
import { WB_MAX_LAYERS, addWbLayer, changeWbLayer, copyWbLayer, dropWbLayer, moveWbLayer, splitWb, wbLayers } from "../../../shared/wb-layers";
import { useDialogs } from "../common/Dialogs";
import { Icon } from "../common/Icon";

type Say = (fr: string, en: string) => string;

const NAMES: Record<string, [string, string]> = {
  pins: ["Fiches", "Sheets"],
  items: ["Mobilier", "Furniture"],
  texts: ["Textes", "Texts"],
  stamps: ["Tampons", "Stamps"],
  walls: ["Murs", "Walls"],
  zones: ["Territoires", "Territories"],
  terrain: ["Terrains", "Terrains"],
  floors: ["Sols", "Floors"]
};
const INDOOR = ["items", "walls", "floors"];
const CLOSED = "scriptorium-map-layers-closed";

export function wbLayerName(layer: WbLayer, say: Say): string {
  return layer.n ?? say(...(NAMES[layer.id] ?? ["Calque", "Layer"]));
}

function readClosed(): boolean {
  try {
    return localStorage.getItem(CLOSED) === "1";
  } catch {
    return false;
  }
}

interface Props {
  drawing: WbDrawing;
  inside: boolean;
  // Null : chaque element va dans le calque de son genre.
  active: string | null;
  onActive: (id: string | null) => void;
  masking: boolean;
  onMask: () => void;
  onOpacity: (trial: { id: string; o: number } | null) => void;
  save: (next: WbDrawing) => void;
  say: Say;
}

export function WbMapLayersPanel({ drawing, inside, active, onActive, masking, onMask, onOpacity, save, say }: Props): React.ReactElement {
  const { showConfirm } = useDialogs();
  const [closed, setClosed] = useState(readClosed);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [trial, setTrial] = useState<number | null>(null);
  const [drag, setDragState] = useState<{ id: string; over: string | null; below: boolean } | null>(null);
  const dragRef = useRef(drag);
  const cancelled = useRef(false);
  const setDrag = (next: typeof drag): void => { dragRef.current = next; setDragState(next); };
  const fold = (value: boolean): void => {
    setClosed(value);
    try {
      localStorage.setItem(CLOSED, value ? "1" : "0");
    } catch {
      // Sans stockage, le choix vaut pour cette fois.
    }
  };
  const title = say("Calques", "Layers");
  if (closed) {
    return (
      <aside className="wb-map-layers-panel is-closed">
 <button type="button" className="wb-map-icon-btn" data-layers-open title={say("Ouvrir les calques", "Open layers")} aria-label={say("Ouvrir les calques", "Open layers")} onClick={() => fold(false)}><Icon name="layers" size={18} /></button>
      </aside>
    );
  }

  const parts = splitWb(drawing);
  const layers = wbLayers(drawing);
  const isEmpty = (id: string): boolean => (parts[id]?.count ?? 0) === 0;
  const rows = layers.filter((layer) => inside || !INDOOR.includes(layer.id) || !isEmpty(layer.id) || layer.id === active);
  const movable = rows.filter((layer) => layer.id !== "pins");

  const add = (): void => {
    const next = addWbLayer(drawing, say("Calque ", "Layer ") + String(layers.filter((layer) => !NAMES[layer.id]).length + 1), active);
    if (!next) return;
    save(next.drawing);
    onActive(next.id);
    setRenaming(next.id);
  };
  const copy = (layer: WbLayer): void => {
    const next = copyWbLayer(drawing, layer.id, (wbLayerName(layer, say) + say(" (copie)", " (copy)")).slice(0, 40));
    if (!next) return;
    save(next.drawing);
    onActive(next.id);
  };
  const drop = async (layer: WbLayer): Promise<void> => {
    const count = parts[layer.id]?.count ?? 0;
    const name = wbLayerName(layer, say);
    if (count > 0 && !(await showConfirm(say("Supprimer le calque \u00ab " + name + " \u00bb et tout ce qu\u2019il contient (" + String(count) + ") ? Ctrl+Z permet de revenir en arri\u00e8re.", "Delete the layer \"" + name + "\" and everything in it (" + String(count) + ")? Ctrl+Z undoes it.")))) return;
    const next = dropWbLayer(drawing, layer.id);
    if (!next) return;
    onActive(null);
    save(next);
  };
  const shift = (id: string, step: 1 | -1): void => {
    const other = movable[movable.findIndex((layer) => layer.id === id) + step];
    if (other) save(moveWbLayer(drawing, id, other.id, step === 1));
  };
  const rename = (layer: WbLayer, value: string): void => {
    setRenaming(null);
    const name = value.trim().slice(0, 40);
    if (cancelled.current || !name || name === wbLayerName(layer, say)) return;
    save(changeWbLayer(drawing, layer.id, { n: name }));
  };
  const commit = (layer: WbLayer): void => {
    if (trial === null) return;
    if (trial !== (layer.o ?? 100)) save(changeWbLayer(drawing, layer.id, { o: trial }));
    setTrial(null);
    onOpacity(null);
  };

  const onMove = (event: React.PointerEvent): void => {
    const now = dragRef.current;
    if (!now) return;
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-layer]");
    const id = row?.dataset.layer ?? null;
    if (!row || !id || id === now.id) { setDrag({ ...now, over: null }); return; }
    const box = row.getBoundingClientRect();
    setDrag({ ...now, over: id, below: id === "pins" || event.clientY > box.top + box.height / 2 });
  };
  const onDrop = (): void => {
    const now = dragRef.current;
    setDrag(null);
    if (now?.over) save(moveWbLayer(drawing, now.id, now.over, now.below));
  };

  const button = (key: string, icon: React.ComponentProps<typeof Icon>["name"], text: string, run: () => void, disabled = false, on = false): React.ReactElement => (
    <button key={key} type="button" className={"wb-map-icon-btn" + (on ? " is-on" : "")} data-layer-do={key} title={text} aria-label={text} disabled={disabled} onClick={run}><Icon name={icon} size={15} /></button>
  );

  return (
    <aside className="wb-map-layers-panel" aria-label={title}>
      <div className="wb-map-layers-head">
 <strong>{title}</strong>
 <button type="button" className="wb-map-icon-btn" data-layer-add title={say("Nouveau calque", "New layer")} aria-label={say("Nouveau calque", "New layer")} disabled={layers.length >= WB_MAX_LAYERS} onClick={add}><Icon name="plus" size={16} /></button>
        <button type="button" className="wb-map-icon-btn" data-layers-close title={say("Replier les calques", "Collapse layers")} aria-label={say("Replier les calques", "Collapse layers")} onClick={() => fold(true)}><Icon name="chevronRight" size={16} /></button>
      </div>
      <button type="button" data-layer-auto aria-pressed={active === null} className={"wb-map-btn wb-map-auto" + (active === null ? " is-active" : "")} title={say("Chaque \u00e9l\u00e9ment dessin\u00e9 va dans le calque de son genre. Cliquez sur un calque pour tout dessiner dessus.", "Each new item goes to the layer of its kind. Click a layer to draw everything on it.")} onClick={() => onActive(null)}>{say("Rangement automatique", "Automatic")}</button>
      <ul className="wb-map-layers">
 {rows.map((layer) => {
   const name = wbLayerName(layer, say);
   const fixed = layer.id === "pins";
          const picked = active === layer.id;
          const at = movable.indexOf(layer);
   const see = (layer.h ? say("Afficher : ", "Show: ") : say("Masquer : ", "Hide: ")) + name;
          const hold = (layer.k ? say("D\u00e9verrouiller : ", "Unlock: ") : say("Verrouiller : ", "Lock: ")) + name;
   const mark = drag?.over === layer.id ? (drag.below ? " is-below" : " is-above") : "";
          return (
     <li key={layer.id} data-layer={layer.id} className={"wb-map-layer" + (layer.h ? " is-hidden" : "") + (picked ? " is-picked" : "") + (drag?.id === layer.id ? " is-dragged" : "") + mark}>
       <div className="wb-map-layer-row">
         <span className={"wb-map-layer-grip" + (fixed ? " is-fixed" : "")} title={fixed ? undefined : say("Glisser pour changer l\u2019ordre", "Drag to reorder")}
           onPointerDown={(event) => { if (fixed || event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDrag({ id: layer.id, over: null, below: false }); }}
           onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={() => setDrag(null)}>{!fixed && <Icon name="grip" size={14} />}</span>
         {renaming === layer.id
    ? <input type="text" className="wb-map-name-input" data-layer-name autoFocus maxLength={40} aria-label={say("Nom du calque", "Layer name")} defaultValue={name} onFocus={(event) => { cancelled.current = false; event.target.select(); }} onBlur={(event) => rename(layer, event.target.value)}
 onKeyDown={(event) => { if (event.key === "Escape") cancelled.current = true; if (event.key === "Enter" || event.key === "Escape") { event.stopPropagation(); event.currentTarget.blur(); } }} />
    : fixed ? <span className="wb-map-layer-name">{name}</span>
    : <button type="button" className={"wb-map-layer-name" + (isEmpty(layer.id) ? " is-empty" : "")} data-layer-pick aria-pressed={picked} title={name} onClick={() => onActive(picked ? null : layer.id)} onDoubleClick={() => { onActive(layer.id); setRenaming(layer.id); }}>{name}</button>}
  <button type="button" className={"wb-map-icon-btn" + (layer.h ? " is-on" : "")} data-layer-hide aria-pressed={layer.h === true} title={see} aria-label={see} onClick={() => save(changeWbLayer(drawing, layer.id, layer.h ? { h: undefined } : { h: true }))}><Icon name={layer.h ? "eyeOff" : "eye"} size={15} /></button>
         <button type="button" className={"wb-map-icon-btn" + (layer.k ? " is-on" : "")} data-layer-lock aria-pressed={layer.k === true} title={hold} aria-label={hold} onClick={() => save(changeWbLayer(drawing, layer.id, layer.k ? { k: undefined } : { k: true }))}><Icon name={layer.k ? "lock" : "unlock"} size={15} /></button>
</div>
{picked && (
  <div className="wb-map-layer-more">
    {layer.m && (
      <div className="wb-map-row">
 <button type="button" data-mask-on aria-pressed={!layer.x} className={"wb-map-btn" + (layer.x ? "" : " is-active")} onClick={() => save(changeWbLayer(drawing, layer.id, { x: layer.x ? undefined : true }))}>{say("Masque actif", "Mask on")}</button>
        <button type="button" data-mask-clear className="wb-map-btn" onClick={() => save(changeWbLayer(drawing, layer.id, { m: undefined }))}>{say("Vider", "Clear")}</button>
      </div>
    )}
    <label className="wb-map-range">
      <span>{say("Opacit\u00e9", "Opacity")}</span>
      <input type="range" data-layer-opacity min={0} max={100} step={5} value={trial ?? layer.o ?? 100} onChange={(event) => { const o = Number(event.target.value); setTrial(o); onOpacity({ id: layer.id, o }); }} onPointerUp={() => commit(layer)} onKeyUp={() => commit(layer)} onBlur={() => commit(layer)} />
      <output>{String(trial ?? layer.o ?? 100) + "%"}</output>
    </label>
    <div className="wb-map-layer-tools">
      {button("up", "chevronUp", say("Monter", "Move up"), () => shift(layer.id, -1), at <= 0)}
      {button("down", "chevronDown", say("Descendre", "Move down"), () => shift(layer.id, 1), at === movable.length - 1)}
      {button("mask", "mask", say("Masque : cacher une partie au pinceau", "Mask: hide a part with the brush"), onMask, false, masking)}
      {button("rename", "pencil", say("Renommer", "Rename"), () => setRenaming(layer.id))}
      {button("copy", "copy", say("Dupliquer", "Duplicate"), () => copy(layer), layers.length >= WB_MAX_LAYERS)}
      {button("delete", "trash", say("Supprimer", "Delete"), () => void drop(layer), layers.length <= 2)}
           </div>
  </div>
       )}
     </li>
   );
        })}
      </ul>
    </aside>
  );
}
