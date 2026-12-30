// src/renderer/components/editor/WbEventDialog.tsx
// Fenetre d un evenement de la frise (creation et modification), ouverte
// depuis la frise de l atelier ou depuis une fiche. L evenement se range tout
// seul d apres l annee de sa date ; sa place se change ensuite a la souris.
import React, { useState, type CSSProperties } from "react";
import { useI18n } from "../../i18n";
import type { WbItem, WbTimelineEvent } from "../../../shared/types";
import { yearOf } from "../../../shared/wb-alerts";
import { getSceneDisplayTitle } from "../../lib/screenplay";
import { pickText, WB_COLOR_PALETTE, WB_UNTITLED_NAME } from "../../lib/wb-config";
import { commitTimeline, makeEventId, placeEvent } from "../../lib/wb-timeline";
import { foldText } from "../../lib/wb-view";
import { Icon } from "../common/Icon";
import { Modal } from "../common/Modal";
import { SearchSelect, type SearchSelectOption } from "../common/SearchSelect";
import { WbIconContent } from "../common/WbItemIcon";
import { useDialogs } from "../common/Dialogs";
import type { EditorController } from "./useEditorController";
import "./wb-timeline.css";

/** Nombre maximal de fiches proposees dans la liste de recherche. */
const PICKER_LIMIT = 200;

/** Chapitres du roman, ou scenes du scenario (reliees par leur identifiant). */
export function eventPlaces(controller: EditorController): { key: string; label: string }[] {
  const data = controller.data();
  const screenplay = controller.isScreenplayProject() ? data.screenplay : undefined;
  return screenplay
    ? screenplay.scenes.map((scene, index) => ({ key: scene.id, label: getSceneDisplayTitle(scene, index, screenplay.settings.conventionLanguage) }))
    : Object.keys(data.chapters ?? {}).map((name) => ({ key: name, label: name }));
}

interface WbEventDialogProps {
  controller: EditorController;
  /** Evenement a modifier, ou null pour un nouveau. */
  eventId: string | null;
  /** Fiches deja reliees a un nouvel evenement. */
  itemIds?: string[];
  onClose: () => void;
}

