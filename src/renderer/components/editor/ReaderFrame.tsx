// src/renderer/components/editor/ReaderFrame.tsx
// Cadre commun des deux modes lecture (roman et scenario) : plein ecran,
// barres, panneaux, bords a cliquer, clavier et molette.
//
// Pendant la lecture, le reste de l'application est inactif (attribut
// inert) et ne recoit aucune touche.

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { READING_THEMES, type ReadingTheme } from '../../lib/reading';
import { Icon } from '../common/Icon';
import './reading-mode.css';

const WHEEL_PAUSE_MS = 350;

export const READER_TEXTS = {
  fr: {
    close: 'Quitter la lecture', contents: 'Sommaire', display: 'Affichage', edit: 'Modifier ici',
    editHint: 'Revenir dans l’éditeur, à ce passage', previous: 'Page précédente', next: 'Page suivante',
    smaller: 'Réduire le texte', larger: 'Agrandir le texte', size: 'Taille', font: 'Police', background: 'Fond',
    light: 'Clair', sepia: 'Sépia', dark: 'Sombre', empty: 'Ce chapitre est vide.', end: 'Fin du roman',
    page: 'Page', of: 'sur', left: 'restantes', about: 'environ', reader: 'Mode lecture',
    role: 'Rôle', noRole: 'Aucun rôle surligné', line: 'réplique', titlePage: 'Page de titre',
    endScript: 'Fin du scénario', noCharacters: 'Aucun personnage ne parle.'
  },
  en: {
    close: 'Leave reading mode', contents: 'Contents', display: 'Display', edit: 'Edit here',
    editHint: 'Go back to the editor, at this passage', previous: 'Previous page', next: 'Next page',
    smaller: 'Smaller text', larger: 'Larger text', size: 'Size', font: 'Font', background: 'Background',
    light: 'Light', sepia: 'Sepia', dark: 'Dark', empty: 'This chapter is empty.', end: 'End of the novel',
    page: 'Page', of: 'of', left: 'left', about: 'about', reader: 'Reading mode',
    role: 'Role', noRole: 'No highlighted role', line: 'line', titlePage: 'Title page',
    endScript: 'End of the screenplay', noCharacters: 'No character speaks.'
  }
};
export type ReaderTexts = (typeof READER_TEXTS)['fr'];

/** « 45 min », « 1 h 05 ». */
export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;
  const rest = total % 60;
  return rest === 0 ? `${Math.floor(total / 60)} h` : `${Math.floor(total / 60)} h ${String(rest).padStart(2, '0')}`;
}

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

export interface ReaderPanel {
  id: string;
  label: string;
  side: 'left' | 'right';
  className: string;
  render: (close: () => void) => React.ReactNode;
}

export interface ReaderFrameProps {
  text: ReaderTexts;
  title: string;
  theme: ReadingTheme;
  panels: ReaderPanel[];
  onClose: () => void;
  onEdit: () => void;
  canEdit: boolean;
  /** Page suivante (1) ou precedente (-1). */
  onTurn: (direction: 1 | -1) => void;
  canTurn: (direction: 1 | -1) => boolean;
  /** Descendre ou monter dans une page plus haute que l'ecran ; faux au bord. */
  onScroll?: (direction: 1 | -1) => boolean;
  /** La molette fait-elle encore defiler la page ? */
  canScroll?: (direction: 1 | -1) => boolean;
  onEdge: (edge: 'first' | 'last') => void;
  onSize: (direction: 1 | -1) => void;
  pages: string;
  progress: number;
  status: string;
  children: React.ReactNode;
}

