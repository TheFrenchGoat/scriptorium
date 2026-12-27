// « Coller un tableau » : reprend un tableau de tableur dans la grille, avec un
// aperçu. Les cases déjà remplies ne sont jamais remplacées.
import { useState } from 'react';
import { useI18n } from '../../i18n';
import { Modal } from '../common/Modal';
import { readPastedTable, type TableColumn } from '../../lib/plot-paste';

interface Props {
  /** Titres des lignes existantes, dans l'ordre (chapitres puis prévus). */
  titles: string[];
  onCancel: () => void;
  onImport: (columns: TableColumn[], lines: string[][]) => void;
}

export function PlotPasteModal({ titles, onCancel, onImport }: Props) {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [text, setText] = useState('');
  const table = readPastedTable(text);
  const titleColumn = table?.columns.find((column) => column.field === 'title');
  const target = (column: TableColumn): string => {
    if (column.field === 'number') return say('ignorée', 'ignored');
    if (column.field === 'when') return say('Quand', 'When');
    if (column.field === 'title') return say('titre des lignes prévues', 'title of planned rows');
    if (column.field === 'summary') return say('Résumé', 'Summary');
    return say('colonne d’intrigue', 'plot line column');
  };
  const added = table ? Math.max(0, table.lines.length - titles.length) : 0;

  return (
    <Modal
      open
      title={say('Coller un tableau', 'Paste a table')}
      width="min(760px, 95vw)"
      onCancel={onCancel}
      footer={
 <>
   <button type="button" onClick={onCancel}>{say('Annuler', 'Cancel')}</button>
          <button type="button" className="plot-paste-confirm" disabled={!table} onClick={() => { if (table) onImport(table.columns, table.lines); }}>
   {say('Ajouter à la grille', 'Add to the grid')}
          </button>
        </>
      }
    >
      <p className="plot-hint">{say('Dans LibreOffice ou Excel, sélectionnez votre tableau avec la ligne des titres, copiez, puis collez ici.', 'In your spreadsheet, select the table with its header row, copy, then paste here.')}</p>
      <textarea className="plot-paste-input" autoFocus value={text} onChange={(event) => setText(event.target.value)} aria-label={say('Tableau à coller', 'Table to paste')} />
      {text !== '' && !table && <p className="plot-hint">{say('Aucun tableau reconnu : il faut une ligne de titres et au moins une ligne remplie.', 'No table found: a header row and at least one filled row are needed.')}</p>}
      {table && (
        <div className="plot-paste-preview">
   <p>{table.columns.map((column) => column.header + ' → ' + target(column)).join(' · ')}</p>
   <ol>
   {table.lines.map((line, index) => (
     <li key={index}>
       {titles[index] !== undefined
 ? say('complète « ', 'completes “') + titles[index] + say(' »', '”')
         : say('nouvelle ligne prévue « ', 'new planned row “') + ((titleColumn && line[titleColumn.index]) || say('Sans titre', 'Untitled')) + say(' »', '”')}
     </li>
   ))}
          </ol>
   <p className="plot-hint">
   {say('Les lignes sont reprises dans l’ordre. Les cases déjà remplies sont gardées telles quelles.', 'Rows are taken in order. Cells already filled are kept.')}
   {added > 0 ? ' ' + added + say(' ligne(s) prévue(s) seront créées.', ' planned row(s) will be created.') : ''}
   </p>
        </div>
      )}
    </Modal>
  );
}
