// src/renderer/components/editor/ReadingMode.tsx
// Mode lecture : le roman en plein ecran, page par page, sans rien modifier.
//
// Un seul chapitre est mis en page a la fois, avec les colonnes du
// navigateur : chaque colonne est une page. Le cadre (barres, touches, bords)
// est dans ReaderFrame.tsx.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useI18n } from '../../i18n';
import { dropCapCss } from '../../../shared/drop-cap';
import {
  READING_FONTS,
  READING_SIZE,
  READING_SPEED,
  clampReadingSize,
  editPassage,
  loadReadingPosition,
  loadReadingPrefs,
  mapText,
  readingChapters,
  readingHtml,
  readingPassage,
  saveReadingPosition,
  saveReadingPrefs,
  type ReadingFont,
  type ReadingPrefs
} from '../../lib/reading';
import { READER_TEXTS, ReaderFrame, ReaderSize, ReaderThemes, formatMinutes, type ReaderPanel } from './ReaderFrame';
import type { EditorController } from './useEditorController';

const LINE_HEIGHT = 1.6;
const PAGE_GAP = 80;
/** Au-dela de cette largeur, deux pages cote a cote. */
const TWO_PAGES_FROM = 1080;
const PAGE_MAX_WIDTH = 620;
interface Layout {
  pages: number;
  pageWidth: number;
  height: number;
}

/** Endroit a afficher apres la prochaine mise en page. */
type Target = number | 'end';

export interface ReadingModeProps {
  controller: EditorController;
  onClose: () => void;
}