export function ReaderFrame(props: ReaderFrameProps): React.ReactElement {
  const { text, panels, onClose, onTurn, canTurn } = props;
  const [panel, setPanel] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closePanel = (): void => setPanel(null);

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
      if (panel !== null) closePanel();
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
    // Dans une liste, ces touches font defiler la liste.
    const inList = panel !== null && panel !== 'display';
    if (inList && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) return;

    const step = (direction: 1 | -1): void => {
      if (!props.onScroll?.(direction)) onTurn(direction);
    };
    const actions: Record<string, () => void> = {
      ArrowRight: () => onTurn(1),
      ArrowDown: () => step(1),
      PageDown: () => step(1),
      ' ': () => step(event.shiftKey ? -1 : 1),
      ArrowLeft: () => onTurn(-1),
      ArrowUp: () => step(-1),
      PageUp: () => step(-1),
      Home: () => props.onEdge('first'),
      End: () => props.onEdge('last'),
      '+': () => props.onSize(1),
      '-': () => props.onSize(-1)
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
    const direction = event.deltaY > 0 ? 1 : -1;
    const now = Date.now();
    if (props.canScroll?.(direction)) {
      // La page defile d'abord ; elle ne tourne qu'au cran suivant.
      wheelRef.current = now;
      return;
    }
    if (now - wheelRef.current < WHEEL_PAUSE_MS) return;
    wheelRef.current = now;
    onTurn(direction);
  };

  const openPanel = panels.find((item) => item.id === panel);
  const panelButtons = (side: 'left' | 'right'): React.ReactNode =>
    panels
      .filter((item) => item.side === side)
      .map((item) => (
        <button
          key={item.id}
   type="button"
   aria-expanded={panel === item.id}
   onClick={() => setPanel((old) => (old === item.id ? null : item.id))}
        >
          {item.label}
        </button>
      ));

  return createPortal(
    <div
      ref={rootRef}
      className="reader"
      data-reading-theme={props.theme}
      role="dialog"
      aria-modal="true"
      aria-label={text.reader}
      tabIndex={-1}
    >
      <header className="reader-bar">
        <div className="reader-group">
          <button type="button" className="reader-close" title={text.close} aria-label={text.close} onClick={onClose}>
     <Icon name="close" />
          </button>
          {panelButtons('left')}
        </div>
        <span className="reader-title">{props.title}</span>
        <div className="reader-group reader-group-end">
   {panelButtons('right')}
   <button type="button" title={text.editHint} disabled={!props.canEdit} onClick={props.onEdit}>
            <Icon name="pencil" size={14} /> {text.edit}
   </button>
        </div>
      </header>

      {openPanel && <div className="reader-veil" onMouseDown={closePanel} />}
      {openPanel && (
        <div className={`reader-panel ${openPanel.className}`} role="group" aria-label={openPanel.label}>
          {openPanel.render(closePanel)}
        </div>
      )}

      <main className="reader-main" onWheel={onWheel}>
        <button
   type="button" className="reader-turn" title={text.previous} aria-label={text.previous}
          disabled={!canTurn(-1)} onClick={() => onTurn(-1)}
        >
   <Icon name="chevronLeft" size={26} />
        </button>
 {props.children}
        <button
   type="button" className="reader-turn" title={text.next} aria-label={text.next}
          disabled={!canTurn(1)} onClick={() => onTurn(1)}
 >
   <Icon name="chevronRight" size={26} />
 </button>
      </main>

      <footer className="reader-foot">
        <span className="reader-pages">{props.pages}</span>
        <div className="reader-progress" aria-hidden="true">
   <div style={{ width: `${props.progress}%` }} />
 </div>
        <span className="reader-left">{props.status}</span>
      </footer>
    </div>,
    document.body
  );
}

/** Boutons - et +, avec la valeur au milieu. */
export function ReaderSize({ text, value, canShrink, canGrow, onSize }: {
  text: ReaderTexts;
  value: string;
  canShrink: boolean;
  canGrow: boolean;
  onSize: (direction: 1 | -1) => void;
}): React.ReactElement {
  return (
    <>
      <span>{text.size}</span>
      <div>
        <button type="button" aria-label={text.smaller} title={text.smaller} disabled={!canShrink} onClick={() => onSize(-1)}>
   <Icon name="minus" size={14} />
        </button>
        <output>{value}</output>
 <button type="button" aria-label={text.larger} title={text.larger} disabled={!canGrow} onClick={() => onSize(1)}>
   <Icon name="plus" size={14} />
        </button>
      </div>
    </>
  );
}

export function ReaderThemes({ text, value, onChange }: {
  text: ReaderTexts;
  value: ReadingTheme;
  onChange: (theme: ReadingTheme) => void;
}): React.ReactElement {
  return (
    <>
      <span>{text.background}</span>
      <div>
 {READING_THEMES.map((theme) => (
   <button key={theme} type="button" aria-pressed={value === theme} onClick={() => onChange(theme)}>
     {text[theme]}
   </button>
        ))}
      </div>
    </>
  );
}
