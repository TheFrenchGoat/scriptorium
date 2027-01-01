// Mots ecrits hors session : le logiciel note chaque jour les mots gagnes par
// projet (writingStats). Ce qui depasse les sessions du jour a ete ecrit sans
// session. Ces mots prennent la forme de sessions sans duree, pour les graphiques ;
// ils ne sont jamais enregistres dans un projet.
import type { WritingSession, WritingStats } from '../../shared/types';
import { getDateKey, parseDateKey } from './stats';

export type DailyWords = Record<string, Record<string, number>>;

/** Mots de chaque jour, par projet. */
export function dailyWords(stats: WritingStats | null | undefined): DailyWords {
  const result: DailyWords = {};
  for (const [name, bucket] of Object.entries(stats?.projects ?? {})) {
    if (bucket?.history && typeof bucket.history === 'object') result[name] = bucket.history;
  }
  return result;
}

/** sessions : celles de ce projet seulement. Un jour ou l'on a surtout efface compte zero. */
export function wordsOutsideSessions(
  projectName: string,
  history: Record<string, number> | undefined,
  sessions: WritingSession[]
): WritingSession[] {
  const inSessions = new Map<string, number>();
  const overnight = new Set<string>();
  for (const session of sessions) {
    const start = new Date(session.startedAt);
    if (!Number.isFinite(start.getTime())) continue;
    const key = getDateKey(start);
    inSessions.set(key, (inSessions.get(key) ?? 0) + (Number(session.wordsWritten) || 0));
    const end = new Date(session.endedAt);
    if (Number.isFinite(end.getTime()) && getDateKey(end) !== key) overnight.add(key);
  }

  const result: WritingSession[] = [];
  for (const [key, value] of Object.entries(history ?? {})) {
    const day = parseDateKey(key);
    if (!day) continue;
    const words = (Number(value) || 0) - (inSessions.get(key) ?? 0);

    // Session passee minuit : ses derniers mots sont notes le lendemain.
    const before = new Date(day);
    before.setDate(before.getDate() - 1);
    const beforeKey = getDateKey(before);
    const carried = overnight.has(beforeKey)
      ? Math.max(0, (inSessions.get(beforeKey) ?? 0) - (Number(history?.[beforeKey]) || 0))
      : 0;

    const outside = words - carried;
    if (outside <= 0) continue;
    day.setHours(0, 0, 1, 0);
    const moment = day.toISOString();
    result.push({
      id: 'hors-session:' + projectName + ':' + key,
      projectName,
      startedAt: moment,
      endedAt: moment,
      durationSeconds: 0,
      wordsWritten: outside
    } as WritingSession);
  }
  return result;
}
