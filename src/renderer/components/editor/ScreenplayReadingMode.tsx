// src/renderer/components/editor/ScreenplayReadingMode.tsx
// Mode lecture d'un scenario : les pages du PDF, a l'ecran.
//
// Tout le scenario est mis en page une fois, avec les colonnes du
// navigateur : une colonne est une page. L'agrandissement est un simple
// effet de loupe, donc les pages et la duree ne changent jamais.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useI18n } from '../../i18n';
import {
  loadReadingPosition,
  loadReadingPrefs,
  mapText,
  saveReadingPosition,
  saveReadingPrefs,
  type ReadingPrefs
} from '../../lib/reading';
import { screenplayPageCss } from '../../lib/screenplay-print';
import {
  TITLE_PAGE_ID,
  buildScriptReading,
  editScriptPlace,
  scriptSheet,
  type ScriptPlace
} from '../../lib/screenplay-reading';
import type { ProjectData } from '../../../shared/types';
import { READER_TEXTS, ReaderFrame, ReaderSize, ReaderThemes, formatMinutes, type ReaderPanel } from './ReaderFrame';
import type { EditorController } from './useEditorController';

const SHEET_GAP = 28;
const ZOOM = { min: 1, max: 2, step: 0.1 };

export interface ScreenplayReadingModeProps {
  controller: EditorController;
  screenplay: NonNullable<ProjectData['screenplay']>;
  onClose: () => void;
}

