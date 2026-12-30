// src/renderer/components/editor/WbMapPlacing.tsx
// Fiches a poser sur la carte : lieux d abord, puis tous les autres types
// (personnages, factions, creatures...), avec une recherche.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import type { WbPoint } from "../../../shared/wb-map";
import { foldText, wbSearchHit, wbTypeSlugs } from "../../lib/wb-view";
import { Select } from "../common/Select";
import type { EditorController } from "./useEditorController";

const ALL = "__all__";
/** A partir de ce nombre de fiches, une case de recherche apparait. */
const SEARCH_FROM = 8;

interface WbMapPlacingProps {
  controller: EditorController;
  pins: Record<string, WbPoint>;
  placing: string | null;
  onPlace: (itemId: string | null) => void;
}

export function WbMapPlacing({ controller, pins, placing, onPlace }: WbMapPlacingProps): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === "en" ? en : fr);
  const [type, setType] = useState("place");
  const [query, setQuery] = useState("");
  const { registry } = controller;
  const world = controller.data().world ?? {};
  const items = Object.values(world);
  const used = wbTypeSlugs(registry, items).filter((slug) => slug === "place" || items.some((item) => item.wbType === slug));
  const active = type === ALL || used.includes(type) ? type : "place";
  const ofType = items.filter((item) => active === ALL || item.wbType === active);
  const free = ofType.filter((item) => !pins[item.id]);
  const searchable = free.length > SEARCH_FROM;
  const needle = searchable ? foldText(query.trim()) : "";
  const shown = free
    .filter((item) => wbSearchHit(registry, world, item, needle) !== null)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));

  return (
    <div className="wb-map-section">
      <span className="wb-map-label">{say("Fiches \u00e0 placer", "Sheets to put")}</span>
      <Select
        block
        className="wb-map-select wb-map-type"
        ariaLabel={say("Type de fiches \u00e0 placer", "Type of sheets to put")}
        value={active}
        options={[
          { value: ALL, label: t("wbPanelFilterAll") },
   ...used.map((slug) => ({ value: slug, label: registry.labelFor(slug), icon: registry.iconFor(slug) }))
        ]}
 onChange={(value) => { setType(value); setQuery(""); onPlace(null); }}
      />
      {searchable && (
        <input
   type="search"
   className="wb-map-name-input"
   placeholder={t("wbPanelSearchPlaceholder")}
   aria-label={t("wbPanelSearchPlaceholder")}
   value={query}
   onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {ofType.length === 0 && (
        <span>{active === "place" ? say("Cr\u00e9ez d\u2019abord une fiche de lieu.", "Create a place sheet first.") : t("wbPanelNoSheets")}</span>
      )}
      {ofType.length > 0 && free.length === 0 && <span>{say("Tout est plac\u00e9.", "All placed.")}</span>}
      {free.length > 0 && shown.length === 0 && <span>{t("wbPanelNoResults")}</span>}
      <div className="wb-map-grid wb-map-places">
 {shown.map((item) => (
          <button
            key={item.id}
     type="button"
            data-place={item.id}
     className={"wb-map-btn" + (placing === item.id ? " is-active" : "")}
     title={item.name}
     onClick={() => onPlace(placing === item.id ? null : item.id)}
   >
     {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}
