// src/renderer/components/editor/WbCard.tsx
// Une carte de l atelier : bandeau de couleur, portrait, nom, type, alias,
// etiquettes et rubriques les plus utiles.
import React from "react";
import { useI18n } from "../../i18n";
import type { WbItem } from "../../../shared/types";
import type { CardSize } from "../../lib/wb-cards-settings";
import { wbExcerpt, wbTagsOf } from "../../lib/wb-view";
import { WbIconContent } from "../common/WbItemIcon";
import type { EditorController } from "./useEditorController";

/** Nombre de rubriques affichees et longueur de chaque extrait. */
const LIMITS: Record<CardSize, { count: number; length: number }> = {
  small: { count: 1, length: 60 },
  medium: { count: 3, length: 120 },
  large: { count: 4, length: 240 }
};

interface WbCardProps {
  controller: EditorController;
  item: WbItem;
  size: CardSize;
  selected: boolean;
  /** Ce qui correspond a la recherche, si ce n est pas le nom. */
  hit: string;
  onClick: (event: React.MouseEvent) => void;
  onOpen: () => void;
}

export function WbCard({ controller, item, size, selected, hit, onClick, onOpen }: WbCardProps): React.ReactElement {
  const { t } = useI18n();
  const { registry } = controller;
  const limits = LIMITS[size];
  const excerpt = wbExcerpt(registry, controller.data().world ?? {}, item, limits.count, limits.length);
  const aliases = (item.aliases ?? []).filter((alias) => alias.trim());
  const tags = wbTagsOf(item);

  return (
    <button
      type="button"
      aria-pressed={selected}
      className={"wb-card" + (selected ? " selected" : "")}
      style={{ "--wb-card-color": registry.colorFor(item) } as React.CSSProperties}
      title={t("wbCardsCardTitle")}
      onClick={onClick}
      onAuxClick={(event) => {
        if (event.button !== 1) return;
        event.preventDefault();
        onOpen();
      }}
      onMouseDown={(event) => { if (event.button === 1) event.preventDefault(); }}
    >
      <span className="wb-card-band" />
      {item.image && size !== "small" && <span className="wb-card-portrait"><img src={item.image} alt="" draggable={false} /></span>}
      <span className="wb-card-head">
        <span className="wb-card-icon"><WbIconContent icon={registry.iconFor(item)} image={item.iconImage} /></span>
        <span className="wb-card-titles">
          <span className="wb-card-name">{item.name}</span>
          <span className="wb-card-type">{registry.labelFor(item.wbType)}</span>
        </span>
      </span>
      {hit && <span className="wb-card-hit">{hit}</span>}
      {aliases.length > 0 && <span className="wb-card-aliases">{aliases.map((alias) => "\u00ab " + alias + " \u00bb").join(", ")}</span>}
      {tags.length > 0 && (
 <span className="wb-tags wb-card-tags">{tags.map((tag) => <span key={tag} className="wb-tag-chip">{tag}</span>)}</span>
      )}
      {excerpt.lines.length > 0 ? (
        <span className="wb-card-excerpt">
          {excerpt.lines.map((line) => (
            <span key={line.key} className="wb-card-field">
       <span className="wb-card-field-label">{line.label}</span>
       <span className="wb-card-field-value">{line.value}</span>
     </span>
   ))}
        </span>
      ) : (
 <span className="wb-card-excerpt wb-card-excerpt-empty">{excerpt.filled === 0 ? t("wbCardsNoContent") : ""}</span>
      )}
      {excerpt.total > 0 && (
        <span className="wb-card-footer">
   <span className={"wb-card-filled" + (excerpt.filled === excerpt.total ? " complete" : "")} title={t("wbCardsFilledTitle")}>
     {t("wbCardsFilled", { filled: excerpt.filled, total: excerpt.total })}
   </span>
        </span>
      )}
    </button>
  );
}
