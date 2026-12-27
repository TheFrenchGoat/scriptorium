// src/renderer/components/editor/PlotGrid.tsx
// Grille d'intrigue (1.11), onglet « Plan » de l'Atelier : une ligne par
// chapitre (ou scène), avec le moment, le résumé, les personnages et une
// colonne par intrigue. Rien n'est exporté et le texte n'est jamais modifié.

import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { Icon } from '../common/Icon';
import { Select } from '../common/Select';
import { CHAPTER_STATUSES, chapterColorOf, chapterStatusOf } from '../../lib/chapter-status';
import { chapterStatusText } from './ChapterStatusMenu';
import { getCachedChapterWordCounts } from '../../lib/project-word-cache';
import { getSceneDisplayTitle } from '../../lib/screenplay';
import { closeWbWorkspace } from '../../lib/wb-workspace';
import type { ChapterMetaPatch, ChapterStatus, PlannedChapter, PlotColumn } from '../../../shared/types';
import type { EditorController } from './useEditorController';
import { PlotPasteModal } from './PlotPasteModal';
import type { TableColumn } from '../../lib/plot-paste';
import { attachSmartScroll } from '../../lib/smart-scroll';
import './plot-grid.css';

const COLORS = ['#3b82f6', '#ec4899', '#22c55e', '#f97316', '#a855f7', '#14b8a6', '#eab308', '#ef4444'];

interface CellProps {
  value: string;
  label: string;
  maxLength: number;
  className?: string;
  onSave: (text: string) => void;
}

// Enregistre peu après la frappe, à la sortie de la case et à la fermeture.
function Cell({ value, label, maxLength, className, onSave }: CellProps): React.ReactElement {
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
      className={'plot-cell' + (className ? ' ' + className : '')}
      aria-label={label}
      maxLength={maxLength}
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

const VIEW_KEY = 'scriptorium.plot.view';

interface PlotView {
  compact: boolean;
  /** Colonnes masquées : when, summary, people ou identifiant d'intrigue. */
  hidden: string[];
}

function readView(): PlotView {
  try {
    const saved = JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? '{}') as Partial<PlotView>;
    return { compact: saved.compact === true, hidden: Array.isArray(saved.hidden) ? saved.hidden.filter((id) => typeof id === 'string') : [] };
  } catch {
    return { compact: false, hidden: [] };
  }
}

/** Ce qu'un collage peut modifier. */
interface PasteState {
  columns: PlotColumn[];
  rows: { key: string; when?: string; summary?: string; plot?: Record<string, string> }[];
  planned: PlannedChapter[];
}

function readPasteState(controller: EditorController, keys: string[]): PasteState {
  const data = controller.data();
  return {
    columns: data.plotColumns ?? [],
    rows: keys.map((key) => {
      const meta = controller.getChapterMeta(key);
      return { key, when: meta.when, summary: meta.summary, plot: meta.plot };
    }),
    planned: data.plannedChapters ?? []
  };
}

export function PlotGrid({ controller }: { controller: EditorController }): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [view, setView] = useState<PlotView>(readView);
  const [choosing, setChoosing] = useState(false);
  const [pasting, setPasting] = useState(false);
