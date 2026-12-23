// src/renderer/components/editor/BookPlan.tsx
// Plan du livre (1.8) : une carte par chapitre (ou par scene), au-dessus du texte.

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { Select } from "../common/Select";
import { CHAPTER_STATUSES, chapterColorOf, chapterStatusOf } from "../../lib/chapter-status";
import { chapterStatusText } from "./ChapterStatusMenu";
import { getCachedChapterWordCounts } from "../../lib/project-word-cache";
import { getSceneDisplaySubtitle, getSceneDisplayTitle } from "../../lib/screenplay";
import { closeWbWorkspace } from "../../lib/wb-workspace";
import type { ChapterStatus } from "../../../shared/types";
import type { EditorController } from "./useEditorController";
import "./book-plan.css";

const E = String.fromCharCode(233);

interface SummaryProps {
  value: string;
  label: string;
  onSave: (text: string) => void;
}

// Enregistre peu apres la frappe, a la sortie de la case et a la fermeture.
function Summary({ value, label, onSave }: SummaryProps): React.ReactElement {
  const [draft, setDraft] = useState(value);
  const state = useRef({ draft: value, saved: value, onSave });
  const timer = useRef<number | null>(null);
  state.current.onSave = onSave;

  const flush = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (state.current.draft === state.current.saved) return;
    state.current.saved = state.current.draft;
    state.current.onSave(state.current.draft);
  };

  useEffect(() => () => flush(), []);

  useEffect(() => {
    setDraft(value);
    state.current.draft = value;
    state.current.saved = value;
  }, [value]);

  return (
    <textarea
      className="book-plan-summary"
      aria-label={label}
      placeholder={label}
      maxLength={2000}
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        state.current.draft = next;
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 500);
      }}
      onBlur={flush}
    />
  );
}

export interface BookPlanProps {
  controller: EditorController;
  workspaceOpen: boolean;
  onClose: () => void;
}

export function BookPlan({ controller, workspaceOpen, onClose }: BookPlanProps): React.ReactElement | null {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const [dragged, setDragged] = useState<string | null>(null);
  const data = controller.data();
  const isScreenplay = controller.isScreenplayProject();
  const docKey = String(controller.activeType()) + ":" + String(controller.activeTab());
  const firstDocKey = useRef(docKey);
  const wasWorkspaceOpen = useRef(workspaceOpen);

  useEffect(() => {
    closeWbWorkspace();
  }, []);

  useEffect(() => {
    if (docKey !== firstDocKey.current) onClose();
  }, [docKey, onClose]);

  useEffect(() => {
    if (workspaceOpen && !wasWorkspaceOpen.current) onClose();
    wasWorkspaceOpen.current = workspaceOpen;
  }, [workspaceOpen, onClose]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector(".modal, .modal-overlay, .modal-backdrop")) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const host = document.querySelector<HTMLElement>(".editor-area");
  if (!host) return null;

  const screenplay = data.screenplay;
  const scenes = screenplay?.scenes ?? [];
  const sceneLanguage = screenplay?.settings.conventionLanguage ?? (en ? "en" : "fr");
  const counts: Record<string, number> = isScreenplay ? {} : getCachedChapterWordCounts(data);

  // Personnages cites, par chapitre ou par scene.
  const cast = new Map<string, string[]>();
  for (const [id, item] of Object.entries(data.world)) {
    if (!item || item.wbType !== "character") continue;
    const places = isScreenplay
      ? controller.scenesContaining(id).map((scene) => scene.id)
      : controller.chaptersContaining(id);
    for (const place of places) cast.set(place, (cast.get(place) ?? []).concat([item.name]));
  }

  const cards = isScreenplay
    ? scenes.map((scene, index) => ({
        key: scene.id,
        title: getSceneDisplayTitle(scene, index, sceneLanguage),
        subtitle: getSceneDisplaySubtitle(scene, sceneLanguage) ?? ""
      }))
    : Object.keys(data.chapters).map((name) => ({ key: name, title: name, subtitle: "" }));

  const reorder = (from: number, to: number): void => {
    if (from < 0 || to < 0 || from >= cards.length || to >= cards.length || from === to) return;
    const order = cards.map((card) => card.key);
    const moved = order.splice(from, 1);
    order.splice(to, 0, ...moved);
    if (isScreenplay) controller.reorderScenes(order);
    else controller.reorderSidebar("chapter", order);
  };

  const open = (key: string): void => {
    controller.openItem(key, isScreenplay ? "scene" : "chapter");
    onClose();
  };

  const heading = isScreenplay
    ? (en ? "Scene board" : "Plan des sc" + String.fromCharCode(232) + "nes")
    : (en ? "Book outline" : "Plan du livre");
  const summaryLabel = en ? "Summary" : "R" + E + "sum" + E;
  const wordsLabel = en ? "words" : "mots";

  return createPortal(
    <div className="book-plan" role="region" aria-label={heading}>
      <div className="book-plan-header">
        <span className="book-plan-heading">{heading}</span>
        <button type="button" className="book-plan-close" title={en ? "Close" : "Fermer"} aria-label={en ? "Close" : "Fermer"} onClick={onClose}>
          <Icon name="close" size={14} />
        </button>
      </div>
      <ol className="book-plan-grid">
        {cards.map((card, index) => {
          const meta = data.chapterMeta?.[card.key];
          const names = cast.get(card.key) ?? [];
          return (
            <li
              key={card.key}
              className="book-plan-card"
              style={isScreenplay ? undefined : { borderTopColor: chapterColorOf(meta) }}
              onDragOver={(event) => {
                if (dragged !== null) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged !== null) reorder(cards.findIndex((entry) => entry.key === dragged), index);
                setDragged(null);
              }}
            >
              <div
                className="book-plan-card-head"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", card.key);
                  setDragged(card.key);
                }}
                onDragEnd={() => setDragged(null)}
              >
                <span className="book-plan-number">{index + 1}</span>
                <button type="button" className="book-plan-title" onClick={() => open(card.key)}>{card.title}</button>
                <button type="button" className="book-plan-move book-plan-previous" disabled={index === 0} title={en ? "Move earlier" : "Avancer"} aria-label={en ? "Move earlier" : "Avancer"} onClick={() => reorder(index, index - 1)}>
                  <Icon name="arrowLeft" size={12} />
                </button>
                <button type="button" className="book-plan-move book-plan-next" disabled={index === cards.length - 1} title={en ? "Move later" : "Reculer"} aria-label={en ? "Move later" : "Reculer"} onClick={() => reorder(index, index + 1)}>
                  <Icon name="arrowRight" size={12} />
                </button>
              </div>
              {isScreenplay ? (
                <div className="book-plan-info">{card.subtitle}</div>
              ) : (
                <>
                  <div className="book-plan-info">{String(counts[card.key] ?? 0) + " " + wordsLabel}</div>
                  <Select
                    block
                    ariaLabel={t("chapterStatusMenuTitle")}
                    value={chapterStatusOf(meta)}
                    options={CHAPTER_STATUSES.map((status) => ({ value: status, label: chapterStatusText(t, status) }))}
                    onChange={(value) => controller.setChapterMeta(card.key, { status: value as ChapterStatus })}
                  />
                  <Summary
                    value={meta?.summary ?? ""}
                    label={summaryLabel}
                    onSave={(text) => controller.setChapterMeta(card.key, { summary: text.trim() ? text : null })}
                  />
                </>
              )}
              {names.length > 0 && (
                <div className="book-plan-cast">
                  {names.map((name) => <span key={name} className="book-plan-chip">{name}</span>)}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>,
    host
  );
}