export function ReadingMode({ controller, onClose }: ReadingModeProps): React.ReactElement {
  const { lang } = useI18n();
  const text = lang === 'en' ? READER_TEXTS.en : READER_TEXTS.fr;
  const project = controller.projectName;

  const [chapters] = useState(() => readingChapters(controller));
  const [settings] = useState(() => controller.getExportSettings());
  const [start] = useState(() => {
    const saved = loadReadingPosition(project);
    const savedIndex = saved ? chapters.findIndex((chapter) => chapter.title === saved.chapter) : -1;
    if (saved && savedIndex >= 0) return { index: savedIndex, offset: saved.offset };
    const open = chapters.findIndex((chapter) => chapter.title === controller.activeTab());
    return { index: Math.max(0, open), offset: 0 };
  });

  const [prefs, setPrefs] = useState<ReadingPrefs>(loadReadingPrefs);
  const [index, setIndex] = useState(start.index);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(0);
  /** Glissement : seulement en tournant une page du meme chapitre. */
  const [glide, setGlide] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const flowRef = useRef<HTMLDivElement | null>(null);
  /** Position : premier caractere de la page choisie. */
  const targetRef = useRef<Target>(start.offset);

  const chapter = chapters[index];
  const html = useMemo(() => (chapter ? readingHtml(chapter.source, settings) : ''), [chapter, settings]);
  const perView = layout?.pages ?? 1;
  const pageStep = layout ? layout.pageWidth + PAGE_GAP : 1;
  const lastPage = Math.max(0, Math.ceil(pageCount / perView) - 1) * perView;
  const atEnd = index === chapters.length - 1 && page >= lastPage;

  // Dimensions : une ou deux pages selon la largeur de l'ecran.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (): void => {
      const pages = stage.clientWidth >= TWO_PAGES_FROM ? 2 : 1;
      const room = Math.floor((stage.clientWidth - (pages - 1) * PAGE_GAP) / pages);
      const next = { pages, pageWidth: Math.max(120, Math.min(PAGE_MAX_WIDTH, room)), height: Math.max(160, stage.clientHeight) };
      setLayout((old) =>
 old && old.pages === next.pages && old.pageWidth === next.pageWidth && old.height === next.height ? old : next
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

  /** Page (colonne) d'un caractere du chapitre affiche. */
  const pageOf = useCallback(
    (map: ReturnType<typeof mapText>, offset: number): number => {
      const flow = flowRef.current;
      const point = map.at(offset);
      if (!flow || !point) return 0;
      const range = document.createRange();
      range.setStart(point.node, point.offset);
      range.setEnd(point.node, point.offset + 1);
      const rects = range.getClientRects();
      const rect = rects[rects.length - 1] ?? point.node.parentElement?.getBoundingClientRect();
      if (!rect) return 0;
      return Math.max(0, Math.floor((rect.left - flow.getBoundingClientRect().left + 1) / pageStep));
    },
    [pageStep]
  );

  /** Premier caractere d'une page, trouve par moities. */
  const firstOffset = useCallback(
    (map: ReturnType<typeof mapText>, wanted: number): number => {
      let low = 0;
      let high = wanted === 0 ? 0 : Math.max(0, map.length - 1);
      while (low < high) {
 const middle = (low + high) >> 1;
 if (pageOf(map, middle) >= wanted) high = middle;
        else low = middle + 1;
      }
      return low;
    },
    [pageOf]
  );

  // Mise en page (chapitre, taille, police, fenetre) : nombre de pages, puis
  // page qui contient la position. Celle-ci ne change pas : agrandir puis
  // reduire le texte ramene au meme endroit.
  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow || !layout || !chapter) return;
    const map = mapText(flow);
    const count = pageOf(map, map.length - 1) + 1;
    const target = targetRef.current;
    const wanted = target === 'end' ? count - 1 : target > 0 ? pageOf(map, Math.min(target, map.length - 1)) : 0;
    const shown = Math.floor(wanted / layout.pages) * layout.pages;
    if (target === 'end') targetRef.current = firstOffset(map, shown);
    saveReadingPosition(project, { chapter: chapter.title, offset: Number(targetRef.current) });
    setGlide(false);
    setPageCount(count);
    setPage(shown);
  }, [chapter, html, layout, pageOf, firstOffset, project, prefs.font, prefs.size, fontsLoaded]);

  const openChapter = useCallback((next: number, target: Target): void => {
    targetRef.current = target;
    setGlide(false);
    setPage(0);
    setIndex(next);
  }, []);

  const turnTo = useCallback(
    (next: number): void => {
      const flow = flowRef.current;
      if (!flow || !chapter) return;
      const offset = firstOffset(mapText(flow), next);
      targetRef.current = offset;
      saveReadingPosition(project, { chapter: chapter.title, offset });
      setGlide(true);
      setPage(next);
    },
    [chapter, firstOffset, project]
  );

  const goNext = useCallback((): void => {
    if (page < lastPage) turnTo(page + perView);
    else if (index < chapters.length - 1) openChapter(index + 1, 0);
  }, [chapters.length, index, lastPage, openChapter, page, perView, turnTo]);

  const goPrevious = useCallback((): void => {
    if (page > 0) turnTo(Math.max(0, page - perView));
    else if (index > 0) openChapter(index - 1, 'end');
  }, [index, openChapter, page, perView, turnTo]);

  const changePrefs = useCallback((patch: Partial<ReadingPrefs>): void => {
    setPrefs((old) => {
      const next = { ...old, ...patch };
      next.size = clampReadingSize(next.size);
      saveReadingPrefs(next);
      return next;
    });
  }, []);

  const editHere = (): void => {
    const flow = flowRef.current;
    const title = chapter?.title;
    const passage = flow ? readingPassage(flow, Number(targetRef.current)) : null;
    onClose();
    if (title !== undefined) editPassage(controller, title, passage);
  };

  const totalWords = chapters.reduce((sum, item) => sum + item.words, 0);
  const wordsRead =
    chapters.slice(0, index).reduce((sum, item) => sum + item.words, 0) +
    (chapter?.words ?? 0) * (page / Math.max(1, pageCount));
  const progress = atEnd ? 100 : totalWords === 0 ? 0 : Math.min(99, Math.floor((wordsRead / totalWords) * 100));
  const pages =
    perView === 2 && page + 1 < pageCount ? `${text.page}s ${page + 1}-${page + 2}` : `${text.page} ${page + 1}`;

  const viewWidth = layout ? perView * layout.pageWidth + (perView - 1) * PAGE_GAP : 0;
  const flowStyle: React.CSSProperties = layout
    ? {
 width: viewWidth,
 height: layout.height,
        columnWidth: layout.pageWidth,
        columnGap: PAGE_GAP,
        fontFamily: READING_FONTS[prefs.font].css,
 fontSize: prefs.size,
        lineHeight: LINE_HEIGHT,
        transform: `translateX(${-page * pageStep}px)`
      }
    : { visibility: 'hidden' };

  const resize = (direction: 1 | -1): void => changePrefs({ size: prefs.size + direction * READING_SIZE.step });
  const minutesLeft = Math.max(1, (totalWords - wordsRead) / READING_SPEED);

  const panels: ReaderPanel[] = [
    {
      id: 'contents',
      label: text.contents,
      side: 'left',
      className: 'reader-contents',
      render: (close) =>
        chapters.map((item, position) => (
   <button
     key={item.title}
     type="button"
     className={position === index ? 'current' : undefined}
     aria-current={position === index ? 'true' : undefined}
            ref={position === index ? (element) => element?.scrollIntoView({ block: 'center' }) : undefined}
     onClick={() => {
       close();
       if (position === index) turnTo(0);
       else openChapter(position, 0);
     }}
   >
     {item.title}
          </button>
        ))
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
     value={String(prefs.size)}
     canShrink={prefs.size > READING_SIZE.min}
     canGrow={prefs.size < READING_SIZE.max}
     onSize={resize}
   />
   <span>{text.font}</span>
   <div>
            {(Object.keys(READING_FONTS) as ReadingFont[]).map((font) => (
<button
         key={font}
         type="button"
  aria-pressed={prefs.font === font}
         style={{ fontFamily: READING_FONTS[font].css }}
  onClick={() => changePrefs({ font })}
       >
  {READING_FONTS[font].label}
       </button>
     ))}
          </div>
   <ReaderThemes text={text} value={prefs.theme} onChange={(theme) => changePrefs({ theme })} />
 </>
      )
    }
  ];

  return (
    <ReaderFrame
      text={text}
      title={project}
      theme={prefs.theme}
      panels={panels}
      onClose={onClose}
      onEdit={editHere}
      canEdit={chapter !== undefined}
      onTurn={(direction) => (direction === 1 ? goNext() : goPrevious())}
      canTurn={(direction) => (direction === 1 ? !atEnd && chapters.length > 0 : index > 0 || page > 0)}
      onEdge={(edge) => turnTo(edge === 'first' ? 0 : lastPage)}
      onSize={resize}
      pages={`${pages} ${text.of} ${pageCount}`}
      progress={progress}
      status={`${progress} % · ${atEnd ? text.end : `${text.about} ${formatMinutes(minutesLeft)} ${text.left}`}`}
    >
      <style>{`.reader ${dropCapCss(LINE_HEIGHT, 'classic')}`}</style>
      <div className="reader-stage" ref={stageRef}>
        <div className="reader-window" style={{ width: viewWidth, height: layout?.height }}>
          {/* key : un nouveau chapitre s'affiche sans glisser depuis l'ancien. */}
          <div
     key={index}
            ref={flowRef}
     className={glide ? 'reader-flow glide' : 'reader-flow'}
     style={flowStyle}
     lang={controller.getTypographyLanguage()}
          >
     <h2>{chapter?.title ?? project}</h2>
            {html === '' ? <p className="empty">{text.empty}</p> : <div dangerouslySetInnerHTML={{ __html: html }} />}
   </div>
        </div>
      </div>
    </ReaderFrame>
  );
}
