// Compteur anonyme : rien ne part avant un oui, puis au plus un signal par
// jour, un par mois, et un seul pour la premiere participation. Le choix et les
// dates restent sur cet ordinateur et ne sont jamais envoyes.

const KEY = 'scriptorium.usage';

export type UsageChoice = 'yes' | 'no' | null;

interface UsageState {
  choice: UsageChoice;
  /** Premiere participation deja comptee. */
  first: boolean;
  /** Dernier jour et dernier mois comptes. */
  day: string;
  month: string;
}

function read(): UsageState {
  const state: UsageState = { choice: null, first: false, day: '', month: '' };
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<UsageState> | null;
    if (raw?.choice === 'yes' || raw?.choice === 'no') state.choice = raw.choice;
    state.first = raw?.first === true;
    if (typeof raw?.day === 'string') state.day = raw.day;
    if (typeof raw?.month === 'string') state.month = raw.month;
  } catch {
    // Reglage illisible : la question sera reposee, rien n'est envoye.
  }
  return state;
}

function write(state: UsageState): void {
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function usageChoice(): UsageChoice {
  return read().choice;
}

/** Signaux a envoyer maintenant. */
export function dueSignals(state: UsageState, now: Date): string[] {
  if (state.choice !== 'yes') return [];
  const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const day = month + '-' + String(now.getDate()).padStart(2, '0');
  const due: string[] = [];
  if (!state.first) due.push('premiere_fois');
  if (state.day !== day) due.push('actif_jour');
  if (state.month !== month) due.push('actif_mois');
  return due;
}

let sending = false;

/** Envoie les signaux dus. Un echec (hors connexion) sera retente plus tard. */
export async function countUsage(): Promise<void> {
  if (sending) return;
  const now = new Date();
  const due = dueSignals(read(), now);
  if (due.length === 0) return;
  sending = true;
  try {
    if (!(await window.api.usageActive()) || read().choice !== 'yes') return;
    // Numero tire au hasard a chaque envoi : il ne relie pas deux envois.
    await window.api.sendUsage(due, now.toISOString(), crypto.randomUUID());
    const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    write({ choice: read().choice, first: true, day: month + '-' + String(now.getDate()).padStart(2, '0'), month });
  } catch (error) {
    console.warn('Compteur anonyme :', error);
  } finally {
    sending = false;
  }
}

export function setUsageChoice(choice: 'yes' | 'no'): void {
  write({ ...read(), choice });
  if (choice === 'yes') void countUsage();
}
