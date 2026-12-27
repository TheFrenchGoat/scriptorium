// src/renderer/components/common/GuidedTour.tsx
// Visite guidee (1.11) : quelques bulles a la premiere ouverture d'un projet,
// relancables depuis Parametres > Aide. Les bulles ne bloquent rien.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../i18n';
import './guided-tour.css';

export const TOUR_SEEN_KEY = 'scriptorium.tour.seen';
export const TOUR_EVENT = 'scriptorium:tour';

interface Step {
  target: string;
  fr: [string, string];
  en: [string, string];
}

const STEPS: Step[] = [
  {
    target: '#chapterList',
    fr: ['Vos chapitres', 'La liste de vos chapitres ou de vos scènes. Cliquez pour ouvrir, faites glisser pour changer l’ordre.'],
    en: ['Your chapters', 'Your chapters or scenes. Click to open, drag to reorder.']
  },
  {
    target: '.wb-ws-open-btn',
    fr: ['L’Atelier', 'Fiches des personnages et des lieux, relations, frise et carte de votre univers.'],
    en: ['The Workshop', 'Character and place sheets, relations, timeline and map of your world.']
  },
  {
    target: '#btnBookPlan',
    fr: ['La grille d’intrigue', 'Une ligne par chapitre, une colonne par intrigue. Vous pouvez aussi préparer des chapitres à venir.'],
    en: ['The plot grid', 'One row per chapter, one column per plot line. You can also plan chapters ahead.']
  },
  {
    target: '#btnNewWB',
    fr: ['Vos fiches', 'Créez un personnage, un lieu ou un objet. Son nom est ensuite surligné dans le texte : survolez-le pour voir la fiche.'],
    en: ['Your sheets', 'Create a character, a place or an object. Its name is then highlighted in the text: hover it to see the sheet.']
  },
  {
    target: '.toolbar-dico-btn',
    fr: ['Le dictionnaire', 'Définitions, synonymes et rimes, même sans Internet. Sélectionnez un mot puis Ctrl+D.'],
    en: ['The dictionary', 'French definitions, synonyms and rhymes, even offline. Select a word, then Ctrl+D.']
  },
  {
    target: '#btnDrafts',
    fr: ['Les brouillons', 'Gardez une version avant de réécrire, et mettez en réserve les passages pas encore placés.'],
    en: ['Drafts', 'Keep a version before rewriting, and put passages aside for later.']
  },
  {
    target: '#btnSession',
    fr: ['Les sessions', 'Lancez un minuteur et suivez les mots écrits pendant votre séance.'],
    en: ['Writing sessions', 'Start a timer and follow the words written during your session.']
  },
  {
    target: '#btnStats',
    fr: ['Les statistiques', 'Votre progression, vos objectifs et le nombre de mots par chapitre.'],
    en: ['Statistics', 'Your progress, goals and word count per chapter.']
  },
  {
    target: '#btnExportMenu',
    fr: ['L’export', 'Créez un PDF ou un document Word, avec un aperçu de la mise en page.'],
    en: ['Export', 'Create a PDF or a Word document, with a preview of the layout.']
  },
  {
    target: '#btnSettingsToggle',
    fr: ['Les paramètres', 'Apparence, correction, sauvegardes et raccourcis. La visite se relance depuis l’onglet Aide.'],
    en: ['Settings', 'Appearance, proofreading, backups and shortcuts. Replay this tour from the Help tab.']
  }
];

export function GuidedTour() {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);
  const card = useRef<HTMLDivElement | null>(null);
  const step = steps[index];

  const start = (): void => {
    setIndex(0);
    setSteps(STEPS.filter((item) => (document.querySelector(item.target)?.getClientRects().length ?? 0) > 0));
  };
  const finish = (): void => {
    window.localStorage.setItem(TOUR_SEEN_KEY, '1');
    setSteps([]);
  };

  useEffect(() => {
    // Premiere fois seulement, une fois l'editeur affiche et sans autre fenetre.
    let timer = 0;
    const later = (): void => {
      timer = window.setTimeout(() => {
 if (window.localStorage.getItem(TOUR_SEEN_KEY)) return;
        if (document.querySelector('.modal-overlay, .modal-backdrop')) later();
        else start();
      }, 900);
    };
    later();
    window.addEventListener(TOUR_EVENT, start);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(TOUR_EVENT, start);
    };
  }, []);

  useLayoutEffect(() => {
    if (!step) return undefined;
    const target = document.querySelector<HTMLElement>(step.target);
    if (!target) return undefined;
    target.classList.add('tour-target');
    const position = (): void => {
      const rect = target.getBoundingClientRect();
      const width = card.current?.offsetWidth ?? 300;
      const height = card.current?.offsetHeight ?? 160;
      // A droite de la cible si elle est haute (la liste), sinon dessous ou dessus.
      const beside = rect.height > 120 && rect.right + width + 16 < window.innerWidth;
      const below = rect.bottom + height + 16 < window.innerHeight;
      const top = beside ? rect.top : below ? rect.bottom + 10 : rect.top - height - 10;
      const left = beside ? rect.right + 12 : rect.left;
      setPlace({ top: Math.max(8, Math.min(top, window.innerHeight - height - 8)), left: Math.max(8, Math.min(left, window.innerWidth - width - 8)) });
    };
    position();
    window.addEventListener('resize', position);
    return () => {
      target.classList.remove('tour-target');
      window.removeEventListener('resize', position);
    };
  }, [step, lang]);

  if (!step) return null;
  const [title, text] = lang === 'en' ? step.en : step.fr;
  const last = index === steps.length - 1;

  return createPortal(
    <div ref={card} className="tour-card" role="dialog" aria-label={say('Visite guidée', 'Guided tour')} style={place ?? { top: -999, left: -999 }} onKeyDown={(event) => { if (event.key === 'Escape') finish(); }}>
      <div className="tour-count">{index + 1 + ' / ' + steps.length}</div>
      <strong className="tour-title">{title}</strong>
      <p className="tour-text">{text}</p>
      <div className="tour-actions">
 {!last && <button type="button" className="tour-skip" onClick={finish}>{say('Passer', 'Skip')}</button>}
        <button type="button" className="tour-next" onClick={() => (last ? finish() : setIndex(index + 1))}>{last ? say('Terminer', 'Done') : say('Suivant', 'Next')}</button>
      </div>
    </div>,
    document.body
  );
}
