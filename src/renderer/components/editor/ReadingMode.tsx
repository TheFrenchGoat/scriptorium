// src/renderer/components/editor/ReadingMode.tsx
// Mode lecture : le roman en plein ecran, page par page, sans rien modifier.
//
// Un seul chapitre est mis en page a la fois, avec les colonnes du
// navigateur : chaque colonne est une page. Le reste de l'application est
// rendu inactif (attribut inert) et ne recoit aucune touche.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useI18n } from '../../i18n';
import { dropCapCss } from '../../../shared/drop-cap';
import {
  READING_FONTS,
  READING_SIZE,
  READING_SPEED,
  READING_THEMES,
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
import { Icon } from '../common/Icon';
import type { EditorController } from './useEditorController';
import './reading-mode.css';

const LINE_HEIGHT = 1.6;
const PAGE_GAP = 80;
/** Au-dela de cette largeur, deux pages cote a cote. */
const TWO_PAGES_FROM = 1080;
const PAGE_MAX_WIDTH = 620;
const WHEEL_PAUSE_MS = 350;

const TEXTS = {
  fr: {
    close: 'Quitter la lecture', contents: 'Sommaire', display: 'Affichage', edit: 'Modifier ici',
    editHint: 'Revenir dans l’éditeur, à ce passage', previous: 'Page précédente', next: 'Page suivante',
    smaller: 'Réduire le texte', larger: 'Agrandir le texte', size: 'Taille', font: 'Police', background: 'Fond',
    light: 'Clair', sepia: 'Sépia', dark: 'Sombre', empty: 'Ce chapitre est vide.', end: 'Fin du roman',
    page: 'Page', of: 'sur', left: 'restantes', about: 'environ', reader: 'Mode lecture'
  },
  en: {
    close: 'Leave reading mode', contents: 'Contents', display: 'Display', edit: 'Edit here',
    editHint: 'Go back to the editor, at this passage', previous: 'Previous page', next: 'Next page',
    smaller: 'Smaller text', larger: 'Larger text', size: 'Size', font: 'Font', background: 'Background',
    light: 'Light', sepia: 'Sepia', dark: 'Dark', empty: 'This chapter is empty.', end: 'End of the novel',
    page: 'Page', of: 'of', left: 'left', about: 'about', reader: 'Reading mode'
  }
};

// Ecouteur pose au chargement du fichier, donc avant ceux de l'editeur :
// pendant la lecture, aucun raccourci d'ecriture ne se declenche.
let readerKeys: ((event: KeyboardEvent) => void) | null = null;
window.addEventListener(
  'keydown',
  (event) => {
    if (readerKeys === null) return;
    event.stopImmediatePropagation();
    readerKeys(event);
  },
  true
);

function formatMinutes(minutes: number): string {
  const total = Math.max(1, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const rest = total % 60;
  return rest === 0 ? `${Math.floor(total / 60)} h` : `${Math.floor(total / 60)} h ${String(rest).padStart(2, '0')}`;
}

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
  const text = lang === 'en' ? TEXTS.en : TEXTS.fr;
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
  const [panel, setPanel] = useState<'contents' | 'display' | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(0);
  /** Glissement : seulement en tournant une page du meme chapitre. */
  const [glide, setGlide] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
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

  // Le reste de l'application est inactif pendant la lecture.
  useEffect(() => {
    const appRoot = document.getElementById('root');
    const focused = document.activeElement;
    appRoot?.setAttribute('inert', '');
    rootRef.current?.focus();
    window.api.setFullScreen(true).catch(() => undefined);
    return () => {
      appRoot?.removeAttribute('inert');
      window.api.setFullScreen(false).catch(() => undefined);
      if (focused instanceof HTMLElement && focused.isConnected) focused.focus({ preventScroll: true });
    };
  }, []);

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

  const onKey = (event: KeyboardEvent): void => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    const button = target?.closest('button') ?? null;

    if (event.key === 'Tab') {
      // La tabulation reste dans la fenetre de lecture.
      const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? []);
      if (items.length === 0) return;
      const at = button ? items.indexOf(button) : -1;
      const next = event.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at + 1) % items.length;
      event.preventDefault();
      items[next].focus();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (panel !== null) setPanel(null);
      else onClose();
      return;
    }
    if (event.key === 'F11') {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      // Copier reste possible ; imprimer, recharger ou zoomer, non.
      if (event.key.toLowerCase() !== 'c' && !event.altKey) event.preventDefault();
      return;
    }
    // Entree et Espace activent le bouton choisi au clavier.
    if (button && (event.key === 'Enter' || event.key === ' ')) return;
    // Dans le sommaire, les fleches verticales font defiler la liste.
    if (panel === 'contents' && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) return;

    const actions: Record<string, () => void> = {
      ArrowRight: goNext,
      ArrowDown: goNext,
      PageDown: goNext,
      ' ': event.shiftKey ? goPrevious : goNext,
      ArrowLeft: goPrevious,
      ArrowUp: goPrevious,
      PageUp: goPrevious,
      Home: () => turnTo(0),
      End: () => turnTo(lastPage),
      '+': () => changePrefs({ size: prefs.size + READING_SIZE.step }),
      '-': () => changePrefs({ size: prefs.size - READING_SIZE.step })
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    readerKeys = (event) => onKeyRef.current(event);
    return () => {
      readerKeys = null;
    };
  }, []);

  const wheelRef = useRef(0);
  const onWheel = (event: React.WheelEvent): void => {
    if (Math.abs(event.deltaY) < 4 || event.ctrlKey) return;
    const now = Date.now();
    if (now - wheelRef.current < WHEEL_PAUSE_MS) return;
    wheelRef.current = now;
    if (event.deltaY > 0) goNext();
    else goPrevious();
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

  const togglePanel = (name: 'contents' | 'display'): void => setPanel((old) => (old === name ? null : name));

  return createPortal(
    <div
      ref={rootRef}
      className="reader"
      data-reading-theme={prefs.theme}
      role="dialog"
      aria-modal="true"
      aria-label={text.reader}
      tabIndex={-1}
    >
      <style>{`.reader ${dropCapCss(LINE_HEIGHT, 'classic')}`}</style>

      <header className="reader-bar">
        <div className="reader-group">
          <button type="button" className="reader-close" title={text.close} aria-label={text.close} onClick={onClose}>
            <Icon name="close" />
          </button>
          <button type="button" aria-expanded={panel === 'contents'} onClick={() => togglePanel('contents')}>
     {text.contents}
   </button>
        </div>
 <span className="reader-title">{project}</span>
        <div className="reader-group reader-group-end">
   <button type="button" aria-expanded={panel === 'display'} onClick={() => togglePanel('display')}>
     {text.display}
   </button>
   <button type="button" title={text.editHint} disabled={!chapter} onClick={editHere}>
     <Icon name="pencil" size={14} /> {text.edit}
          </button>
        </div>
      </header>

      {panel !== null && <div className="reader-veil" onMouseDown={() => setPanel(null)} />}

      {panel === 'contents' && (
 <nav className="reader-panel reader-contents" aria-label={text.contents}>
          {chapters.map((item, position) => (
     <button
       key={item.title}
       type="button"
       className={position === index ? 'current' : undefined}
       aria-current={position === index ? 'true' : undefined}
       ref={position === index ? (element) => element?.scrollIntoView({ block: 'center' }) : undefined}
       onClick={() => {
         setPanel(null);
         if (position === index) turnTo(0);
         else openChapter(position, 0);
       }}
     >
       {item.title}
            </button>
          ))}
        </nav>
      )}

      {panel === 'display' && (
        <div className="reader-panel reader-display" role="group" aria-label={text.display}>
          <span>{text.size}</span>
          <div>
     <button
       type="button" aria-label={text.smaller} title={text.smaller}
disabled={prefs.size <= READING_SIZE.min}
       onClick={() => changePrefs({ size: prefs.size - READING_SIZE.step })}
     >
       <Icon name="minus" size={14} />
     </button>
     <output>{prefs.size}</output>
     <button
       type="button" aria-label={text.larger} title={text.larger}
       disabled={prefs.size >= READING_SIZE.max}
       onClick={() => changePrefs({ size: prefs.size + READING_SIZE.step })}
     >
       <Icon name="plus" size={14} />
     </button>
          </div>
   <span>{text.font}</span>
   <div>
     {(Object.keys(READING_FONTS) as ReadingFont[]).map((font) => (
       <button
         key={font} type="button" aria-pressed={prefs.font === font}
  style={{ fontFamily: READING_FONTS[font].css }}
         onClick={() => changePrefs({ font })}
>
         {READING_FONTS[font].label}
       </button>
     ))}
   </div>
          <span>{text.background}</span>
          <div>
     {READING_THEMES.map((theme) => (
       <button key={theme} type="button" aria-pressed={prefs.theme === theme} onClick={() => changePrefs({ theme })}>
  {text[theme]}
       </button>
     ))}
          </div>
        </div>
      )}

      <main className="reader-main" onWheel={onWheel}>
 <button
          type="button" className="reader-turn" title={text.previous} aria-label={text.previous}
   disabled={index === 0 && page === 0} onClick={goPrevious}
 >
          <Icon name="chevronLeft" size={26} />
        </button>

        <div className="reader-stage" ref={stageRef}>
   <div className="reader-window" style={{ width: viewWidth, height: layout?.height }}>
     {/* key : un nouveau chapitre s'affiche sans glisser depuis l'ancien. */}
     <div
       key={index} ref={flowRef} className={glide ? 'reader-flow glide' : 'reader-flow'} style={flowStyle}
lang={controller.getTypographyLanguage()}
            >
       <h2>{chapter?.title ?? project}</h2>
       {html === '' ? <p className="empty">{text.empty}</p> : <div dangerouslySetInnerHTML={{ __html: html }} />}
     </div>
          </div>
 </div>

        <button
   type="button" className="reader-turn" title={text.next} aria-label={text.next}
          disabled={atEnd || chapters.length === 0} onClick={goNext}
        >
   <Icon name="chevronRight" size={26} />
        </button>
      </main>

      <footer className="reader-foot">
        <span className="reader-pages">
   {pages} {text.of} {pageCount}
        </span>
 <div className="reader-progress" aria-hidden="true">
          <div style={{ width: `${progress}%` }} />
 </div>
        <span className="reader-left">
          {progress} % · {atEnd ? text.end : `${text.about} ${formatMinutes((totalWords - wordsRead) / READING_SPEED)} ${text.left}`}
        </span>
      </footer>
    </div>,
    document.body
  );
}
