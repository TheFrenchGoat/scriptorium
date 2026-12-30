// src/renderer/components/editor/WbSheetStory.tsx
// « Au fil de l histoire » : ce qui change pour la fiche, ses evenements de la
// frise et les chapitres ou scenes ou elle apparait.
import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { goToMention } from "../../lib/go-to-mention";
import { sortEvents } from "../../lib/wb-timeline";
import { openWbTimelineFor } from "../../lib/wb-workspace";
import type { WbTimelineEvent } from "../../../shared/types";
import type { EditorController } from "./useEditorController";
import { WbEventDialog } from "./WbEventDialog";
import { WbSheetSection, type WbSheetFold } from "./WbSheetSection";
import { WbStates } from "./WbStates";

interface WbSheetStoryProps {
  controller: EditorController;
  itemId: string;
  readMode: boolean;
  idSuffix: string;
  fold: WbSheetFold;
  hidden: boolean;
}

export function sheetEventsOf(controller: EditorController, itemId: string): WbTimelineEvent[] {
  return sortEvents(controller.data().wbTimeline ?? []).filter((event) => Array.isArray(event.itemIds) && event.itemIds.includes(itemId));
}

interface MentionPlace {
  key: string;
  label: string;
  count: number;
  open: () => void;
}

export function sheetMentionsOf(controller: EditorController, itemId: string): MentionPlace[] {
  return controller.chaptersContaining(itemId)
    .map((chapter): MentionPlace => ({
      key: chapter,
      label: chapter,
      count: controller.mentionCountInChapter(itemId, chapter),
      open: () => goToMention(controller, chapter, itemId)
    }))
    .concat(controller.scenesContaining(itemId).map((scene) => ({
      key: scene.id,
      label: scene.title,
      count: controller.mentionCountInScene(itemId, scene.id),
      open: () => controller.openItem(scene.id, "scene")
    })));
}

export function WbSheetStory({ controller, itemId, readMode, idSuffix, fold, hidden }: WbSheetStoryProps): React.ReactElement {
  const { t, lang } = useI18n();
  const events = sheetEventsOf(controller, itemId);
  const places = sheetMentionsOf(controller, itemId);
  const screenplay = controller.isScreenplayProject();
  // undefined : fenetre fermee ; null : nouvel evenement.
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const total = places.reduce((sum, place) => sum + place.count, 0);
  const max = Math.max(1, ...places.map((place) => place.count));
  const hasStates = (controller.wbItem(itemId)?.states ?? []).length > 0;

  return (
    <>
      {(!readMode || hasStates) && (
        <div className="wb-sheet-section" style={hidden ? { display: "none" } : undefined}>
          <WbStates controller={controller} itemId={itemId} readMode={readMode} />
        </div>
      )}

      {(!readMode || events.length > 0) && (
        <WbSheetSection id={"wbTimelineSection" + idSuffix} name="timeline" label={t("wbSheetTlLabel")} fold={fold} count={events.length} hidden={hidden}>
   {events.length === 0 ? (
     <div className="wb-sheet-rel-empty">{t("wbSheetTlNone")}</div>
          ) : (
     <ul className="wb-sheet-tl-list">
       {events.map((event) => (
         <li key={event.id} className="wb-sheet-tl-row" style={{ borderLeftColor: event.color || "var(--accent)" }}>
    <button type="button" className="wb-sheet-tl-btn" title={readMode ? t("wbSheetTlOpen") : t("wbTlModalEdit")} onClick={() => (readMode ? openWbTimelineFor(itemId) : setEditing(event.id))}>
      <span className="wb-sheet-tl-date">{event.dateLabel || t("wbTlNoDate")}</span>
      <span className="wb-sheet-tl-title">{event.title || t("wbTlUntitled")}</span>
           </button>
         </li>
       ))}
     </ul>
          )}
          <div className="wb-sheet-tl-actions">
     {!readMode && (
       <button type="button" className="wb-sheet-rel-open wb-sheet-tl-add" onClick={() => setEditing(null)}>
  <Icon name="plus" size={14} /> {lang === "en" ? "Add an event" : "Ajouter un \u00e9v\u00e9nement"}
       </button>
     )}
     <button type="button" className="wb-sheet-rel-open wb-sheet-tl-open" onClick={() => openWbTimelineFor(itemId)}>
       <Icon name="timeline" size={14} /> {t("wbSheetTlOpen")}
     </button>
          </div>
        </WbSheetSection>
      )}

      {(!readMode || places.length > 0) && (
 <WbSheetSection id={"wbMentionsSection" + idSuffix} name="mentions" label={t("wbMentionedInLabel")} fold={fold} hidden={hidden}>
          {places.length === 0 ? (
     <div className="wb-sheet-rel-empty">{t(screenplay ? "wbMentionedInNoneScenes" : "wbMentionedInNone")}</div>
   ) : (
            <>
       <div className="wb-mentions-summary">
         <div className="wb-mention-stat">
    <span className="wb-mention-stat-value">{total}</span>{" "}
    <span className="wb-mention-stat-label">{t("wbMentionsStatTotal")}</span>
         </div>
  {places.length > 1 && [
    { label: t("wbMentionsStatFirst"), value: places[0].label },
    { label: t("wbMentionsStatLast"), value: places[places.length - 1].label }
         ].map((stat) => (
           <div key={stat.label} className="wb-mention-stat">
      <span className="wb-mention-stat-label">{stat.label}</span>{" "}
      <span className="wb-mention-stat-value" title={stat.value}>{stat.value}</span>
    </div>
  ))}
       </div>
       <ul className="wb-mentions-list">
         {places.map((place) => (
           <li key={place.key} className="wb-mentioned-entry">
      <button type="button" className="wb-mentioned-chapter-btn" title={screenplay ? undefined : t("wbMentionsGoTitle")} onClick={place.open}>
 <Icon name={screenplay ? "clapperboard" : "book"} size={14} /> <span className="wb-mentioned-name">{place.label}</span>
      </button>
      <span className="wb-mention-bar" aria-hidden="true">
 <span className="wb-mention-bar-fill" style={{ width: String(Math.max(4, Math.round((place.count / max) * 100))) + "%" }} />
      </span>
      <span className="wb-mention-count" title={t("wbMentionsCountTitle")}>{place.count}</span>
           </li>
  ))}
       </ul>
     </>
          )}
        </WbSheetSection>
      )}

      {editing !== undefined && (
        <WbEventDialog key={editing ?? "new"} controller={controller} eventId={editing} itemIds={[itemId]} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}
