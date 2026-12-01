// src/renderer/components/common/Christmas.tsx
// Theme Noel (lot G1) : neige facultative et annonce unique du theme.
// - La neige ne s'affiche qu'avec le theme Noel et la case Neige cochee
//   (Parametres, choix du theme). Elle ne bloque aucun clic et disparait
//   quand Windows demande de reduire les animations (voir christmas.css).
// - L'annonce s'affiche une seule fois, a la premiere ouverture d'un projet.

import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { Modal } from './Modal';
import { useI18n } from '../../i18n';
import './christmas.css';

const SNOW_KEY = 'scriptorium.christmasSnow';
const SNOW_EVENT = 'scriptorium:christmas-snow';
const ANNOUNCE_KEY = 'scriptorium.christmasAnnounceSeen';
const FLAKE_COUNT = 70;

function readSnow(): boolean {
  try {
    return window.localStorage.getItem(SNOW_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSnow(value: boolean): void {
  try {
    window.localStorage.setItem(SNOW_KEY, value ? '1' : '0');
  } catch {
    // Stockage indisponible : le choix ne vaut que pour cette session.
  }
  window.dispatchEvent(new CustomEvent<boolean>(SNOW_EVENT, { detail: value }));
}

// Case Neige : partagee entre les Parametres et l'affichage de la neige.
export function useChristmasSnow(): [boolean, (value: boolean) => void] {
  const [snow, setSnowState] = useState<boolean>(() => readSnow());

  useEffect(() => {
    const onChange = (event: Event): void => {
      setSnowState((event as CustomEvent<boolean>).detail === true);
    };
    window.addEventListener(SNOW_EVENT, onChange);
    return () => window.removeEventListener(SNOW_EVENT, onChange);
  }, []);

  const setSnow = useCallback((value: boolean): void => {
    writeSnow(value);
  }, []);

  return [snow, setSnow];
}

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

// Flocons calcules une fois, sans hasard : positions et vitesses variees.
function makeFlakes(): Flake[] {
  const flakes: Flake[] = [];
  for (let i = 0; i < FLAKE_COUNT; i += 1) {
    const a = ((i * 37) % 100) / 100;
    const b = ((i * 53 + 17) % 100) / 100;
    const c = ((i * 71 + 29) % 100) / 100;
    flakes.push({
      left: Math.round(a * 1000) / 10,
      size: 5 + Math.round(b * 5),
      duration: 10 + Math.round(c * 100) / 10,
      delay: -Math.round(b * 180) / 10,
      drift: Math.round((c - 0.5) * 80),
      opacity: Math.round((0.75 + a * 0.25) * 100) / 100
    });
  }
  return flakes;
}

const FLAKES = makeFlakes();

function flakeStyle(flake: Flake): CSSProperties {
  return {
    left: flake.left + '%',
    width: flake.size + 'px',
    height: flake.size + 'px',
    opacity: flake.opacity,
    animationDuration: flake.duration + 's',
    animationDelay: flake.delay + 's',
    '--flake-drift': flake.drift + 'px'
  } as CSSProperties;
}

export interface ChristmasSnowProps {
  active: boolean;
}

// Neige du theme Noel : calque transparent aux clics.
export function ChristmasSnow({ active }: ChristmasSnowProps): ReactElement | null {
  const [snow] = useChristmasSnow();
  if (!active || !snow) return null;
  return (
    <div className="christmas-snow" aria-hidden="true">
      {FLAKES.map((flake, index) => (
        <span key={index} className="christmas-flake" style={flakeStyle(flake)} />
      ))}
    </div>
  );
}

function announceSeen(): boolean {
  try {
    return window.localStorage.getItem(ANNOUNCE_KEY) === '1';
  } catch {
    return true;
  }
}

function markAnnounceSeen(): void {
  try {
    window.localStorage.setItem(ANNOUNCE_KEY, '1');
  } catch {
    // Stockage indisponible : l'annonce pourra revenir au prochain lancement.
  }
}

export interface ChristmasAnnounceProps {
  // Vrai quand un projet est ouvert (roman ou scenario).
  active: boolean;
  // Vrai quand le theme Noel est deja choisi : l'annonce est alors inutile.
  themeActive: boolean;
  onTry: () => void;
}

// Annonce du theme Noel : une seule fois, a la premiere ouverture d'un projet.
export function ChristmasAnnounce({ active, themeActive, onTry }: ChristmasAnnounceProps): ReactElement | null {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active || open || announceSeen()) return;
    if (themeActive) {
      markAnnounceSeen();
      return;
    }
    setOpen(true);
  }, [active, themeActive, open]);

  const close = useCallback((): void => {
    markAnnounceSeen();
    setOpen(false);
  }, []);

  const tryTheme = useCallback((): void => {
    markAnnounceSeen();
    setOpen(false);
    onTry();
  }, [onTry]);

  if (!open) return null;

  return (
    <Modal
      open
      title={t('christmasAnnounceTitle')}
      width={460}
      onCancel={close}
      onPrimary={tryTheme}
      footer={
        <>
          <button type="button" className="christmas-announce-close" onClick={close}>
            {t('close')}
          </button>
          <button type="button" className="btn-primary christmas-announce-try" onClick={tryTheme}>
            {t('christmasAnnounceTry')}
          </button>
        </>
      }
    >
      <div className="christmas-announce">
        <span className="theme-swatch theme-swatch-christmas" aria-hidden="true">
          Aa
          <span className="theme-swatch-accent" />
        </span>
        <p>{t('christmasAnnounceText')}</p>
      </div>
    </Modal>
  );
}
