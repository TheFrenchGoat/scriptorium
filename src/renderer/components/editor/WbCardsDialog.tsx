// src/renderer/components/editor/WbCardsDialog.tsx
// Fenetres de l atelier : nouvelle fiche, renommer, changer le type, couleur
// et etiquettes de plusieurs fiches a la fois.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { wbAllTags, wbTagsOf, wbTypeSlugs } from "../../lib/wb-view";
import { findWbItemByName } from "../../lib/wb-migration";
import { Modal } from "../common/Modal";
import { Select } from "../common/Select";
import type { EditorController } from "./useEditorController";

export type WbCardsRequest =
  | { mode: "new"; type: string; folderId: string | null }
  | { mode: "rename"; id: string }
  | { mode: "type"; id: string }
  | { mode: "color"; ids: string[] }
  | { mode: "tags"; ids: string[] };

interface WbCardsDialogProps {
  controller: EditorController;
  request: WbCardsRequest;
  onClose: () => void;
  onCreated: (id: string, type: string) => void;
}

export function WbCardsDialog({ controller, request, onClose, onCreated }: WbCardsDialogProps): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const { registry } = controller;
  const world = controller.data().world ?? {};
  const ids = "ids" in request ? request.ids.filter((id) => world[id]) : [];
  const target = "id" in request ? world[request.id] : world[ids[0]];

  const [text, setText] = useState(request.mode === "rename" ? target?.name ?? "" : "");
  const [type, setType] = useState(request.mode === "new" ? request.type : target?.wbType ?? "");
  const [color, setColor] = useState(target ? registry.colorFor(target) : "#888888");
  const [failed, setFailed] = useState(false);

  const setColors = (value: string): void => {
    controller.wbBatch("wbHistItemColor", () => ids.forEach((id) => controller.setWbColor(id, value)));
    onClose();
  };

  // Une etiquette portee par toutes les fiches est retiree, sinon ajoutee.
  const hasTag = (tag: string): boolean => ids.every((id) => wbTagsOf(world[id]).includes(tag));
  const toggleTag = (tag: string): void => {
    const remove = hasTag(tag);
    controller.wbBatch("wbHistItemTags", () => ids.forEach((id) => {
      const others = wbTagsOf(world[id]).filter((entry) => entry !== tag);
      controller.setWbTags(id, remove ? others : others.concat([tag]));
    }));
  };
  const addTag = (): void => {
    const tag = text.split(",").join(" ").trim();
    setText("");
    if (tag && !hasTag(tag)) toggleTag(tag);
  };

  const confirm = async (): Promise<void> => {
    if (request.mode === "new") {
      const id = controller.createWbItem(text, type, false, request.folderId);
      if (!id) return setFailed(true);
      onCreated(id, type);
    } else if (request.mode === "rename") {
      const name = text.trim();
      const taken = findWbItemByName(world, name);
      if (!name || (taken && taken.id !== request.id)) return setFailed(true);
      if (name !== target?.name && !(await controller.renameItem(request.id, name, "world"))) return setFailed(true);
    } else if (request.mode === "type") {
      if (type !== target?.wbType && !(await controller.setWbType(request.id, type))) return;
    } else if (request.mode === "color") {
      return setColors(color);
    } else if (text.trim()) {
      return addTag();
    }
    onClose();
  };

  const titles: Record<WbCardsRequest["mode"], string> = {
    new: say("Nouvelle fiche", "New sheet"),
    rename: t("renameItemTitle"),
    type: say("Changer le type", "Change type"),
    color: say("Couleur", "Color"),
    tags: say("\u00c9tiquettes", "Tags")
  };
  const actions: Record<WbCardsRequest["mode"], string> = {
    new: t("create"),
    rename: t("rename"),
    type: say("Changer", "Change"),
    color: say("Appliquer", "Apply"),
    tags: text.trim() ? say("Ajouter", "Add") : t("close")
  };
  const chosen = say("Fiches choisies", "Selected sheets") + " : " + String(ids.length);

  return (
    <Modal
      open
      title={titles[request.mode]}
      width={420}
      onCancel={onClose}
      onPrimary={() => void confirm()}
      footer={
        <>
          {request.mode !== "tags" && <button type="button" onClick={onClose}>{t("cancel")}</button>}
   {request.mode === "color" && <button type="button" className="wb-cards-color-reset" onClick={() => setColors("")}>{say("Couleur du type", "Type color")}</button>}
   <button type="button" className="wb-cards-dialog-ok" onClick={() => void confirm()}>{actions[request.mode]}</button>
        </>
      }
    >
      {(request.mode === "new" || request.mode === "rename") && (
        <div className="wb-form-group">
   <label className="wb-label" htmlFor="wbCardsDialogName">{say("Nom", "Name")}</label>
   <input id="wbCardsDialogName" type="text" className="wb-cards-new-name" autoFocus value={text} onChange={(event) => { setText(event.target.value); setFailed(false); }} />
   {failed && <div className="wb-sheet-rel-error" role="alert">{text.trim() ? t("wbNameTaken") : t("wbNameEmpty")}</div>}
        </div>
      )}
      {(request.mode === "new" || request.mode === "type") && (
 <div className="wb-form-group">
   <label className="wb-label">Type</label>
   <Select
     block
            ariaLabel="Type"
     value={type}
     options={wbTypeSlugs(registry, []).map((slug) => ({ value: slug, label: registry.labelFor(slug), icon: registry.iconFor(slug) }))}
     onChange={setType}
   />
        </div>
      )}
      {request.mode === "color" && (
 <div className="wb-form-group">
          <p className="wb-cards-hint">{chosen}</p>
   <label className="wb-color-label"><input type="color" className="wb-cards-color" aria-label={say("Couleur", "Color")} value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#888888"} onChange={(event) => setColor(event.target.value)} /></label>
        </div>
      )}
      {request.mode === "tags" && (
        <div className="wb-form-group">
   <p className="wb-cards-hint">{chosen}</p>
   <input type="text" className="wb-cards-new-tag" autoFocus maxLength={60} placeholder={say("Nouvelle \u00e9tiquette", "New tag")} aria-label={say("Nouvelle \u00e9tiquette", "New tag")} value={text} onChange={(event) => setText(event.target.value)} />
   <div className="wb-tags wb-cards-tag-choices">
     {wbAllTags(Object.values(world)).map((tag) => (
       <button key={tag} type="button" className="wb-tag-chip" aria-pressed={hasTag(tag)} onClick={() => toggleTag(tag)}>{tag}</button>
     ))}
   </div>
        </div>
      )}
    </Modal>
  );
}
