// src/renderer/lib/history-clock.ts
//
// Ordre commun des deux historiques d'un scénario (1.5.4) :
// - le texte et les en-têtes des scènes (piles de ScreenplayEditor) ;
// - les actions sur les scènes (ProjectHistory : créer, supprimer, renommer, déplacer).
// Chaque étape reçoit un numéro croissant ; Annuler / Rétablir choisit la plus
// récente des deux. L'historique du projet est interrogé par deux événements,
// reçus par ProjectHistoryToast (qui connaît le contrôleur).

export type HistoryDirection = 'undo' | 'redo';

/** Question posée à l'historique du projet ; tick vaut -1 si la pile est vide. */
export interface ProjectHistoryQuery {
  direction: HistoryDirection;
  tick: number;
}

/** Événement synchrone : le récepteur remplit detail.tick (ProjectHistoryQuery). */
export const PROJECT_HISTORY_QUERY_EVENT = 'scriptorium:project-history-query';

/** Annule ou rétablit l'action de projet la plus récente. Détail : 'undo' ou 'redo'. */
export const PROJECT_HISTORY_RUN_EVENT = 'scriptorium:project-history-run';

let lastTick = 0;

/** Numéro suivant, toujours plus grand que les précédents. */
export function nextHistoryTick(): number {
  lastTick += 1;
  return lastTick;
}

/** Numéro de la dernière action de projet de cette pile ; -1 si vide ou sans réponse. */
export function queryProjectHistoryTick(direction: HistoryDirection): number {
  if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return -1;
  const detail: ProjectHistoryQuery = { direction, tick: -1 };
  try {
    window.dispatchEvent(new CustomEvent<ProjectHistoryQuery>(PROJECT_HISTORY_QUERY_EVENT, { detail }));
  } catch {
    return -1;
  }
  return detail.tick;
}

/** Demande d'annuler ou de rétablir l'action de projet la plus récente. */
export function runProjectHistoryStep(direction: HistoryDirection): void {
  if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return;
  window.dispatchEvent(new CustomEvent<HistoryDirection>(PROJECT_HISTORY_RUN_EVENT, { detail: direction }));
}
