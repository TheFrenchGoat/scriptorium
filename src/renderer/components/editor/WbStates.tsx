// Fiches evolutives : ce qui change pour une fiche au fil du livre.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { Select } from "../common/Select";
import { sortWbStates, type WbState } from "../../../shared/wb-states";
import { randomUUID } from "../../../shared/unique-id";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import type { EditorController } from "./useEditorController";
import "./wb-states.css";

const E = String.fromCharCode(233);
const EG = String.fromCharCode(232);
const EC = String.fromCharCode(234);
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
  // null : formulaire ferme ; "" : nouveau changement ; sinon identifiant du changement corrige.
  const [editing, setEditing] = useState<string | null>(null);
  const [addAt, setAddAt] = useState<string | null>(null);
  const [field, setField] = useState("@state");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setEditing(null);
    setError("");
  }, [current, itemId]);
  if (!item) return null;

  const screenplay = data.screenplay;
  const isScript = controller.isScreenplayProject() && Boolean(screenplay);
  const points = isScript && screenplay
    ? screenplay.scenes.map((scene, index) => ({ id: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters).map((chapter) => ({ id: chapter, label: chapter }));
  const order = points.map((entry) => entry.id);
  const here = current && order.includes(current) ? current : null;
  const fallback = here ?? order[order.length - 1] ?? "";
  const target = addAt && order.includes(addAt) ? addAt : fallback;
  const states: WbState[] = item.states ?? [];
  const unit = isScript ? (en ? "scene" : "sc" + EG + "ne") : en ? "chapter" : "chapitre";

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
  // Ce que le logiciel fait de chaque sorte de changement.
  const usage: Record<string, string> = {
    "@death": en ? "Used by the consistency alerts. Note it on the sheet of the one who dies." : "Sert aux alertes de coh" + E + "rence. " + E_CAP + "crivez-le sur la fiche de celui qui meurt.",
    "@place": en ? "Used by the map routes and the alerts." : "Sert aux trajets de la carte et aux alertes."
  };
  const usageDefault = en ? "A simple reminder: the software does not analyse this sentence." : "Simple aide-m" + E + "moire : le logiciel n" + A + "analyse pas cette phrase.";

  const fields = controller.registry.fieldsFor(item.wbType).filter((entry) => entry.type === "text" || entry.type === "textarea" || entry.type === "number");
  const labelOfField = (key: string): string => {
    if (special[key]) return special[key];
    const found = fields.find((entry) => entry.key === key);
    return found ? controller.registry.fieldLabel(item.wbType, found) : key;
  };
  const textOf = (state: WbState): string =>
    state.field === "@place" ? data.world[state.value]?.name ?? "?" : state.value;
  const line = (state: WbState): string => {
    const text = textOf(state);
    return labelOfField(state.field) + (text ? " : " + text : "");
  };

  // Une seule liste : les moments qui ont un changement, plus celui qui est ouvert.
  const sorted = sortWbStates(states, order);
  const limit = here ? order.indexOf(here) : order.length;
  const groups = points
    .map((entry, index) => ({ id: entry.id, label: entry.label, later: index > limit, entries: sorted.filter((state) => state.at === entry.id) }))
    .filter((group) => group.entries.length > 0 || group.id === here);
  const lost = sorted.filter((state) => !order.includes(state.at));
  if (lost.length > 0) groups.push({ id: "", label: en ? "(deleted)" : "(supprim" + E + ")", later: false, entries: lost });

  const places = Object.entries(data.world)
    .filter(([, entry]) => entry.wbType === "place")
    .map(([id, entry]) => ({ value: id, label: entry.name }));
  const pointOptions = points.map((entry) => ({ value: entry.id, label: entry.label }));

  const open = (state: WbState | null): void => {
    setEditing(state ? state.id : "");
    setAddAt(state ? state.at : null);
    setField(state ? state.field : "@state");
    setValue(state ? state.value : "");
    setError("");
  };
  const close = (): void => {
    setEditing(null);
    setError("");
  };
  const save = (): void => {
    const text = value.trim();
    if (!target || (field !== "@death" && !text)) {
      setError(field === "@place" ? (en ? "Choose a place first." : "Choisissez d" + A + "abord un lieu.") : en ? "Fill in the last answer first." : "R" + E + "pondez d" + A + "abord " + AG + " la derni" + EG + "re question.");
      return;
    }
    const next: WbState = { id: editing || randomUUID(), at: target, field, value: text };
    controller.setWbStates(itemId, editing ? states.map((other) => (other.id === editing ? next : other)) : states.concat([next]));
    close();
  };

  return (
    <div className="wb-states">
      <span className="wb-label">{en ? "How this sheet evolves" : E_CAP + "volution au fil de l" + A + "histoire"}</span>
      {order.length === 0 && <p className="wb-state-help">{(en ? "First create a " : "Cr" + E + "ez d" + A + "abord une partie du texte : ") + unit + "."}</p>}
      {states.length === 0 && order.length > 0 && <p className="wb-state-help">{en ? "Nothing noted yet. Example: wounded, changes place, dies." : "Rien de not" + E + " pour le moment. Exemple : est bless" + E + ", change de lieu, meurt."}</p>}
      {states.length > 0 && (
        <ol className="wb-state-list">
          {groups.map((group) => (
            <li key={group.id} className={"wb-state-group" + (group.id === here ? " is-here" : "") + (group.later ? " is-later" : "")}>
              <div className="wb-state-at">
                <span>{group.label}</span>
                {group.id === here && <span className="wb-state-badge">{en ? "You are here" : "Vous " + EC + "tes ici"}</span>}
                {group.later && <span className="wb-state-badge is-muted">{en ? "Later" : "Plus loin"}</span>}
              </div>
              {group.entries.map((state) => (
                <div key={state.id} className="wb-state-entry">
                  <span className="wb-state-text">{line(state)}</span>
                  {!readMode && (
                    <>
                      <button type="button" className="wb-state-btn wb-state-edit" aria-label={en ? "Edit this change" : "Modifier ce changement"} title={en ? "Edit this change" : "Modifier ce changement"} onClick={() => open(state)}>
                        <Icon name="pencil" size={13} />
                      </button>
                      <button type="button" className="wb-state-btn wb-state-remove" aria-label={en ? "Delete this change" : "Supprimer ce changement"} title={en ? "Delete this change" : "Supprimer ce changement"} onClick={() => { close(); controller.setWbStates(itemId, states.filter((other) => other.id !== state.id)); }}>
                        <Icon name="trash" size={13} />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </li>
          ))}
        </ol>
      )}
      {!readMode && order.length > 0 && editing === null && (
        <button type="button" className="wb-sheet-rel-open wb-state-open" onClick={() => open(null)}>
          <Icon name="plus" size={14} /> {en ? "Note a change" : "Noter un changement"}
        </button>
      )}
      {!readMode && order.length > 0 && editing !== null && (
        <div className="wb-state-form">
          <span className="wb-state-step">{en ? "When?" : "Quand ?"}</span>
          <Select block ariaLabel={en ? "When" : "Quand"} value={target} options={pointOptions} onChange={(next) => setAddAt(next)} />
          <span className="wb-state-step">{en ? "What changes?" : "Qu" + A + "est-ce qui change ?"}</span>
          <Select
            block
            ariaLabel={en ? "What changes" : "Ce qui change"}
            value={field}
            options={Object.keys(special).concat(fields.map((entry) => entry.key)).map((key) => ({ value: key, label: labelOfField(key) }))}
            onChange={(next) => { setField(next); setValue(""); setError(""); }}
          />
          <p className="wb-state-help">{usage[field] ?? usageDefault}</p>
          <span className="wb-state-step">{field === "@death" ? (en ? "Details (optional)" : "D" + E + "tails (facultatif)") : field === "@place" ? (en ? "Which place?" : "Quel lieu ?") : en ? "What is it now?" : "Que se passe-t-il ?"}</span>
          {field === "@place" && places.length === 0 ? (
            <p className="wb-state-help">{en ? "First create a place sheet." : "Cr" + E + "ez d" + A + "abord une fiche de lieu."}</p>
          ) : field === "@place" ? (
            <Select block ariaLabel={en ? "Place" : "Lieu"} value={value} options={[{ value: "", label: en ? "Choose a place" : "Choisir un lieu" }, ...places]} onChange={(next) => setValue(next)} />
          ) : (
            <input type="text" className="wb-input wb-state-value" placeholder={examples[field] ?? (en ? "New value" : "Nouvelle valeur")} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); save(); } }} />
          )}
          {error && <div className="wb-sheet-rel-error">{error}</div>}
          <div className="wb-state-buttons">
            <button type="button" className="wb-sheet-rel-open wb-state-add" onClick={save}>{en ? "Save" : "Enregistrer"}</button>
            <button type="button" className="wb-sheet-rel-open wb-state-cancel" onClick={close}>{en ? "Cancel" : "Annuler"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
