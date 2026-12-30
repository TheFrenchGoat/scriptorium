// src/renderer/components/editor/WbSheet.tsx
// Une fiche World Building : en-tete, onglets, puis rubriques, relations et
// « Au fil de l histoire » (chacun dans son fichier WbSheet*.tsx).
//
// La propriete `name` contient l IDENTIFIANT stable de la fiche (cle de
// `data.world`) ; le nom affiche vient de `item.name`.
// La propriete `compact` sert au panneau lateral : mise en page resserree et
// identifiants HTML suffixes, car la meme fiche peut etre ouverte en onglet.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import type { EditorController } from "./useEditorController";
import { HISTORY_FIELDS, WbSheetFields } from "./WbSheetFields";
import { WbSheetHeader } from "./WbSheetHeader";
import { sheetRelationsOf, WbSheetRelations } from "./WbSheetRelations";
import { useWbSheetFold } from "./WbSheetSection";
import "./wb-cards-folders.css";
import "./wb-sheet.css";
import { sheetEventsOf, sheetMentionsOf, WbSheetStory } from "./WbSheetStory";

export interface WbSheetProps {
  controller: EditorController;
  /** Identifiant stable de la fiche. */
  name: string;
  /** Affichage resserre (panneau lateral). */
  compact?: boolean;
}

const SHEET_TAB_KEY = "scriptorium.wbSheet.tab";
const SHEET_TAB_EVENT = "scriptorium:wb-sheet-tab";
const SHEET_TABS = [
  { id: "profile", label: "wbSheetTabProfile" },
  { id: "relations", label: "wbSheetTabRelations" },
  { id: "history", label: "wbSheetTabHistory" },
  { id: "all", label: "wbSheetTabAll" }
] as const;

function readSheetTab(): string {
  try {
    const saved = window.localStorage.getItem(SHEET_TAB_KEY);
    // « Apparitions » fait maintenant partie de « Au fil de l histoire ».
    if (saved === "mentions") return "history";
    return SHEET_TABS.some((tab) => tab.id === saved) ? String(saved) : "profile";
  } catch {
    return "profile";
  }
}

function saveSheetTab(id: string): void {
  try {
    window.localStorage.setItem(SHEET_TAB_KEY, id);
  } catch {
    // Stockage indisponible : onglet non memorise.
  }
  window.dispatchEvent(new CustomEvent(SHEET_TAB_EVENT));
}

export function WbSheet({ controller, name: itemId, compact = false }: WbSheetProps): React.ReactElement | null {
  const { t, lang } = useI18n();
  const [sheetTab, setSheetTab] = useState<string>(readSheetTab);
  const fold = useWbSheetFold();
  // Toutes les fiches affichees suivent le meme onglet.
  useEffect(() => {
    const sync = (): void => setSheetTab(readSheetTab());
    window.addEventListener(SHEET_TAB_EVENT, sync);
    return () => window.removeEventListener(SHEET_TAB_EVENT, sync);
  }, []);

  const item = controller.data().world[itemId];
  if (!item) return null;

  const readMode = Boolean(item.readMode);
  const idSuffix = compact ? "_panel" : "";
  const shows = (tab: string): boolean => sheetTab === "all" || sheetTab === tab;
  const showsField = (key: string): boolean => shows(HISTORY_FIELDS.includes(key) ? "history" : "profile");

  const relations = sheetRelationsOf(controller, itemId).length;
  const isEmpty = readMode
    && !controller.registry.fieldsOf(item).some((field) => showsField(field.key) && (item.content[field.key] || "").trim() !== "")
    && !(shows("relations") && relations > 0)
    && !(shows("history") && ((item.states ?? []).length > 0 || sheetEventsOf(controller, itemId).length > 0 || sheetMentionsOf(controller, itemId).length > 0));

  return (
    <div className={"wb-container" + (compact ? " wb-container-compact" : "")}>
      <WbSheetHeader key={itemId} controller={controller} itemId={itemId} item={item} readMode={readMode} compact={compact} idSuffix={idSuffix} />

      <div className="wb-sheet-tabs" role="tablist">
        {SHEET_TABS.map((tab) => (
          <button
     key={tab.id}
     type="button"
     role="tab"
     data-sheet-tab={tab.id}
     aria-selected={sheetTab === tab.id}
     className={"wb-sheet-tab" + (sheetTab === tab.id ? " is-active" : "")}
     onClick={() => saveSheetTab(tab.id)}
   >
     {t(tab.label)}
   </button>
        ))}
      </div>

      {isEmpty && <p className="wb-sheet-rel-empty">{lang === "en" ? "Nothing written here yet." : "Rien n\u2019est encore \u00e9crit ici."}</p>}

      <WbSheetFields controller={controller} itemId={itemId} item={item} readMode={readMode} idSuffix={idSuffix} fold={fold} shows={showsField} />

      {(!readMode || relations > 0) && (
 <WbSheetRelations key={"relations-" + itemId} controller={controller} itemId={itemId} readMode={readMode} idSuffix={idSuffix} fold={fold} hidden={!shows("relations")} />
      )}

      <WbSheetStory key={"story-" + itemId} controller={controller} itemId={itemId} readMode={readMode} idSuffix={idSuffix} fold={fold} hidden={!shows("history")} />
    </div>
  );
}
