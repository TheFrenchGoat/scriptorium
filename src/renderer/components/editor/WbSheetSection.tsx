// src/renderer/components/editor/WbSheetSection.tsx
// Section repliable d une fiche (titre, nombre, contenu) et outils communs aux
// morceaux de la fiche : sections repliees memorisees, ouverture d une fiche liee.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { WbIconContent } from "../common/WbItemIcon";
import type { SearchSelectOption } from "../common/SearchSelect";
import type { WbItem } from "../../../shared/types";
import type { EditorController } from "./useEditorController";
import { openWbPanel } from "../../lib/wb-panel";

const FOLDED_KEY = "scriptorium.wbSheet.folded";

function readFolded(): string[] {
  try {
    return (window.localStorage.getItem(FOLDED_KEY) || "").split(",").filter((part) => part !== "");
  } catch {
    return [];
  }
}

export interface WbSheetFold {
  isFolded(key: string): boolean;
  toggle(key: string): void;
}

/** Sections repliees, memorisees d une fiche a l autre. */
export function useWbSheetFold(): WbSheetFold {
  const [folded, setFolded] = useState<string[]>(readFolded);
  return {
    isFolded: (key) => folded.includes(key),
    toggle: (key) => {
      const next = folded.includes(key) ? folded.filter((entry) => entry !== key) : folded.concat([key]);
      setFolded(next);
      try {
        window.localStorage.setItem(FOLDED_KEY, next.join(","));
      } catch {
 // Stockage indisponible : les sections seront ouvertes au prochain lancement.
      }
    }
  };
}

export function WbFoldButton({ fold, name }: { fold: WbSheetFold; name: string }): React.ReactElement {
  const { t } = useI18n();
  const closed = fold.isFolded(name);
  const label = closed ? t("wbSheetUnfold") : t("wbSheetFold");
  return (
    <button type="button" className="wb-sheet-fold" data-fold={name} aria-expanded={!closed} title={label} aria-label={label} onClick={() => fold.toggle(name)}>
      <Icon name={closed ? "chevronRight" : "chevronDown"} size={14} />
    </button>
  );
}

interface WbSheetSectionProps {
  id: string;
  name: string;
  label: string;
  fold: WbSheetFold;
  count?: number;
  hidden?: boolean;
  children: React.ReactNode;
}

export function WbSheetSection({ id, name, label, fold, count = 0, hidden, children }: WbSheetSectionProps): React.ReactElement {
  return (
    <div id={id} className={"wb-sheet-section wb-sheet-foldable" + (fold.isFolded(name) ? " is-folded" : "")} style={hidden ? { display: "none" } : undefined}>
      <div className="wb-form-group">
 <div className="wb-sheet-section-head">
          <WbFoldButton fold={fold} name={name} />
   <label className="wb-label">{label}</label>
   {count > 0 && <span className="wb-sheet-section-count">{count}</span>}
 </div>
        {children}
      </div>
    </div>
  );
}

/** Ouvre une fiche liee : panneau (clic) ou onglet (Ctrl+clic, clic molette). */
export function openWbLinked(controller: EditorController, id: string, inTab: boolean): void {
  if (!controller.wbItem(id)) return;
  if (inTab) controller.openItem(id, "world");
  else openWbPanel(id);
}

/** Pastille cliquable d une fiche liee. */
export function WbLinkedItem({ controller, id, className }: { controller: EditorController; id: string; className: string }): React.ReactElement {
  const { t } = useI18n();
  const item = controller.wbItem(id);
  return (
    <button
      type="button"
      className={className}
      title={t("wbReferenceOpenTitle")}
      disabled={!item}
      onClick={(event) => openWbLinked(controller, id, event.ctrlKey || event.metaKey)}
      onMouseDown={(event) => { if (event.button === 1) event.preventDefault(); }}
      onAuxClick={(event) => {
 if (event.button !== 1) return;
        event.preventDefault();
        openWbLinked(controller, id, true);
      }}
    >
      {item ? (
        <span className="wb-sheet-rel-icon"><WbIconContent icon={controller.registry.iconFor(item)} image={item.iconImage} /></span>
      ) : (
 <Icon name="warning" size={12} />
      )}
      <span className="wb-sheet-rel-name">{item ? item.name : t("wbReferenceMissing")}</span>
    </button>
  );
}

/** Fiches proposees dans un menu : icone ou photo, groupees par type puis par nom. */
export function wbItemChoices(controller: EditorController, keep: (item: WbItem, id: string) => boolean): SearchSelectOption[] {
  const compare = (a: string, b: string): number => a.localeCompare(b, undefined, { sensitivity: "base" });
  return Object.entries(controller.data().world)
    .filter(([id, item]) => Boolean(item) && keep(item, id))
    .map(([id, item]) => ({
      value: id,
      label: item.name,
      icon: controller.registry.iconFor(item),
      image: item.iconImage,
      group: controller.registry.labelFor(item.wbType)
    }))
    .sort((a, b) => compare(a.group, b.group) || compare(a.label, b.label));
}
