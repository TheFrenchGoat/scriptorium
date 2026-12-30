// src/renderer/components/editor/WbSheetFields.tsx
// Rubriques d une fiche, rangees par parties, avec un sommaire cliquable
// (« Apparence 4/9 »). En mode lecture : du texte normal, sans case, et les
// rubriques vides sont masquees.
import React from "react";
import { useI18n } from "../../i18n";
import type { WbField, WbItem } from "../../../shared/types";
import { sectionLabel } from "../../lib/wb-sheet-models";
import { wbFieldLabel, wbFieldValue } from "../../lib/wb-view";
import { Icon } from "../common/Icon";
import { SearchSelect, type SearchSelectOption } from "../common/SearchSelect";
import type { EditorController } from "./useEditorController";
import { openWbLinked, WbFoldButton, WbLinkedItem, wbItemChoices, type WbSheetFold } from "./WbSheetSection";

/** Rubriques affichees dans « Au fil de l histoire ». */
export const HISTORY_FIELDS = ["background", "history"];

interface WbSheetFieldsProps {
  controller: EditorController;
  itemId: string;
  item: WbItem;
  readMode: boolean;
  idSuffix: string;
  fold: WbSheetFold;
  /** Rubriques a montrer dans l onglet affiche. */
  shows: (key: string) => boolean;
}

function referenceIds(value: string): string[] {
  return value.split(",").map((part) => part.trim()).filter((part, index, all) => part !== "" && all.indexOf(part) === index);
}

