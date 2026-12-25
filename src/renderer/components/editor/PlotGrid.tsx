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
import type { ChapterStatus, PlotColumn } from '../../../shared/types';
import type { EditorController } from './useEditorController';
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

export function PlotGrid({ controller }: { controller: EditorController }): React.ReactElement {
  const { t, lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [confirm, setConfirm] = useState<string | null>(null);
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

  const addColumn = (): void => {
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const color = COLORS[columns.length % COLORS.length] as string;
    controller.setPlotColumns(columns.concat([{ id, name: '', color }]));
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
        <span className="plot-hint">
   {say('Une ligne par ', 'One row per ') + (isScreenplay ? say('scène', 'scene') : say('chapitre', 'chapter'))
     + say(', une colonne par intrigue. Rien n’est exporté.', ', one column per plot line. Nothing is exported.')}
        </span>
 <button type="button" className="plot-add" onClick={addColumn}>
   <Icon name="plus" size={14} /> {say('Intrigue', 'Plot line')}
        </button>
      </div>
      <div className="plot-scroll">
 <table className="plot-table">
   <thead>
     <tr>
       <th className="plot-first">{isScreenplay ? say('Scène', 'Scene') : say('Chapitre', 'Chapter')}</th>
<th className="plot-when">{say('Quand', 'When')}</th>
       <th className="plot-summary">{isScreenplay ? say('Résumé de la scène', 'Scene summary') : say('Résumé du chapitre', 'Chapter summary')}</th>
       <th className="plot-people">{say('Personnages', 'Characters')}</th>
       {columns.map((column, index) => (
  <th key={column.id} className="plot-line" style={{ borderTopColor: column.color }}>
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
       const chosen = (meta?.cast ?? []).filter((id) => people.some((person) => person.id === id));
       const suggested = (cited.get(row.key) ?? []).filter((id) => !chosen.includes(id));
       const nameOf = (id: string): string => people.find((person) => person.id === id)?.name ?? '';
       const setCast = (next: string[]): void => controller.setChapterMeta(row.key, { cast: next.length > 0 ? next : null });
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
    <td>
      <Cell
        className="plot-cell-when"
        value={meta?.when ?? ''}
 label={say('Quand', 'When') + ' : ' + row.title}
        maxLength={100}
 onSave={(text) => controller.setChapterMeta(row.key, { when: text.trim() ? text : null })}
      />
    </td>
           <td>
      <Cell
        className="plot-cell-summary"
        value={meta?.summary ?? ''}
        label={say('Résumé', 'Summary') + ' : ' + row.title}
        maxLength={2000}
        onSave={(text) => controller.setChapterMeta(row.key, { summary: text.trim() ? text : null })}
      />
           </td>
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
          ariaLabel={say('Ajouter un personnage', 'Add a character') + ' : ' + row.title}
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
    {columns.map((column) => (
      <td key={column.id} style={{ background: column.color + '12' }}>
        <Cell
          value={meta?.plot?.[column.id] ?? ''}
          label={(column.name || say('Intrigue', 'Plot line')) + ' : ' + row.title}
   maxLength={2000}
   onSave={(text) => {
     const plot: Record<string, string> = { ...(controller.getChapterMeta(row.key).plot ?? {}) };
            if (text.trim()) plot[column.id] = text;
     else delete plot[column.id];
     controller.setChapterMeta(row.key, { plot: Object.keys(plot).length > 0 ? plot : null });
   }}
        />
      </td>
           ))}
         </tr>
       );
     })}
   </tbody>
        </table>
        {rows.length === 0 && (
   <p className="plot-hint">{isScreenplay ? say('Créez d’abord une scène.', 'Create a scene first.') : say('Créez d’abord un chapitre.', 'Create a chapter first.')}</p>
        )}
      </div>
    </div>
  );
}
