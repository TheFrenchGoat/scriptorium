// src/renderer/components/editor/WbSheetRelations.tsx
// Relations d une fiche, lues dans les deux sens : ajout, modification, note.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { SearchSelect, type SearchSelectOption } from "../common/SearchSelect";
import { pickText, WB_RELATION_KIND_LABELS } from "../../lib/wb-config";
import type { EditorController } from "./useEditorController";
import { WbLinkedItem, WbSheetSection, wbItemChoices, type WbSheetFold } from "./WbSheetSection";

interface RelationForm {
  /** Relation modifiee, ou null pour une nouvelle. */
  id: string | null;
  /** Vrai si la fiche affichee est le depart de la relation. */
  fromSource: boolean;
  typeId: string;
  otherId: string;
  note: string;
}

interface WbSheetRelationsProps {
  controller: EditorController;
  itemId: string;
  readMode: boolean;
  idSuffix: string;
  fold: WbSheetFold;
  hidden: boolean;
}

const KIND_ORDER = ["family", "social", "other"];

export function sheetRelationsOf(controller: EditorController, itemId: string) {
  return (controller.data().wbRelations ?? [])
    .filter((relation) => relation.sourceId === itemId || relation.targetId === itemId)
    .map((relation) => {
      const fromSource = relation.sourceId === itemId;
      return { relation, fromSource, otherId: fromSource ? relation.targetId : relation.sourceId };
    })
    .filter((entry) => Boolean(controller.wbItem(entry.otherId)));
}

