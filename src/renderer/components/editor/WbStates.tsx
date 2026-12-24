// Fiches evolutives : ce qui change pour une fiche au fil du livre.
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
const EG = String.fromCharCode(232);
const AG = String.fromCharCode(224);
const E_CAP = String.fromCharCode(201);
const A = String.fromCharCode(8217);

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
  const [adding, setAdding] = useState(false);
  const [addAt, setAddAt] = useState<string | null>(null);
  const [field, setField] = useState("@state");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setChosen(null);
    setAddAt(null);
    setAdding(false);
    setError("");
  }, [current, itemId]);
  if (!item) return null;

  const screenplay = data.screenplay;
  const isScript = controller.isScreenplayProject() && Boolean(screenplay);
  const points = isScript && screenplay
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
  const examples: Record<string, string> = {
    "@state": en ? "e.g. wounded in the arm" : "ex : bless" + E + " au bras",
    "@side": en ? "e.g. joins the rebels" : "ex : rejoint les rebelles",
    "@death": en ? "How? (optional)" : "Comment ? (facultatif)"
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
  const sorted = sortWbStates(states, order);
  const shown = sorted.filter((state) => showAll || order.indexOf(state.at) <= limit);
  const hidden = sorted.length - shown.length;
  const places = Object.entries(data.world)
    .filter(([, entry]) => entry.wbType === "place")
    .map(([id, entry]) => ({ value: id, label: entry.name }));
  const pointOptions = points.map((entry) => ({ value: entry.id, label: entry.label }));
  const unit = isScript ? (en ? "scene" : "sc" + EG + "ne") : en ? "chapter" : "chapitre";

  const close = (): void => {
    setAdding(false);
    setAddAt(null);
    setValue("");
    setError("");
  };
  const add = (): void => {
    const text = value.trim();
    if (!target || (field !== "@death" && !text)) {
      setError(field === "@place" ? (en ? "Choose a place first." : "Choisissez d" + A + "abord un lieu.") : en ? "Fill in step 3 first." : "Remplissez d" + A + "abord l" + A + E + "tape 3.");
      return;
    }
    controller.setWbStates(itemId, states.concat([{ id: randomUUID(), at: target, field, value: text }]));
    close();
  };

  return (
    <div className="wb-states">
      <span className="wb-label">{en ? "How this sheet evolves" : E_CAP + "volution au fil de l" + A + "histoire"}</span>
      <p className="wb-state-help">{en ? "Note here what changes during the story: injury, place, side, death..." : "Notez ici ce qui change pendant l" + A + "histoire : blessure, lieu, camp, mort..."}</p>
      {order.length === 0 && <p className="wb-state-help">{(en ? "First create a " : "Cr" + E + "ez d" + A + "abord une partie du texte : ") + unit + "."}</p>}
      {order.length > 0 && (
        <>
          <span className="wb-state-title">{en ? "Situation at" : "Situation " + AG + " ce moment du livre"}</span>
          <Select block ariaLabel={en ? "Point in the book" : "Moment du livre"} value={point} options={pointOptions} onChange={(next) => setChosen(next)} />
          <ul className="wb-state-now">
            {now.length === 0 && <li className="wb-state-empty">{en ? "Nothing noted at this point." : "Rien de not" + E + " " + AG + " ce moment."}</li>}
            {now.map((state) => (
              <li key={state.id}>
                <strong>{line(state)}</strong>
                <span className="wb-state-since">{(en ? "since " : "depuis ") + labelOfPoint(state.at)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {states.length > 0 && (
        <>
          <span className="wb-state-title">{en ? "All noted changes" : "Changements not" + E + "s"}</span>
          <ul className="wb-state-list">
            {shown.map((state) => (
              <li key={state.id} className={order.indexOf(state.at) > limit ? "is-later" : ""}>
                <span className="wb-state-at">{labelOfPoint(state.at)}</span>
                <span className="wb-state-text">{line(state)}</span>
                {!readMode && (
                  <button type="button" className="wb-state-remove" aria-label={en ? "Delete this change" : "Supprimer ce changement"} title={en ? "Delete this change" : "Supprimer ce changement"} onClick={() => controller.setWbStates(itemId, states.filter((other) => other.id !== state.id))}>
                    <Icon name="trash" size={12} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <label className="wb-state-all">
            <input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
            <span>{(en ? "Also show later changes" : "Montrer aussi ce qui arrive plus tard") + (hidden > 0 ? " (" + String(hidden) + ")" : "")}</span>
          </label>
        </>
      )}
      {!readMode && order.length > 0 && !adding && (
        <button type="button" className="wb-sheet-rel-open wb-state-open" onClick={() => { setAddAt(null); setValue(""); setError(""); setAdding(true); }}>
          <Icon name="plus" size={14} /> {en ? "Note a change" : "Noter un changement"}
        </button>
      )}
      {!readMode && order.length > 0 && adding && (
        <div className="wb-state-form">
          <span className="wb-state-step">{en ? "1. When does it happen?" : "1. Quand cela arrive-t-il ?"}</span>
          <Select block ariaLabel={en ? "From" : "A partir de"} value={target} options={pointOptions} onChange={(next) => setAddAt(next)} />
          <span className="wb-state-step">{en ? "2. What changes?" : "2. Qu" + A + "est-ce qui change ?"}</span>
          <Select
            block
            ariaLabel={en ? "What changes" : "Ce qui change"}
            value={field}
            options={Object.keys(special).concat(fields.map((entry) => entry.key)).map((key) => ({ value: key, label: labelOfField(key) }))}
            onChange={(next) => { setField(next); setValue(""); setError(""); }}
          />
          <span className="wb-state-step">{field === "@death" ? (en ? "3. Details (optional)" : "3. D" + E + "tails (facultatif)") : field === "@place" ? (en ? "3. Which place?" : "3. Quel lieu ?") : en ? "3. What is it now?" : "3. Que devient cette information ?"}</span>
          {field === "@place" && places.length === 0 ? (
            <p className="wb-state-help">{en ? "First create a place sheet." : "Cr" + E + "ez d" + A + "abord une fiche de lieu."}</p>
          ) : field === "@place" ? (
            <Select block ariaLabel={en ? "Place" : "Lieu"} value={value} options={[{ value: "", label: en ? "Choose a place" : "Choisir un lieu" }, ...places]} onChange={(next) => setValue(next)} />
          ) : (
            <input type="text" className="wb-input wb-state-value" placeholder={examples[field] ?? (en ? "New value" : "Nouvelle valeur")} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} />
          )}
          {error && <div className="wb-sheet-rel-error">{error}</div>}
          <div className="wb-state-buttons">
            <button type="button" className="wb-sheet-rel-open wb-state-add" onClick={add}>{en ? "Save the change" : "Enregistrer le changement"}</button>
            <button type="button" className="wb-sheet-rel-open wb-state-cancel" onClick={close}>{en ? "Cancel" : "Annuler"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