export function WbSheetFields({ controller, itemId, item, readMode, idSuffix, fold, shows }: WbSheetFieldsProps): React.ReactElement {
  const { t } = useI18n();
  const { registry } = controller;
  const valueOf = (field: WbField): string => item.content[field.key] || "";
  const isFilled = (field: WbField): boolean => valueOf(field).trim() !== "";
  const labelOf = (field: WbField): string => wbFieldLabel(registry, item.wbType, field);

  const allFields = registry.fieldsOf(item);
  const fields = allFields.filter((field) => shows(field.key) && (!readMode || isFilled(field)));
  const parts: { section: string; fields: WbField[] }[] = [];
  fields.forEach((field) => {
    const section = field.section ?? "";
    const last = parts[parts.length - 1];
    if (last && last.section === section) last.fields.push(field);
    else parts.push({ section, fields: [field] });
  });
  const titled = parts.filter((part) => part.section !== "");
  const partKey = (section: string): string => "part-" + encodeURIComponent(item.wbType + "-" + section);
  const partId = (index: number): string => "wbPart_" + String(index) + idSuffix;
  const count = (part: { fields: WbField[] }): string => String(part.fields.filter(isFilled).length) + "/" + String(part.fields.length);
  const isComplete = (part: { fields: WbField[] }): boolean => part.fields.every(isFilled);

  const goToPart = (section: string, index: number): void => {
    if (fold.isFolded(partKey(section))) fold.toggle(partKey(section));
    window.requestAnimationFrame(() => document.getElementById(partId(index))?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  /** Valeur en mode lecture. */
  const renderValue = (field: WbField): React.ReactElement => {
    const value = valueOf(field);
    if (field.type === "reference" || field.type === "references") {
      return (
        <div className="wb-field-refs-chips">
   {(field.type === "reference" ? [value] : referenceIds(value)).map((id) => (
     <span key={id} className="wb-field-ref-chip"><WbLinkedItem controller={controller} id={id} className="wb-field-ref-open" /></span>
   ))}
 </div>
      );
    }
    if (field.type === "checkbox") return <div className="wb-read-text">{wbFieldValue(controller.data().world, item, field) || t("wbFieldNo")}</div>;
    return <div className="wb-read-text">{value.trim()}</div>;
  };

  /** Case de saisie, selon le type de la rubrique. */
  const renderInput = (field: WbField, inputId: string): React.ReactElement => {
    const value = valueOf(field);
    const update = (next: string): void => controller.updateWbField(itemId, field.key, next);
    const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => update(event.target.value);

    if (field.type === "textarea") return <textarea id={inputId} className="wb-textarea" rows={2} value={value} onChange={onChange} />;
    if (field.type === "number") return <input type="number" id={inputId} className="wb-input" step="any" value={value} onChange={onChange} />;

    if (field.type === "select") {
      const options = Array.isArray(field.options) ? field.options : [];
      const choices: SearchSelectOption[] = [{ value: "", label: t("wbSelectEmpty") }, ...options.map((option) => ({ value: option, label: option }))];
      if (value !== "" && !options.includes(value)) choices.push({ value, label: t("wbSelectRemovedOption").replace("{value}", value) });
      return (
        <SearchSelect id={inputId} value={value} options={choices} onChange={update} ariaLabel={labelOf(field)} searchPlaceholder={t("wbFieldSearchPh")} emptyText={t("wbFieldNoMatch")} />
      );
    }

    if (field.type === "reference") {
      const linked = value ? controller.wbItem(value) : undefined;
      const choices: SearchSelectOption[] = [
        { value: "", label: t("wbReferenceNone") },
        ...wbItemChoices(controller, (other, id) => id !== itemId && (!field.referenceCategory || other.wbType === field.referenceCategory))
      ];
      if (value !== "" && !choices.some((choice) => choice.value === value)) choices.push({ value, label: linked ? linked.name : t("wbReferenceMissing") });
      return (
        <div>
   <div className="wb-field-ref-row">
     <div className="wb-field-ref-select">
<SearchSelect id={inputId} value={value} options={choices} onChange={update} ariaLabel={labelOf(field)} searchPlaceholder={t("wbFieldSearchPh")} emptyText={t("wbFieldNoMatch")} />
     </div>
     <button
       type="button"
       className="wb-mentioned-chapter-btn"
       title={t("wbReferenceOpenTitle")}
       aria-label={t("wbReferenceOpenTitle")}
       disabled={!linked}
       onClick={(event) => openWbLinked(controller, value, event.ctrlKey || event.metaKey)}
     >
<Icon name="externalLink" size={14} />
     </button>
   </div>
   {value !== "" && !linked && <div className="wb-field-raw"><Icon name="warning" size={12} /> {t("wbReferenceMissing")}</div>}
        </div>
      );
    }

    if (field.type === "date") {
      const looksLikeDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
      return (
        <div>
   <input type="date" id={inputId} className="wb-input wb-field-date" value={looksLikeDate ? value : ""} onChange={onChange} />
   {value !== "" && !looksLikeDate && <div className="wb-field-raw">{t("wbFieldRawValue").replace("{value}", value)}</div>}
 </div>
      );
    }

    if (field.type === "checkbox") {
      const checked = value === "1";
      return (
        <label className="wb-field-check">
   <input type="checkbox" id={inputId} checked={checked} onChange={(event) => update(event.target.checked ? "1" : "")} />
   <span>{checked ? t("wbFieldYes") : t("wbFieldNo")}</span>
 </label>
      );
    }

    if (field.type === "references") {
      const ids = referenceIds(value);
      const choices = wbItemChoices(controller, (other, id) => id !== itemId && !ids.includes(id) && (!field.referenceCategory || other.wbType === field.referenceCategory));
      return (
 <div className="wb-field-refs" id={inputId + "_list"}>
   {ids.length === 0 && <div className="wb-field-refs-empty">{t("wbFieldRefsNone")}</div>}
   {ids.length > 0 && (
     <div className="wb-field-refs-chips">
       {ids.map((id) => (
  <span key={id} className="wb-field-ref-chip">
    <WbLinkedItem controller={controller} id={id} className="wb-field-ref-open" />
    <button type="button" className="wb-tag-remove" title={t("wbFieldRefsRemove")} aria-label={t("wbFieldRefsRemove")} onClick={() => update(ids.filter((other) => other !== id).join(","))}>
      <Icon name="close" size={10} />
    </button>
  </span>
       ))}
     </div>
          )}
   {choices.length > 0 && (
     <SearchSelect
       id={inputId}
       value=""
       options={choices}
       onChange={(next) => { if (next) update(ids.concat([next]).join(",")); }}
       ariaLabel={t("wbFieldRefsAdd")}
       placeholder={t("wbFieldRefsAdd")}
       searchPlaceholder={t("wbFieldSearchPh")}
emptyText={t("wbFieldNoMatch")}
     />
   )}
        </div>
      );
    }

    return <input type="text" id={inputId} className="wb-input" value={value} onChange={onChange} />;
  };

  const isPlainFolded = titled.length === 0 && fields.length > 0 && fold.isFolded("fields");
  return (
    <div id={"wbFormFields" + idSuffix} className={readMode ? "wb-sheet-read" : undefined} style={fields.length === 0 ? { display: "none" } : undefined}>
      {titled.length > 1 && (
        <nav className="wb-sheet-toc" aria-label={t("wbSheetFieldsLabel")}>
          {parts.map((part, index) => part.section !== "" && (
     <button key={part.section + String(index)} type="button" className={"wb-sheet-toc-item" + (isComplete(part) ? " is-complete" : "")} onClick={() => goToPart(part.section, index)}>
       {sectionLabel(part.section, registry.currentLang())}
       {!readMode && <span className="wb-sheet-toc-count">{count(part)}</span>}
     </button>
   ))}
        </nav>
      )}
      {titled.length === 0 && fields.length > 0 && !fields.every((field) => HISTORY_FIELDS.includes(field.key)) && (
 <div className="wb-sheet-section-head wb-sheet-fields-head">
   <WbFoldButton fold={fold} name="fields" />
   <span className="wb-label">{t("wbSheetFieldsLabel")}</span>
   {!readMode && <span className={"wb-sheet-section-count" + (fields.every(isFilled) ? " is-complete" : "")} title={t("wbCardsFilledTitle")}>{count({ fields })}</span>}
 </div>
      )}
      {parts.map((part, index) => {
        const closed = isPlainFolded || (part.section !== "" && fold.isFolded(partKey(part.section)));
        return (
   <React.Fragment key={part.fields[0].key}>
     {part.section !== "" && (
       <div className="wb-sheet-part" id={partId(index)}>
  <WbFoldButton fold={fold} name={partKey(part.section)} />
  <span className="wb-sheet-part-title">{sectionLabel(part.section, registry.currentLang())}</span>
         {!readMode && <span className={"wb-sheet-section-count" + (isComplete(part) ? " is-complete" : "")} title={t("wbCardsFilledTitle")}>{count(part)}</span>}
</div>
     )}
     {part.fields.map((field) => {
       const inputId = "wbField_" + field.key + idSuffix;
       return (
  <div className="wb-form-group" key={field.key} style={closed ? { display: "none" } : undefined}>
    {readMode ? <span className="wb-label">{labelOf(field)}</span> : <label className="wb-label" htmlFor={inputId}>{labelOf(field)}</label>}
    {readMode ? renderValue(field) : renderInput(field, inputId)}
  </div>
       );
     })}
          </React.Fragment>
        );
      })}
    </div>
  );
}