export function WbSheetRelations({ controller, itemId, readMode, idSuffix, fold, hidden }: WbSheetRelationsProps): React.ReactElement {
  const { t, lang } = useI18n();
  const { registry } = controller;
  const [form, setForm] = useState<RelationForm | null>(null);
  const [error, setError] = useState("");
  const relations = sheetRelationsOf(controller, itemId);
  const targets = wbItemChoices(controller, (_item, id) => id !== itemId);
  const types = registry.relationTypes()
    .map((type, position) => ({ type, position }))
    .sort((a, b) => KIND_ORDER.indexOf(a.type.kind) - KIND_ORDER.indexOf(b.type.kind) || a.position - b.position)
    .map(({ type }) => type);
  const typeOptions = (fromSource: boolean): SearchSelectOption[] => types.map((type) => ({
    value: type.id,
    label: registry.relationLabel(type.id, fromSource),
    group: pickText(WB_RELATION_KIND_LABELS[type.kind], registry.currentLang())
  }));

  const open = (next: RelationForm): void => {
    setForm(next);
    setError("");
  };
  const change = (patch: Partial<RelationForm>): void => {
    if (form) open({ ...form, ...patch });
  };
  const close = (): void => {
    setForm(null);
    setError("");
  };
  const save = (): void => {
    if (!form) return;
    const sourceId = form.fromSource ? itemId : form.otherId;
    const targetId = form.fromSource ? form.otherId : itemId;
    const refused = form.id
      ? controller.updateWbRelation(form.id, { sourceId, targetId, typeId: form.typeId, note: form.note })
      : controller.addWbRelation(sourceId, targetId, form.typeId, form.note);
    if (!refused) close();
    else setError(t(refused === "duplicate" ? "wbRelDuplicate" : refused === "same" ? "wbRelSameItem" : "wbRelSelectRequired"));
  };

  const renderForm = (current: RelationForm): React.ReactElement => (
    <div className="wb-sheet-rel-form">
      <div className="wb-sheet-rel-fields">
 <div className="wb-sheet-rel-field">
   <span className="wb-sheet-rel-field-label">{t("wbRelTypeLabel")}</span>
          <SearchSelect
     id={"wbRelTypeSelect" + idSuffix}
     value={current.typeId}
     options={typeOptions(current.fromSource)}
     ariaLabel={t("wbRelTypeLabel")}
     searchPlaceholder={t("wbSearchSelectFilter")}
            emptyText={t("wbSearchSelectNone")}
     onChange={(typeId) => change({ typeId })}
          />
        </div>
        <div className="wb-sheet-rel-field">
          <span className="wb-sheet-rel-field-label">{t("wbRelTargetLabel")}</span>
          <SearchSelect
     id={"wbRelTargetSelect" + idSuffix}
     value={current.otherId}
     options={targets}
     ariaLabel={t("wbRelTargetLabel")}
     placeholder={t("wbRelSelectItem")}
     searchPlaceholder={t("wbSearchSelectFilter")}
     emptyText={t("wbSearchSelectNone")}
     onChange={(otherId) => change({ otherId })}
   />
 </div>
      </div>
      <label className="wb-sheet-rel-field wb-sheet-rel-field-note">
        <span className="wb-sheet-rel-field-label">{t("wbRelNoteLabel")}</span>
        <input
   type="text"
   id={"wbRelNoteInput" + idSuffix}
          className="wb-input"
   value={current.note}
   onChange={(event) => change({ note: event.target.value })}
   onKeyDown={(event) => {
     if (event.key !== "Enter") return;
     event.preventDefault();
     save();
   }}
 />
      </label>
      <div className="wb-sheet-rel-actions">
 <button type="button" className="wb-sheet-rel-cancel" onClick={close}>{t("cancel")}</button>
        <button type="button" id={"wbRelAddBtn" + idSuffix} className="wb-sheet-rel-add-btn" onClick={save}>
   {current.id ? (lang === "en" ? "Save" : "Enregistrer") : <><Icon name="plus" size={14} /> {t("wbSheetRelAdd")}</>}
        </button>
      </div>
      {error !== "" && <div className="wb-sheet-rel-error">{error}</div>}
    </div>
  );

  return (
    <WbSheetSection id={"wbRelationsSection" + idSuffix} name="relations" label={t("wbSheetRelLabel")} fold={fold} count={relations.length} hidden={hidden}>
      {relations.length === 0 ? (
        <div className="wb-sheet-rel-empty">{t("wbSheetRelNone")}</div>
      ) : (
        <ul className="wb-sheet-rel-list">
   {relations.map(({ relation, fromSource, otherId }) => {
     const label = registry.relationLabel(relation.typeId, fromSource);
     if (form && form.id === relation.id) return <li key={relation.id} className="wb-sheet-rel-editing">{renderForm(form)}</li>;
     return (
       <li key={relation.id} className="wb-sheet-rel-row">
         <span className="wb-sheet-rel-label" title={label}>{label}</span>
  <span className="wb-sheet-rel-target">
    <WbLinkedItem controller={controller} id={otherId} className="wb-sheet-rel-other" />
           {relation.note ? <span className="wb-sheet-rel-note" title={relation.note}>{relation.note}</span> : null}
         </span>
  {!readMode && (
    <span className="wb-sheet-rel-tools">
      <button type="button" className="wb-sheet-rel-edit" title={t("wbRelModalEditTitle")} aria-label={t("wbRelModalEditTitle")} onClick={() => open({ id: relation.id, fromSource, typeId: relation.typeId, otherId, note: relation.note ?? "" })}>
        <Icon name="pencil" size={12} />
      </button>
      <button type="button" className="wb-sheet-rel-remove" title={t("wbSheetRelRemove")} aria-label={t("wbSheetRelRemove")} onClick={() => controller.removeWbRelation(relation.id)}>
        <Icon name="close" size={12} />
      </button>
           </span>
         )}
</li>
     );
          })}
        </ul>
      )}
      {!readMode && targets.length > 0 && (form === null || form.id !== null) && (
 <button type="button" id={"wbRelOpenBtn" + idSuffix} className="wb-sheet-rel-open" onClick={() => open({ id: null, fromSource: true, typeId: types[0]?.id ?? "", otherId: "", note: "" })}>
   <Icon name="plus" size={14} /> {t("wbSheetRelOpen")}
        </button>
      )}
      {!readMode && form !== null && form.id === null && renderForm(form)}
    </WbSheetSection>
  );
}