export function WbEventDialog({ controller, eventId, itemIds = [], onClose }: WbEventDialogProps): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const { showConfirm } = useDialogs();
  const world = controller.data().world ?? {};
  const [draft, setDraft] = useState<WbTimelineEvent>(() => {
    const existing = (controller.data().wbTimeline ?? []).find((event) => event.id === eventId);
    return existing
      ? { ...existing, itemIds: [...existing.itemIds], chapterNames: [...existing.chapterNames] }
      : { id: eventId ?? makeEventId(), title: "", dateLabel: "", sortKey: 0, description: "", itemIds, chapterNames: [] };
  });
  const [chapterSearch, setChapterSearch] = useState("");

  const update = (patch: Partial<WbTimelineEvent>): void => setDraft((previous) => ({ ...previous, ...patch }));
  const toggle = (list: string[], entry: string): string[] => (list.includes(entry) ? list.filter((other) => other !== entry) : [...list, entry]);
  const nameOf = (item: WbItem): string => item.name.trim() || pickText(WB_UNTITLED_NAME, lang);

  const save = (): void => {
    const events = controller.data().wbTimeline ?? [];
    const existing = events.find((event) => event.id === draft.id);
    const event: WbTimelineEvent = {
      id: draft.id,
      title: draft.title.trim(),
      dateLabel: draft.dateLabel.trim(),
      sortKey: existing?.sortKey ?? 0,
      description: draft.description.trim(),
      itemIds: draft.itemIds.filter((id) => Boolean(world[id])),
      chapterNames: draft.chapterNames
    };
    if (draft.color) event.color = draft.color;
    // Une place choisie a la souris est gardee, sauf si l annee change.
    const year = yearOf(event.dateLabel);
    const keepPlace = existing && (year === null || year === yearOf(existing.dateLabel));
    commitTimeline(
      controller,
      keepPlace ? events.map((other) => (other.id === event.id ? event : other)) : placeEvent(events.filter((other) => other.id !== event.id), event),
      existing ? "wbHistTlEdit" : "wbHistTlCreate"
    );
    onClose();
  };

  const remove = async (): Promise<void> => {
    if (await deleteWbEvent(controller, draft.id, showConfirm, t("wbTlDeleteConfirm"))) onClose();
  };

  const linked = draft.itemIds.map((id) => world[id]).filter((item): item is WbItem => Boolean(item));
  const choices: SearchSelectOption[] = Object.values(world)
    .filter((item) => Boolean(item) && !draft.itemIds.includes(item.id))
    .map((item) => ({ value: item.id, label: nameOf(item), icon: controller.registry.iconFor(item), image: item.iconImage, group: controller.registry.labelFor(item.wbType) }))
    .sort((a, b) => a.group.localeCompare(b.group, lang, { sensitivity: "base" }) || a.label.localeCompare(b.label, lang, { sensitivity: "base" }))
    .slice(0, PICKER_LIMIT);
  const places = eventPlaces(controller);
  const needle = foldText(chapterSearch.trim());
  const shownPlaces = needle ? places.filter((choice) => foldText(choice.label).includes(needle)) : places;

  return (
    <Modal
      open
      title={eventId ? t("wbTlModalEdit") : t("wbTlModalNew")}
      width={560}
      maxHeight="85vh"
      onCancel={onClose}
      onPrimary={save}
      footer={
        <>
          {eventId && (
     <button type="button" className="wb-tl-btn wb-tl-btn-danger wb-tl-dialog-delete" onClick={() => void remove()}>
       {t("wbTlDelete")}
     </button>
   )}
   <button type="button" className="wb-tl-btn" onClick={onClose}>{t("wbTlCancel")}</button>
   <button type="button" className="wb-tl-btn wb-tl-btn-primary" onClick={save}>{t("wbTlSave")}</button>
        </>
      }
    >
      <div className="wb-tl-form">
        <label className="wb-tl-field">
          <span>{t("wbTlFieldTitle")}</span>
          <input type="text" autoFocus value={draft.title} onChange={(event) => update({ title: event.target.value })} />
        </label>
        <label className="wb-tl-field">
   <span>{t("wbTlFieldDate")}</span>
   <input type="text" placeholder={t("wbTlFieldDatePh")} value={draft.dateLabel} onChange={(event) => update({ dateLabel: event.target.value })} />
        </label>
 <div className="wb-tl-hint">
   {say(
            "L\u2019\u00e9v\u00e9nement se range d\u2019apr\u00e8s l\u2019ann\u00e9e. Pour changer sa place, glissez sa carte dans la frise.",
     "The event is placed by its year. To move it, drag its card in the timeline."
          )}
        </div>
        <label className="wb-tl-field">
   <span>{t("wbTlFieldDescription")}</span>
          <textarea rows={4} value={draft.description} onChange={(event) => update({ description: event.target.value })} />
        </label>

        <div className="wb-tl-field">
   <span>{t("wbTlFieldColor")}</span>
   <div className="wb-tl-swatches">
     <button type="button" className={"wb-tl-swatch wb-tl-swatch-none" + (draft.color ? "" : " is-selected")} title={t("wbTlColorNone")} aria-label={t("wbTlColorNone")} onClick={() => update({ color: undefined })} />
     {WB_COLOR_PALETTE.map((color) => (
       <button key={color} type="button" className={"wb-tl-swatch" + (draft.color === color ? " is-selected" : "")} style={{ background: color }} title={color} aria-label={color} onClick={() => update({ color })} />
     ))}
   </div>
        </div>

 <div className="wb-tl-field">
   <div className="wb-tl-field-head">
     <span>{t("wbTlFieldItems")}</span>
     {linked.length > 0 && <span className="wb-tl-field-count">{linked.length}</span>}
   </div>
          <div className="wb-tl-box">
     {linked.length > 0 ? (
       <div className="wb-tl-chips">
  {linked.map((item) => (
    <span key={item.id} className="wb-tl-chip" style={{ "--wb-tl-chip-color": controller.registry.colorFor(item) } as CSSProperties}>
      <span className="wb-tl-chip-icon"><WbIconContent icon={controller.registry.iconFor(item)} image={item.iconImage} /></span>
      <span className="wb-tl-chip-name">{nameOf(item)}</span>
      <button type="button" className="wb-tl-chip-remove" onClick={() => update({ itemIds: toggle(draft.itemIds, item.id) })} aria-label={t("wbTlChipRemove")} title={t("wbTlChipRemove")}>
 <Icon name="close" size={12} />
      </button>
    </span>
         ))}
       </div>
     ) : (
       <div className="wb-tl-box-empty">{t("wbTlItemsNone")}</div>
     )}
     {choices.length > 0 && (
       <div className="wb-tl-add-item">
         <SearchSelect
    value=""
    options={choices}
           onChange={(id) => { if (id) update({ itemIds: toggle(draft.itemIds, id) }); }}
           ariaLabel={t("wbTlItemsAdd")}
    placeholder={t("wbTlItemsAdd")}
           searchPlaceholder={t("wbTlFieldItemsSearch")}
    emptyText={t("wbTlNoItemMatch")}
         />
       </div>
     )}
   </div>
        </div>

 {places.length > 0 && (
   <div className="wb-tl-field">
     <div className="wb-tl-field-head">
       <span>{t(controller.isScreenplayProject() ? "wbTlFieldScenes" : "wbTlFieldChapters")}</span>
       <span className="wb-tl-field-tools">
         <button type="button" className="wb-tl-link-btn" onClick={() => update({ chapterNames: places.map((choice) => choice.key) })}>{t("wbTlAll")}</button>
         <button type="button" className="wb-tl-link-btn" onClick={() => update({ chapterNames: [] })}>{t("wbTlNone")}</button>
       </span>
     </div>
     <div className="wb-tl-box">
       {places.length > 8 && (
         <input type="text" className="wb-tl-pill-search" placeholder={t("wbTlChaptersSearch")} value={chapterSearch} onChange={(event) => setChapterSearch(event.target.value)} />
       )}
       {shownPlaces.length === 0 ? (
         <div className="wb-tl-box-empty">{t("wbTlChaptersEmpty")}</div>
       ) : (
         <div className="wb-tl-pills" role="group">
    {shownPlaces.map((choice) => {
      const on = draft.chapterNames.includes(choice.key);
      return (
        <button key={choice.key} type="button" className={"wb-tl-pill" + (on ? " is-on" : "")} aria-pressed={on} onClick={() => update({ chapterNames: toggle(draft.chapterNames, choice.key) })}>
          {on && <Icon name="check" size={12} />}
   <span>{choice.label}</span>
        </button>
      );
    })}
  </div>
       )}
     </div>
   </div>
        )}
      </div>
    </Modal>
  );
}

/** Supprime un evenement apres confirmation. */
export async function deleteWbEvent(
  controller: EditorController,
  eventId: string,
  showConfirm: (message: string) => Promise<boolean>,
  question: string
): Promise<boolean> {
  if (!(await showConfirm(question))) return false;
  commitTimeline(controller, (controller.data().wbTimeline ?? []).filter((event) => event.id !== eventId), "wbHistTlDelete");
  return true;
}