export function ScreenplayReadingMode({ controller, screenplay, onClose }: ScreenplayReadingModeProps): React.ReactElement {
  const { lang } = useI18n();
  const text = lang === 'en' ? READER_TEXTS.en : READER_TEXTS.fr;
  const project = controller.projectName;

  const [script] = useState(() => buildScriptReading(project, screenplay));
  const [settings] = useState(() => ({ ...screenplay.settings }));
  const sheet = useMemo(() => scriptSheet(settings.pageFormat), [settings.pageFormat]);
  const step = sheet.width + SHEET_GAP;
  const content = useMemo(() => ({ __html: script.html }), [script.html]);

  const [prefs, setPrefs] = useState<ReadingPrefs>(loadReadingPrefs);
  const [place, setPlace] = useState<ScriptPlace | null>(null);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [role, setRole] = useState<string | null>(null);
  const [glide, setGlide] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const flowRef = useRef<HTMLDivElement | null>(null);

  // Page entiere a l'ecran, puis loupe ; jamais plus large que l'ecran.
  const fit = Math.min(stageSize.height / sheet.height, stageSize.width / sheet.width);
  const scale = Math.max(0.2, Math.min(fit * prefs.scriptZoom, stageSize.width / sheet.width));
  const perView = (2 * sheet.width + SHEET_GAP) * scale <= stageSize.width ? 2 : 1;
  const start = Math.floor(page / perView) * perView;
  const lastStart = Math.floor((pageCount - 1) / perView) * perView;
  const titlePages = script.hasTitlePage ? 1 : 0;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (): void => {
      // offset* : la barre de defilement eventuelle ne change pas la mesure.
      setStageSize((old) =>
        old.width === stage.offsetWidth && old.height === stage.offsetHeight
   ? old
          : { width: stage.offsetWidth, height: stage.offsetHeight }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onLoaded = (): void => setFontsLoaded((value) => value + 1);
    document.fonts.addEventListener('loadingdone', onLoaded);
    return () => document.fonts.removeEventListener('loadingdone', onLoaded);
  }, []);

  /** Colonne d'un rectangle, sans tenir compte de la loupe. */
  const columnOf = useCallback(
    (rect: DOMRect | undefined): number => {
      const flow = flowRef.current;
      if (!flow || !rect) return 0;
      const box = flow.getBoundingClientRect();
      // Largeur exacte : arrondie, elle decalerait les dernieres pages.
      const ratio = box.width / sheet.textWidth || 1;
      return Math.max(0, Math.floor(((rect.left - box.left) / ratio + 1) / step));
    },
    [sheet.textWidth, step]
  );

  const pageOfPlace = useCallback(
    (wanted: ScriptPlace): number | null => {
      const element = flowRef.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(wanted.element)}"]`);
      if (!element) return null;
      const point = wanted.offset > 0 ? mapText(element).at(wanted.offset) : null;
      if (!point) return columnOf(element.getClientRects()[0]);
      const range = document.createRange();
      range.setStart(point.node, point.offset);
      range.setEnd(point.node, point.offset + 1);
      return columnOf(range.getClientRects()[0]);
    },
    [columnOf]
  );

  /** Premier paragraphe d'une page, et l'endroit ou il y commence. */
  const firstPlace = useCallback(
    (wanted: number): ScriptPlace | null => {
      const flow = flowRef.current;
      if (!flow) return null;
      const elements = Array.from(flow.querySelectorAll<HTMLElement>('[data-el]'));
      let low = 0;
      let high = elements.length - 1;
      const lastColumn = (element: HTMLElement): number => {
 const rects = element.getClientRects();
 return columnOf(rects[rects.length - 1]);
      };
      while (low < high) {
        const middle = (low + high) >> 1;
 if (lastColumn(elements[middle]) >= wanted) high = middle;
        else low = middle + 1;
      }
      const element = elements[low];
      if (!element) return null;
      const id = element.dataset.el ?? '';
      if (columnOf(element.getClientRects()[0]) >= wanted) return { element: id, offset: 0 };

      // Paragraphe commence a la page precedente.
      const map = mapText(element);
      let from = 0;
      let to = Math.max(0, map.length - 1);
      while (from < to) {
 const middle = (from + to) >> 1;
 const column = pageOfPlace({ element: id, offset: middle }) ?? 0;
        if (column >= wanted) to = middle;
 else from = middle + 1;
      }
      return { element: id, offset: from };
    },
    [columnOf, pageOfPlace]
  );

  const placeRef = useRef<ScriptPlace | null>(null);
  const goTo = useCallback(
    (next: ScriptPlace | null, nextPage: number, slide: boolean): void => {
      if (next) {
        placeRef.current = next;
        saveReadingPosition(project, { chapter: next.element, offset: next.offset });
      }
      setPlace(next);
      setGlide(slide);
      setPage(nextPage);
    },
    [project]
  );

  // Mise en page : nombre de pages, puis reprise. La premiere fois, la
  // lecture commence a la scene ouverte.
  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const elements = flow.querySelectorAll<HTMLElement>('[data-el]');
    const rects = elements[elements.length - 1]?.getClientRects();
    setPageCount(rects ? columnOf(rects[rects.length - 1]) + 1 : 1);

    const saved = loadReadingPosition(project);
    const open = script.scenes.find((scene) => scene.id === controller.activeTab()) ?? script.scenes[0];
    const candidates = [
      placeRef.current,
      saved ? { element: saved.chapter, offset: saved.offset } : null,
      open ? { element: open.headingId, offset: 0 } : null
    ];
    for (const candidate of candidates) {
      const found = candidate ? pageOfPlace(candidate) : null;
      if (candidate && found !== null) {
        goTo(candidate, found, false);
        break;
      }
    }
  }, [columnOf, controller, fontsLoaded, goTo, pageOfPlace, project, script]);

  const showPage = (next: number, bottom = false): void => {
    goTo(firstPlace(next), next, true);
    const stage = stageRef.current;
    if (stage) stage.scrollTop = bottom ? stage.scrollHeight : 0;
  };
  const canTurn = (direction: 1 | -1): boolean => (direction === 1 ? start < lastStart : start > 0);
  const turn = (direction: 1 | -1, bottom = false): void => {
    if (canTurn(direction)) showPage(start + direction * perView, bottom);
  };

  const canScroll = (direction: 1 | -1): boolean => {
    const stage = stageRef.current;
    if (!stage) return false;
    return direction === 1
      ? stage.scrollTop + stage.clientHeight < stage.scrollHeight - 2
      : stage.scrollTop > 2;
  };
  const scroll = (direction: 1 | -1): boolean => {
    const stage = stageRef.current;
    if (stage && canScroll(direction)) {
      stage.scrollBy({ top: direction * stage.clientHeight * 0.8, behavior: 'smooth' });
    } else {
      // En remontant, on arrive au bas de la page precedente.
      turn(direction, direction === -1);
    }
    return true;
  };

  const changePrefs = (patch: Partial<ReadingPrefs>): void => {
    const next = { ...prefs, ...patch };
    next.scriptZoom = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(next.scriptZoom * 10) / 10));
    setGlide(false);
    setPrefs(next);
    saveReadingPrefs(next);
  };
  const resize = (direction: 1 | -1): void => changePrefs({ scriptZoom: prefs.scriptZoom + direction * ZOOM.step });

  const sceneOf = (wanted: ScriptPlace | null): string | null => {
    if (!wanted) return null;
    const element = flowRef.current?.querySelector(`[data-el="${CSS.escape(wanted.element)}"]`);
    return element?.closest<HTMLElement>('[data-scene]')?.dataset.scene ?? null;
  };

  const edit = (): void => {
    const target = place && place.element !== TITLE_PAGE_ID ? place : null;
    const sceneId = sceneOf(target) ?? script.scenes[0]?.id;
    const element = target
      ? flowRef.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(target.element)}"]`)
      : null;
    const before = (element?.textContent ?? '').slice(0, target?.offset ?? 0).replace(/\s/g, '').length;
    onClose();
    if (sceneId) editScriptPlace(controller, sceneId, target ?? { element: '', offset: 0 }, before);
  };

  const panels: ReaderPanel[] = [
    {
      id: 'contents',
      label: text.contents,
      side: 'left',
      className: 'reader-contents',
      render: (close) => {
        const current = sceneOf(place);
        return script.scenes.map((scene) => (
          <button
     key={scene.id}
     type="button"
            className={scene.id === current ? 'current' : undefined}
            aria-current={scene.id === current ? 'true' : undefined}
            ref={scene.id === current ? (element) => element?.scrollIntoView({ block: 'center' }) : undefined}
            onClick={() => {
       close();
       const target = { element: scene.headingId, offset: 0 };
goTo(target, pageOfPlace(target) ?? 0, false);
       if (stageRef.current) stageRef.current.scrollTop = 0;
     }}
   >
     {scene.number}. {scene.heading}
     {scene.workingTitle !== '' && scene.workingTitle !== scene.heading && <small>{scene.workingTitle}</small>}
          </button>
        ));
      }
    },
    {
      id: 'role',
      label: role === null ? text.role : `${text.role} : ${role}`,
      side: 'right',
      className: 'reader-contents reader-roles',
      render: (close) =>
        script.roles.length === 0 ? (
   <p>{text.noCharacters}</p>
        ) : (
          [null, ...script.roles].map((item) => (
     <button
       key={item?.name ?? ''}
type="button"
       aria-pressed={role === (item?.name ?? null)}
onClick={() => {
         setRole(item?.name ?? null);
         close();
       }}
     >
       {item === null ? text.noRole : item.name}
       {item !== null && <small>{item.lines} {text.line}{item.lines > 1 ? 's' : ''}</small>}
            </button>
          ))
        )
    },
    {
      id: 'display',
      label: text.display,
      side: 'right',
      className: 'reader-display',
      render: () => (
 <>
   <ReaderSize
     text={text}
     value={`${Math.round(prefs.scriptZoom * 100)} %`}
     canShrink={prefs.scriptZoom > ZOOM.min}
     canGrow={prefs.scriptZoom < ZOOM.max}
     onSize={resize}
          />
          <ReaderThemes text={text} value={prefs.theme} onChange={(theme) => changePrefs({ theme })} />
        </>
      )
    }
  ];

  const shown = Array.from({ length: perView }, (_, i) => start + i).filter((number) => number < pageCount);
  const numbers = shown.filter((number) => number >= titlePages).map((number) => number - titlePages + 1);
  const total = Math.max(1, pageCount - titlePages);
  const pages =
    numbers.length === 0
      ? text.titlePage
      : `${text.page}${numbers.length > 1 ? 's' : ''} ${numbers.join('-')} ${text.of} ${total}`;
  const atEnd = start >= lastStart;
  const read = Math.max(0, start - titlePages);
  const progress = atEnd ? 100 : Math.floor((read / total) * 100);

  return (
    <ReaderFrame
      text={text}
      title={project}
      theme={prefs.theme}
      panels={panels}
      onClose={onClose}
      onEdit={edit}
      canEdit={script.scenes.length > 0}
      onTurn={turn}
      canTurn={canTurn}
      onScroll={scroll}
      canScroll={canScroll}
      onEdge={(edge) => showPage(edge === 'first' ? 0 : lastStart)}
      onSize={resize}
      pages={pages}
      progress={progress}
      status={
 atEnd
          ? `${text.endScript} · ${text.about} ${formatMinutes(total)}`
   : `${formatMinutes(read)} ${text.of} ${text.about} ${formatMinutes(total)}`
      }
    >
      <style>
        {`.reader-script { ${screenplayPageCss(settings.boldSceneHeadings)} }`}
 {role === null ? '' : `.reader-script [data-role="${CSS.escape(role)}"] { background: var(--reader-mark); }`}
      </style>
      <div className="reader-stage reader-stage-script" ref={stageRef}>
        <div
          className="reader-script-size"
   style={{ width: (perView * step - SHEET_GAP) * scale, height: sheet.height * scale }}
        >
   <div
     className="reader-script-window"
            style={{ width: perView * step - SHEET_GAP, height: sheet.height, transform: `scale(${scale})` }}
   >
     {shown.map((number, position) => (
       <div
         key={position}
         className="reader-sheet"
         style={{ left: position * step, width: sheet.width, height: sheet.height }}
       >
         {number >= titlePages && <span>{number - titlePages + 1}.</span>}
</div>
            ))}
     <div
       ref={flowRef}
       className={glide ? 'reader-script glide' : 'reader-script'}
lang={settings.conventionLanguage}
       style={{
         left: sheet.left,
         top: sheet.top,
         width: sheet.textWidth,
         height: sheet.textHeight,
         columnWidth: sheet.textWidth,
  columnGap: step - sheet.textWidth,
         transform: `translateX(${-start * step}px)`
       }}
       dangerouslySetInnerHTML={content}
     />
   </div>
        </div>
      </div>
    </ReaderFrame>
  );
}