const [pasteUndo, setPasteUndo] = useState<{ before: PasteState; after: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => (scrollRef.current ? attachSmartScroll(scrollRef.current) : undefined), []);
  const changeView = (next: PlotView): void => {
    window.localStorage.setItem(VIEW_KEY, JSON.stringify(next));
    setView(next);
  };
  const shows = (id: string): boolean => !view.hidden.includes(id);
  const data = controller.data();
  const isScreenplay = controller.isScreenplayProject();
  const columns: PlotColumn[] = data.plotColumns ?? [];
  const sceneLanguage = data.screenplay?.settings.conventionLanguage ?? (lang === 'en' ? 'en' : 'fr');
  const counts: Record<string, number> = isScreenplay ? {} : getCachedChapterWordCounts(data);

  const rows = isScreenplay
    ? (data.screenplay?.scenes ?? []).map((scene, index) => ({
        key: scene.id,
 title: getSceneDisplayTitle(scene, index, sceneLanguage)
      }))
    : Object.keys(data.chapters).map((name) => ({ key: name, title: name }));

  // Personnages des fiches, et ceux que le texte cite dans chaque ligne.
  const people = Object.entries(data.world)
    .filter(([, item]) => item && item.wbType === 'character')
    .map(([id, item]) => ({ id, name: item?.name ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const cited = new Map<string, string[]>();
  for (const person of people) {
    const places = isScreenplay
      ? controller.scenesContaining(person.id).map((scene) => scene.id)
      : controller.chaptersContaining(person.id);
    for (const place of places) cited.set(place, (cited.get(place) ?? []).concat([person.id]));
  }

  const reorder = (from: number, to: number): void => {
    if (to < 0 || to >= rows.length) return;
    const order = rows.map((row) => row.key);
    const moved = order.splice(from, 1);
    order.splice(to, 0, ...moved);
    if (isScreenplay) controller.reorderScenes(order);
    else controller.reorderSidebar('chapter', order);
  };

  const open = (key: string): void => {
    controller.openItem(key, isScreenplay ? 'scene' : 'chapter');
    closeWbWorkspace();
  };

const planned: PlannedChapter[] = data.plannedChapters ?? [];
  const latestPlanned = (): PlannedChapter[] => controller.data().plannedChapters ?? [];

  const addPlanned = (): void => {
    const id = 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    controller.setPlannedChapters(latestPlanned().concat([{ id, title: '' }]));
  };

  const patchPlanned = (id: string, patch: ChapterMetaPatch & { title?: string }): void => {
    controller.setPlannedChapters(latestPlanned().map((item) => {
      if (item.id !== id) return item;
      const next: Record<string, unknown> = { ...item, ...patch };
      for (const key of Object.keys(next)) if (next[key] === null) delete next[key];
      return next as unknown as PlannedChapter;
    }));
  };

  const movePlanned = (from: number, to: number): void => {
    const next = latestPlanned().slice();
    if (to < 0 || to >= next.length) return;
    const moved = next.splice(from, 1);
    next.splice(to, 0, ...moved);
    controller.setPlannedChapters(next);
  };

  const removePlanned = (id: string): void => {
    if (confirm !== id) {
      setConfirm(id);
      return;
    }
    setConfirm(null);
    controller.setPlannedChapters(latestPlanned().filter((item) => item.id !== id));
  };

  // Crée le vrai chapitre (ou la scène) et lui transmet ce qui était préparé.
  const createFromPlan = (id: string): void => {
    const item = latestPlanned().find((entry) => entry.id === id);
    if (!item) return;
    let key: string | null;
    if (isScreenplay) {
      key = controller.createScene({ workingTitle: item.title.trim() });
    } else {
      const chapters = controller.data().chapters;
      const base = item.title.trim() || say('Chapitre', 'Chapter') + ' ' + (rows.length + 1);
      let name = base;
      for (let n = 2; chapters[name] !== undefined; n += 1) name = base + ' (' + n + ')';
      key = controller.createChapter(name) ? name : null;
    }
    if (!key) return;
    controller.setChapterMeta(key, {
      when: item.when ?? null,
      summary: item.summary ?? null,
      cast: item.cast ?? null,
      plot: item.plot ?? null
    });
    controller.setPlannedChapters(latestPlanned().filter((entry) => entry.id !== id));
  };

  const renderFields = (
    title: string,
    info: Partial<PlannedChapter>,
    suggestions: string[],
    save: (patch: ChapterMetaPatch) => void,
    latestPlot: () => Record<string, string>
  ): React.ReactElement => {
    const chosen = (info.cast ?? []).filter((id) => people.some((person) => person.id === id));
    const suggested = suggestions.filter((id) => !chosen.includes(id));
    const nameOf = (id: string): string => people.find((person) => person.id === id)?.name ?? '';
    const setCast = (next: string[]): void => save({ cast: next.length > 0 ? next : null });
    return (
      <>
 {shows('when') && (
 <td>
   <Cell
     className="plot-cell-when"
     value={info.when ?? ''}
     label={say('Quand', 'When') + ' : ' + title}
     maxLength={100}
     onSave={(text) => save({ when: text.trim() ? text : null })}
   />
        </td>
 )}
        {shows('summary') && (
 <td>
   <Cell
            className="plot-cell-summary"
     value={info.summary ?? ''}
     label={say('Résumé', 'Summary') + ' : ' + title}
            maxLength={2000}
     onSave={(text) => save({ summary: text.trim() ? text : null })}
          />
        </td>
 )}
        {shows('people') && (
 <td className="plot-people">
          <div className="plot-chips">
     {chosen.map((id) => (
       <button key={id} type="button" className="plot-chip" title={say('Retirer', 'Remove')} onClick={() => setCast(chosen.filter((other) => other !== id))}>
         {nameOf(id)} <Icon name="close" size={10} />
       </button>
     ))}
     {suggested.map((id) => (
       <button key={id} type="button" className="plot-chip plot-suggested" title={say('Cité dans le texte : cliquer pour ajouter', 'Mentioned in the text: click to add')} onClick={() => setCast(chosen.concat([id]))}>
  <Icon name="plus" size={10} /> {nameOf(id)}
       </button>
     ))}
   </div>
          {people.length > chosen.length && (
            <Select
       block
       ariaLabel={say('Ajouter un personnage', 'Add a character') + ' : ' + title}
       value=""
       options={[{ value: '', label: say('Ajouter…', 'Add…') }].concat(
         people.filter((person) => !chosen.includes(person.id)).map((person) => ({ value: person.id, label: person.name }))
       )}
       onChange={(value) => {
         if (value) setCast(chosen.concat([value]));
       }}
     />
   )}
   {people.length === 0 && <span className="plot-none">{say('Aucune fiche de personnage.', 'No character sheet yet.')}</span>}
        </td>
 )}
        {columns.filter((column) => shows(column.id)).map((column) => (
   <td key={column.id} style={{ background: column.color + '12' }}>
     <Cell
       value={info.plot?.[column.id] ?? ''}
       label={(column.name || say('Intrigue', 'Plot line')) + ' : ' + title}
       maxLength={2000}
       onSave={(text) => {
         const plot: Record<string, string> = { ...latestPlot() };
  if (text.trim()) plot[column.id] = text;
         else delete plot[column.id];
  save({ plot: Object.keys(plot).length > 0 ? plot : null });
       }}
     />
   </td>
        ))}
      </>
    );
  };

  const addColumn = (): void => {
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const color = COLORS[columns.length % COLORS.length] as string;
    controller.setPlotColumns(columns.concat([{ id, name: '', color }]));
  };

const newColumnId = (): string => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const templateNames = lang === 'en'
    ? ['Key point', 'Discoveries', 'Tone', 'Final plot', 'To add']
    : ['Point clé', 'Découvertes', 'Ton', 'Intrigue finale', 'À ajouter'];
  const same = (a: string, b: string): boolean => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
  const missingTemplate = templateNames.filter((name) => !columns.some((column) => same(column.name, name)));

  const addTemplate = (): void => {
    const next = columns.slice();
    for (const name of missingTemplate) {
      if (next.length >= 40) break;
      next.push({ id: newColumnId() + next.length, name, color: COLORS[next.length % COLORS.length] as string });
    }
    controller.setPlotColumns(next);
  };

const rowKeys = (): string[] => rows.map((row) => row.key);
  const canUndoPaste = pasteUndo !== null && JSON.stringify(readPasteState(controller, rowKeys())) === pasteUndo.after;

  const undoPaste = (): void => {
    if (!pasteUndo) return;
    const { before } = pasteUndo;
    controller.setPlotColumns(before.columns);
    for (const row of before.rows) {
      controller.setChapterMeta(row.key, { when: row.when ?? null, summary: row.summary ?? null, plot: row.plot ?? null });
    }
    controller.setPlannedChapters(before.planned);
    setPasteUndo(null);
  };

  const importTable = (table: TableColumn[], lines: string[][]): void => {
    const before = readPasteState(controller, rowKeys());
    // Les colonnes de même nom sont réutilisées, les autres créées.
    const next = (controller.data().plotColumns ?? []).slice();
    const targets = new Map<number, string>();
    const alias: Record<string, string> = { autre: templateNames[1] as string, note: templateNames[2] as string, '+': templateNames[4] as string };
    for (const column of table.filter((item) => item.field === 'column')) {
      const other = alias[column.header.toLocaleLowerCase()];
      let found = next.find((item) => same(item.name, column.header)) ?? (other ? next.find((item) => same(item.name, other)) : undefined);
      if (!found) {
        if (next.length >= 40) continue;
        found = { id: newColumnId() + next.length, name: column.header === '+' ? (templateNames[4] as string) : column.header, color: COLORS[next.length % COLORS.length] as string };
 next.push(found);
      }
      targets.set(column.index, found.id);
    }
    controller.setPlotColumns(next);

    const value = (line: string[], field: TableColumn['field']): string => {
      const column = table.find((item) => item.field === field);
      return column ? (line[column.index] ?? '') : '';
    };
    // Une case déjà remplie n'est jamais remplacée.
    const merge = (info: Partial<PlannedChapter>, line: string[]): ChapterMetaPatch => {
      const plot: Record<string, string> = { ...(info.plot ?? {}) };
      for (const [index, id] of targets) {
        const text = (line[index] ?? '').slice(0, 2000);
 if (text && !plot[id]) plot[id] = text;
      }
      return {
        when: info.when || value(line, 'when').slice(0, 100) || null,
        summary: info.summary || value(line, 'summary').slice(0, 2000) || null,
        plot: Object.keys(plot).length > 0 ? plot : null
      };
    };
    const extra = latestPlanned().slice();
    lines.forEach((line, index) => {
      const row = rows[index];
      if (row) {
 controller.setChapterMeta(row.key, merge(controller.getChapterMeta(row.key), line));
        return;
      }
      const at = index - rows.length;
      const item: PlannedChapter = extra[at] ?? { id: 'q' + newColumnId().slice(1) + index, title: value(line, 'title').slice(0, 200) };
      const merged: Record<string, unknown> = { ...item, ...merge(item, line) };
      for (const key of Object.keys(merged)) if (merged[key] === null) delete merged[key];
      extra[at] = merged as unknown as PlannedChapter;
    });
    controller.setPlannedChapters(extra);
    setPasting(false);
    setPasteUndo({ before, after: JSON.stringify(readPasteState(controller, rowKeys())) });
  };

  const patchColumn = (id: string, patch: Partial<PlotColumn>): void => {
    controller.setPlotColumns(columns.map((column) => (column.id === id ? { ...column, ...patch } : column)));
  };

  const moveColumn = (from: number, to: number): void => {
    if (to < 0 || to >= columns.length) return;
    const next = columns.slice();
    const moved = next.splice(from, 1);
    next.splice(to, 0, ...moved);
    controller.setPlotColumns(next);
  };

  const removeColumn = (id: string): void => {
    if (confirm !== id) {
      setConfirm(id);
      return;
    }
    setConfirm(null);
    controller.setPlotColumns(columns.filter((column) => column.id !== id));
  };

  return (
    <div className="plot">
      <div className="plot-bar">
        <span className="plot-hint" title={say('Gauche et droite : molette sur les titres des colonnes, Maj + molette, ou glisser avec le bouton du milieu.', 'Left and right: wheel over the column titles, Shift + wheel, or drag with the middle button.')}>
   {say('Une ligne par ', 'One row per ') + (isScreenplay ? say('scène', 'scene') : say('chapitre', 'chapter'))
     + say(', une colonne par intrigue. Rien n’est exporté.', ', one column per plot line. Nothing is exported.')}
        </span>
 <button type="button" className="plot-add plot-compact" aria-pressed={view.compact} onClick={() => changeView({ ...view, compact: !view.compact })}>
   {view.compact ? say('Vue détaillée', 'Detailed view') : say('Vue compacte', 'Compact view')}
        </button>
        <button type="button" className="plot-add plot-columns-toggle" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          {say('Colonnes', 'Columns')}
        </button>
 {missingTemplate.length > 0 && (
   <button type="button" className="plot-add plot-template" title={missingTemplate.join(', ')} onClick={addTemplate}>
   {say('Modèle', 'Template')}
   </button>
 )}
        {canUndoPaste && (
   <button type="button" className="plot-add plot-paste-undo" onClick={undoPaste}>
     {say('Annuler le collage', 'Undo paste')}
   </button>
 )}
        <button type="button" className="plot-add plot-paste" onClick={() => setPasting(true)}>
          {say('Coller un tableau', 'Paste a table')}
 </button>
        <button type="button" className="plot-add plot-add-planned" onClick={addPlanned}>
          <Icon name="plus" size={14} /> {isScreenplay ? say('Scène prévue', 'Planned scene') : say('Chapitre prévu', 'Planned chapter')}
        </button>
        <button type="button" className="plot-add plot-add-line" onClick={addColumn}>
   <Icon name="plus" size={14} /> {say('Intrigue', 'Plot line')}
        </button>
      </div>
      {choosing && (
        <div className="plot-choose">
          {[
   { id: 'when', name: say('Quand', 'When') },
   { id: 'summary', name: say('Résumé', 'Summary') },
   { id: 'people', name: say('Personnages', 'Characters') },
   ...columns.map((column) => ({ id: column.id, name: column.name || say('Intrigue sans nom', 'Unnamed plot line') }))
   ].map((entry) => (
   <label key={entry.id}>
     <input type="checkbox" checked={shows(entry.id)} onChange={(event) => changeView({ ...view, hidden: event.target.checked ? view.hidden.filter((id) => id !== entry.id) : view.hidden.concat([entry.id]) })} />
     <span>{entry.name}</span>
   </label>
          ))}
        </div>
      )}
      {pasting && (
        <PlotPasteModal
   titles={rows.map((row) => row.title).concat(planned.map((item) => item.title || say('Sans titre', 'Untitled')))}
          onCancel={() => setPasting(false)}
   onImport={importTable}
 />
      )}
      <div className="plot-scroll" ref={scrollRef}>
 <table className={view.compact ? 'plot-table compact' : 'plot-table'}>
   <thead>
     <tr>
       <th className="plot-first">{isScreenplay ? say('Scène', 'Scene') : say('Chapitre', 'Chapter')}</th>
{shows('when') && <th className="plot-when">{say('Quand', 'When')}</th>}
       {shows('summary') && <th className="plot-summary">{isScreenplay ? say('Résumé de la scène', 'Scene summary') : say('Résumé du chapitre', 'Chapter summary')}</th>}
       {shows('people') && <th className="plot-people">{say('Personnages', 'Characters')}</th>}
       {columns.map((column, index) => (
  <th key={column.id} className="plot-line" hidden={!shows(column.id)} style={{ borderTopColor: column.color }}>
    <input
      className="plot-name"
      key={column.id + column.name}
      defaultValue={column.name}
      maxLength={80}
      autoFocus={column.name === ''}
      aria-label={say('Nom de l’intrigue', 'Plot line name')}
      placeholder={say('Nom de l’intrigue', 'Plot line name')}
      onBlur={(event) => {
        const name = event.target.value.trim();
        if (name !== column.name) patchColumn(column.id, { name });
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
    <div className="plot-tools">
      <input
        type="color"
        value={column.color}
 aria-label={say('Couleur', 'Color')}
        title={say('Couleur', 'Color')}
        onChange={(event) => patchColumn(column.id, { color: event.target.value })}
      />
      <button type="button" className="plot-icon" disabled={index === 0} title={say('Vers la gauche', 'Move left')} aria-label={say('Vers la gauche', 'Move left')} onClick={() => moveColumn(index, index - 1)}>
        <Icon name="arrowLeft" size={12} />
      </button>
      <button type="button" className="plot-icon" disabled={index === columns.length - 1} title={say('Vers la droite', 'Move right')} aria-label={say('Vers la droite', 'Move right')} onClick={() => moveColumn(index, index + 1)}>
        <Icon name="arrowRight" size={12} />
      </button>
      <button type="button" className="plot-icon plot-remove" title={say('Supprimer la colonne', 'Delete column')} aria-label={say('Supprimer la colonne', 'Delete column')} onClick={() => removeColumn(column.id)} onBlur={() => setConfirm(null)}>
        {confirm === column.id ? say('Supprimer ?', 'Delete?') : <Icon name="trash" size={12} />}
      </button>
           </div>
  </th>
       ))}
     </tr>
   </thead>
          <tbody>
            {rows.map((row, index) => {
const meta = data.chapterMeta?.[row.key];
       return (
  <tr key={row.key}>
    <th scope="row" className="plot-first" style={isScreenplay ? undefined : { borderLeftColor: chapterColorOf(meta) }}>
      <div className="plot-row-head">
        <span className="plot-number">{index + 1}</span>
        <button type="button" className="plot-title" onClick={() => open(row.key)}>{row.title}</button>
      </div>
      <div className="plot-tools">
        {!isScreenplay && <span className="plot-words">{String(counts[row.key] ?? 0) + say(' mots', ' words')}</span>}
        <button type="button" className="plot-icon plot-up" disabled={index === 0} title={say('Monter', 'Move up')} aria-label={say('Monter', 'Move up')} onClick={() => reorder(index, index - 1)}>↑</button>
 <button type="button" className="plot-icon plot-down" disabled={index === rows.length - 1} title={say('Descendre', 'Move down')} aria-label={say('Descendre', 'Move down')} onClick={() => reorder(index, index + 1)}>↓</button>
      </div>
      {!isScreenplay && (
 <Select
          block
   ariaLabel={t('chapterStatusMenuTitle')}
   value={chapterStatusOf(meta)}
   options={CHAPTER_STATUSES.map((status) => ({ value: status, label: chapterStatusText(t, status) }))}
   onChange={(value) => controller.setChapterMeta(row.key, { status: value as ChapterStatus })}
        />
      )}
    </th>
    {renderFields(
      row.title,
      meta ?? {},
      cited.get(row.key) ?? [],
      (patch) => controller.setChapterMeta(row.key, patch),
      () => controller.getChapterMeta(row.key).plot ?? {}
    )}
         </tr>
       );
     })}
     {planned.map((item, index) => {
       const title = item.title || say('Sans titre', 'Untitled');
return (
         <tr key={item.id} className="plot-planned">
    <th scope="row" className="plot-first">
      <div className="plot-row-head">
        <span className="plot-number">{rows.length + index + 1}</span>
 <input
          className="plot-name plot-planned-title"
   defaultValue={item.title}
          maxLength={200}
   autoFocus={item.title === ''}
   aria-label={say('Titre prévu', 'Planned title')}
          placeholder={say('Titre prévu', 'Planned title')}
          onBlur={(event) => {
     const next = event.target.value.trim();
     if (next !== item.title) patchPlanned(item.id, { title: next });
          }}
          onKeyDown={(event) => {
     if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </div>
      <div className="plot-tools">
        <span className="plot-words">{isScreenplay ? say('Prévue', 'Planned') : say('Prévu', 'Planned')}</span>
        <button type="button" className="plot-icon plot-up" disabled={index === 0} title={say('Monter', 'Move up')} aria-label={say('Monter', 'Move up')} onClick={() => movePlanned(index, index - 1)}>↑</button>
        <button type="button" className="plot-icon plot-down" disabled={index === planned.length - 1} title={say('Descendre', 'Move down')} aria-label={say('Descendre', 'Move down')} onClick={() => movePlanned(index, index + 1)}>↓</button>
        <button type="button" className="plot-icon plot-remove" title={say('Supprimer la ligne', 'Delete row')} aria-label={say('Supprimer la ligne', 'Delete row')} onClick={() => removePlanned(item.id)} onBlur={() => setConfirm(null)}>
          {confirm === item.id ? say('Supprimer ?', 'Delete?') : <Icon name="trash" size={12} />}
        </button>
      </div>
      <button type="button" className="plot-add plot-create" onClick={() => createFromPlan(item.id)}>
        {isScreenplay ? say('Créer la scène', 'Create the scene') : say('Créer le chapitre', 'Create the chapter')}
      </button>
    </th>
           {renderFields(
      title,
      item,
      [],
      (patch) => patchPlanned(item.id, patch),
      () => latestPlanned().find((entry) => entry.id === item.id)?.plot ?? {}
    )}
  </tr>
       );
     })}
          </tbody>
        </table>
        {rows.length === 0 && planned.length === 0 && (
   <p className="plot-hint">{isScreenplay ? say('Créez d’abord une scène.', 'Create a scene first.') : say('Créez d’abord un chapitre.', 'Create a chapter first.')}</p>
        )}
      </div>
    </div>
  );
}
