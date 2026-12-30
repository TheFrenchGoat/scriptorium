// src/renderer/components/editor/WbSheetHeader.tsx
// En-tete d une fiche : portrait compact, icone, nom, type, couleur, mode
// lecture, menu « ... », puis alias et etiquettes.
//
// Le nom et les alias sont edites dans un brouillon, enregistre quand la case
// perd le focus. Si la fiche disparait avant (changement d onglet, fermeture du
// panneau...), le brouillon est enregistre juste avant : rien n est perdu.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import type { WbItem } from "../../../shared/types";
import { fileToPortraitImage } from "../../lib/icon-image";
import { wbTagsOf } from "../../lib/wb-view";
import { closeWbWorkspace } from "../../lib/wb-workspace";
import { EmojiPicker } from "../common/EmojiPicker";
import { Icon } from "../common/Icon";
import { Modal } from "../common/Modal";
import { PopMenu, type PopMenuEntry } from "../common/PopMenu";
import { Select } from "../common/Select";
import type { EditorController } from "./useEditorController";
import { openWbPanel } from "../../lib/wb-panel";

interface WbSheetHeaderProps {
  controller: EditorController;
  itemId: string;
  item: WbItem;
  readMode: boolean;
  compact: boolean;
  idSuffix: string;
}

function aliasesToText(aliases: unknown): string {
  return Array.isArray(aliases) ? aliases.join(", ") : "";
}

function textToAliases(text: string): string[] {
  return text.split(",").map((alias) => alias.trim()).filter((alias) => alias.length > 0);
}

interface PendingDrafts {
  controller: EditorController;
  itemId: string;
  name: string;
  aliases: string;
}

function flushPendingDrafts(pending: PendingDrafts, renameInFlight: boolean): void {
  const { controller, itemId, name, aliases } = pending;
  const item = controller.wbItem(itemId);
  if (!item) return;
  // Alias d abord : ils ne dependent pas d un eventuel renommage.
  const draftAliases = textToAliases(aliases);
  if (draftAliases.join(", ") !== aliasesToText(item.aliases)) controller.setWbAliases(itemId, draftAliases);
  const trimmed = name.trim();
  if (!renameInFlight && trimmed && trimmed !== item.name) void controller.renameItem(itemId, trimmed, "world");
}

const blurOnEnter = (event: React.KeyboardEvent<HTMLInputElement>): void => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  event.currentTarget.blur();
};

