// Fiches evolutives (1.8) : etat de la fiche a un moment du livre.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { Select } from "../common/Select";
import { sortWbStates, wbStateAt, type WbState } from "../../../shared/wb-states";
import { randomUUID } from "../../../shared/unique-id";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import type { EditorController } from "./useEditorController";
import "./wb-states.css";

const E = String.fromCharCode(233);
const E_CAP = String.fromCharCode(201);

interface WbStatesProps {
  controller: EditorController;
  itemId: string;
  readMode: boolean;
}

export function WbStates({ controller, itemId, readMode }: WbStatesProps): React.ReactElement | null {
  const { lang } = useI18n();
  const en = lang === "en";
  const data = controller.data();
  const item = data.world[itemId];
  const activeType = controller.activeType();
  const current = activeType === "chapter" || activeType === "scene" ? controller.activeTab() : null;
  const [chosen, setChosen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [addAt, setAddAt] = useState<string | null>(null);
  const [field, setField] = useState("@state");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setChosen(null);
    setAddAt(null);
  }, [current, itemId]);
  if (!item) return null;

  const screenplay = data.screenplay;
  const points = controller.isScreenplayProject() && screenplay
    ? screenplay.scenes.map((scene, index) => ({ id: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters).map((chapter) => ({ id: chapter, label: chapter }));
  const order = points.map((entry) => entry.id);
  const fallback = current && order.includes(current) ? current : order[order.length - 1] ?? "";
  const point = chosen && order.includes(chosen) ? chosen : fallback;
  const target = addAt && order.includes(addAt) ? addAt : point;
  const states: WbState[] = item.states ?? [];

  const special: Record<string, string> = {
    "@state": en ? "Condition / injury" : E_CAP + "tat / blessure",
    "@side": en ? "Side" : "Camp",
    "@place": en ? "Current place" : "Lieu actuel",
    "@death": en ? "Death / destruction" : "Mort / destruction"
  };
  const fields = controller.registry.fieldsFor(item.wbType).filter((entry) => entry.type === "text" || entry.type === "textarea" || entry.type === "number");
  const labelOfField = (key: string): string => {
    if (special[key]) return special[key];
    const found = fields.find((entry) => entry.key === key);
    return found ? controller.registry.fieldLabel(item.wbType, found) : key;
  };
  const labelOfPoint = (id: string): string =>
    points.find((entry) => entry.id === id)?.label ?? (en ? "(deleted)" : "(supprim" + E + ")");
  const textOf = (state: WbState): string =>
    state.field === "@place" ? data.world[state.value]?.name ?? "?" : state.value;
  const line = (state: WbState): string => {
    const text = textOf(state);
    return labelOfField(state.field) + (text ? " : " + text : "");
  };

  const now = wbStateAt(states, order, point);
  const limit = order.indexOf(point);
  const shown = sortWbStates(states, order).filter((state) => showAll || order.indexOf(state.at) <= limit);
  const places = Object.entries(data.world)
    .filter(([, entry]) => entry.wbType === "place")
    .map(([id, entry]) => ({ value: id, label: entry.name }));
  const pointOptions = points.map((entry) => ({ value: entry.id, label: entry.label }));

  const add = (): void => {
    const text = value.trim();
    if (!target || (field !== "@death" && !text)) {
      setError(en ? "Fill in the change first." : "Indiquez d abord le changement.");
      return;
    }
    controller.setWbStates(itemId, states.concat([{ id: randomUUID(), at: target, field, value: text }]));
    setValue("");
    setError("");
  };

  return (
    <div className="wb-states">
      <span className="wb-label">{en ? "Where are we?" : "O" + String.fromCharCode(249) + " en est-on ?"}</span>
      <Select block ariaLabel={en ? "Point in the book" : "Moment du livre"} value={point} options={pointOptions} onChange={(next) => setChosen(next)} />
      <ul className="wb-state-now">
        {now.length === 0 && <li className="wb-state-empty">{en ? "No change yet at this point." : "Aucun changement " + String.fromCharCode(224) + " ce moment du livre."}</li>}
        {now.map((state) => (
          <li key={state.id}>
            <strong>{line(state)}</strong>
            <span className="wb-state-since">{(en ? "since " : "depuis ") + labelOfPoint(state.at)}</span>
          </li>
        ))}
      </ul>
      {states.length > 0 && (
        <label className="wb-state-all">
          <input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
          <span>{en ? "Also show what comes later" : "Voir aussi la suite"}</span>
        </label>
      )}
      <ul className="wb-state-list">
        {shown.map((state) => (
          <li key={state.id} className={order.indexOf(state.at) > limit ? "is-later" : ""}>
            <span className="wb-state-at">{labelOfPoint(state.at)}</span>
            <span className="wb-state-text">{line(state)}</span>
            {!readMode && (
              <button type="button" className="wb-state-remove" aria-label={en ? "Remove" : "Retirer"} title={en ? "Remove" : "Retirer"} onClick={() => controller.setWbStates(itemId, states.filter((other) => other.id !== state.id))}>
                <Icon name="close" size={12} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!readMode && order.length > 0 && (
        <div className="wb-state-form">
          <Select block ariaLabel={en ? "From" : "A partir de"} value={target} options={pointOptions} onChange={(next) => setAddAt(next)} />
          <Select
            block
            ariaLabel={en ? "What changes" : "Ce qui change"}
            value={field}
            options={Object.keys(special).concat(fields.map((entry) => entry.key)).map((key) => ({ value: key, label: labelOfField(key) }))}
            onChange={(next) => { setField(next); setValue(""); setError(""); }}
          />
          {field === "@place" ? (
            <Select block ariaLabel={en ? "Place" : "Lieu"} value={value} options={[{ value: "", label: en ? "Choose a place" : "Choisir un lieu" }, ...places]} onChange={(next) => setValue(next)} />
          ) : (
            <input type="text" className="wb-input wb-state-value" placeholder={en ? "New value" : "Nouvelle valeur"} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} />
          )}
          <button type="button" className="wb-sheet-rel-open wb-state-add" onClick={add}>
            <Icon name="plus" size={14} /> {en ? "Add the change" : "Ajouter le changement"}
          </button>
          {error && <div className="wb-sheet-rel-error">{error}</div>}
        </div>
      )}
    </div>
  );
}