export function WbSheetHeader({ controller, itemId, item, readMode, compact, idSuffix }: WbSheetHeaderProps): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const { registry } = controller;
  const currentAliases = aliasesToText(item.aliases);
  const [nameDraft, setNameDraft] = useState(item.name);
  const [aliasesDraft, setAliasesDraft] = useState(currentAliases);
  const [tagDraft, setTagDraft] = useState("");
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [portraitError, setPortraitError] = useState("");
  const portraitInputRef = useRef<HTMLInputElement | null>(null);
  const renameInFlightRef = useRef(false);
  const pendingRef = useRef<PendingDrafts>({ controller, itemId, name: nameDraft, aliases: aliasesDraft });

  // Mis a jour apres chaque affichage : quand la fiche se ferme, la reference
  // contient encore les brouillons de cette fiche.
  useEffect(() => {
    pendingRef.current = { controller, itemId, name: nameDraft, aliases: aliasesDraft };
  });
  useEffect(() => () => flushPendingDrafts(pendingRef.current, renameInFlightRef.current), [itemId]);
  useEffect(() => setNameDraft(item.name), [itemId, item.name]);
  useEffect(() => setAliasesDraft(currentAliases), [itemId, currentAliases]);
  useEffect(() => setTagDraft(""), [itemId]);

  const commitRename = (): void => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === item.name) {
      setNameDraft(item.name);
      return;
    }
    if (renameInFlightRef.current) return;
    renameInFlightRef.current = true;
    void controller
      .renameItem(itemId, trimmed, "world")
      .then((ok) => { if (!ok) setNameDraft(item.name); })
      .catch((error: unknown) => {
 console.error("[renommage]", error);
        setNameDraft(item.name);
      })
      .finally(() => { renameInFlightRef.current = false; });
  };

  const commitAliases = (): void => {
    if (aliasesDraft === currentAliases) return;
    controller.setWbAliases(itemId, textToAliases(aliasesDraft));
    // Liste reellement enregistree : doublons retires, ou ancienne liste en cas de conflit.
    setAliasesDraft(aliasesToText(controller.wbItem(itemId)?.aliases));
  };

  const tags = wbTagsOf(item);
  const commitTag = (): void => {
    const tag = tagDraft.split(",").join(" ").trim();
    setTagDraft("");
    if (tag) controller.setWbTags(itemId, tags.concat([tag]));
  };
  const removeTag = (index: number): void => controller.setWbTags(itemId, tags.filter((_tag, position) => position !== index));

  const choosePortrait = (): void => portraitInputRef.current?.click();
  const readPortrait = (file: File | undefined): void => {
    if (!file) return;
    setPortraitError("");
    void fileToPortraitImage(file)
      .then((image) => controller.setWbImage(itemId, image))
      .catch((error: unknown) => {
        console.error("[portrait]", error);
 setPortraitError(t("wbPortraitError"));
      });
  };

  const duplicate = (): void => {
    const newId = controller.duplicateWbItem(itemId);
    if (!newId) return;
    if (compact) openWbPanel(newId);
    else controller.openItem(newId, "world");
  };
  const entries: PopMenuEntry[] = [];
  if (compact) entries.push({ label: t("wbPanelOpenInTab"), icon: "externalLink", action: () => { controller.openItem(itemId, "world"); closeWbWorkspace(); } });
  if (!readMode) {
    entries.push({ label: item.image ? t("wbPortraitChange") : t("wbPortraitChoose"), icon: "importFile", action: choosePortrait });
    if (registry.canDetail(item.wbType)) {
      entries.push(item.detailed
 ? { label: say("Revenir \u00e0 la fiche simple", "Back to the simple sheet"), icon: "minus", action: () => controller.setWbDetailed(itemId, false) }
 : { label: say("Plus de rubriques pour cette fiche", "More fields for this sheet"), icon: "plus", className: "wb-sheet-detail", action: () => controller.setWbDetailed(itemId, true) });
    }
  }
  entries.push(
    { label: t("wbDuplicateTitle"), icon: "copy", action: duplicate },
    { label: say("Exporter en Word", "Export to Word"), icon: "exportFile", className: "wb-sheet-export-docx", action: () => void controller.exportWbItem(itemId, "docx") },
    { label: say("Exporter en PDF", "Export to PDF"), icon: "exportFile", action: () => void controller.exportWbItem(itemId, "pdf") },
    { label: say("Exporter en texte", "Export to text"), icon: "exportFile", className: "wb-sheet-export-txt", action: () => void controller.exportWbItem(itemId, "txt") },
    { label: say("Supprimer la fiche", "Delete sheet"), icon: "trash", danger: true, action: () => void controller.deleteItem(itemId, "world") }
  );

  const typeOptions = registry.categories().map((category) => ({ value: category.slug, label: category.label, icon: category.icon }));
  if (!registry.hasCategory(item.wbType)) typeOptions.unshift({ value: item.wbType, label: registry.labelFor(item.wbType), icon: registry.iconFor(item.wbType) });

  return (
    <div className="wb-header">
      <div id={"wbPortraitSection" + idSuffix} className="wb-head-portrait">
        {(item.image || !readMode) && (
          <button
     type="button"
     className="wb-portrait-btn"
     title={item.image ? say("Voir le portrait", "View portrait") : t("wbPortraitChoose")}
     aria-label={item.image ? say("Voir le portrait", "View portrait") : t("wbPortraitChoose")}
            onClick={() => (item.image ? setPortraitOpen(true) : choosePortrait())}
          >
     {item.image
       ? <img className="wb-portrait-img" src={item.image} alt="" draggable={false} />
       : <span className="wb-portrait-empty"><Icon name="plus" size={14} /><span>{t("wbPortraitLabel")}</span></span>}
   </button>
 )}
        <input
   ref={portraitInputRef}
   type="file"
          id={"wbPortraitInput" + idSuffix}
   accept="image/png,image/jpeg,image/webp,image/gif"
          style={{ display: "none" }}
   onChange={(event) => {
     const file = event.target.files?.[0];
     event.target.value = "";
     readPortrait(file);
   }}
        />
      </div>

      <div className="wb-head-main">
        <div className="wb-head-row">
          <EmojiPicker
     buttonId={"wbIconBtn" + idSuffix}
     buttonTitle={t("wbIconInputTitle")}
     value={registry.iconFor(item)}
     disabled={readMode}
     onSelect={(icon) => controller.setWbIcon(itemId, icon)}
     imageValue={item.iconImage}
     onSelectImage={(image) => controller.setWbIconImage(itemId, image)}
          />
          <input
     type="text"
     id={"wbNameInput_live" + idSuffix}
     className="wb-title-input"
     value={nameDraft}
     title={nameDraft}
     readOnly={readMode}
     onChange={(event) => setNameDraft(event.target.value)}
     onKeyDown={blurOnEnter}
     onBlur={commitRename}
          />
          <PopMenu id={"wbSheetMenu" + idSuffix} label={say("Autres actions", "More actions")} entries={entries} size={16} />
        </div>
        <div className="wb-head-row">
          {readMode
     ? <span className="wb-head-type">{registry.labelFor(item.wbType)}</span>
     : <Select id={"wbTypeSelect" + idSuffix} className="wb-head-type" ariaLabel={say("Type de fiche", "Sheet type")} value={item.wbType} options={typeOptions} onChange={(slug) => void controller.setWbType(itemId, slug)} />}
   <label className="wb-color-label" title={t("wbColorLabel")}>
     <input type="color" id={"wbColorInput" + idSuffix} value={registry.colorFor(item)} disabled={readMode} onChange={(event) => controller.setWbColor(itemId, event.target.value)} />
   </label>
   <button
     type="button"
     id={"wbReadModeBtn" + idSuffix}
     className={"wb-readmode-btn" + (readMode ? " active" : "")}
     title={t("wbReadModeTitle")}
     aria-pressed={readMode}
     onClick={() => controller.toggleReadMode(itemId)}
          >
     <Icon name={readMode ? "pencil" : "eye"} size={14} /> <span>{readMode ? say("Modifier", "Edit") : say("Lire", "Read")}</span>
   </button>
 </div>
      </div>

      <div className="wb-head-lines">
        {(!readMode || currentAliases !== "") && (
   <div id={"wbAliasesSection" + idSuffix} className="wb-head-line">
     <label className="wb-label" htmlFor={"wbAliasesInput" + idSuffix}>{t("wbAliasesLabel")}</label>
     {readMode ? (
       <span className="wb-read-text">{currentAliases}</span>
     ) : (
       <input
  type="text"
         id={"wbAliasesInput" + idSuffix}
  className="wb-input"
         value={aliasesDraft}
  placeholder={t("wbAliasesPlaceholder")}
         title={t("wbAliasesHint")}
  onChange={(event) => setAliasesDraft(event.target.value)}
  onKeyDown={blurOnEnter}
         onBlur={commitAliases}
       />
     )}
          </div>
        )}
        {(!readMode || tags.length > 0) && (
   <div id={"wbTagsSection" + idSuffix} className="wb-head-line">
            <label className="wb-label" htmlFor={"wbTagsInput" + idSuffix}>{t("wbTagsLabel")}</label>
     <div className="wb-tags">
       {tags.map((tag, index) => (
  <span key={tag} className="wb-tag-chip">
    <span className="wb-tag-text">{tag}</span>
    {!readMode && (
      <button type="button" className="wb-tag-remove" title={t("wbTagRemove").replace("{tag}", tag)} aria-label={t("wbTagRemove").replace("{tag}", tag)} onClick={() => removeTag(index)}>
 <Icon name="close" size={10} />
      </button>
    )}
  </span>
       ))}
{!readMode && (
         <input
    type="text"
    id={"wbTagsInput" + idSuffix}
    className="wb-input wb-tags-input"
    value={tagDraft}
    placeholder={t("wbTagsPlaceholder")}
    onChange={(event) => setTagDraft(event.target.value)}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === ",") {
        event.preventDefault();
        commitTag();
      } else if (event.key === "Backspace" && tagDraft === "" && tags.length > 0) {
        event.preventDefault();
 removeTag(tags.length - 1);
      }
    }}
    onBlur={commitTag}
  />
       )}
     </div>
          </div>
 )}
 {portraitError !== "" && <div className="wb-sheet-rel-error">{portraitError}</div>}
      </div>

      <Modal
        open={portraitOpen && Boolean(item.image)}
        title={item.name}
 onCancel={() => setPortraitOpen(false)}
 footer={
   <>
     {!readMode && (
       <>
         <button type="button" className="wb-portrait-remove" onClick={() => { setPortraitOpen(false); controller.setWbImage(itemId, undefined); }}>{t("wbPortraitRemove")}</button>
         <button type="button" onClick={choosePortrait}>{t("wbPortraitChange")}</button>
       </>
     )}
     <button type="button" onClick={() => setPortraitOpen(false)}>{t("close")}</button>
   </>
 }
      >
 <img className="wb-portrait-full" src={item.image} alt="" />
      </Modal>
    </div>
  );
}
