// Statistiques communes : sessions de tous les projets reunies, et objectifs
// communs ranges dans les reglages (pas dans un projet).
import type { ProjectData, ProjectGoal, WritingSession } from '../../shared/types';
import { goalWords } from './stats';

/** Ce dont la fenetre Statistiques a besoin : un projet, ou tous. */
export interface StatsSource {
  data(): ProjectData;
  save(): Promise<unknown>;
  saveWholeProject(): Promise<unknown>;
}

export interface AllProjectsSource extends StatsSource {
  /** Total des mots de tous les projets. */
  words: number;
}

/** Sessions de tous les projets. Une copie de projet ne compte pas ses sessions deux fois. */
export function mergeSessions(projects: Record<string, ProjectData>): WritingSession[] {
  const seen = new Set<string>();
  const result: WritingSession[] = [];
  for (const [projectName, data] of Object.entries(projects)) {
    for (const session of Array.isArray(data?.writingSessions) ? data.writingSessions : []) {
      if (session.id) {
        if (seen.has(session.id)) continue;
        seen.add(session.id);
      }
      result.push({ ...session, projectName });
    }
  }
  return result;
}

/** open : projet ouvert dans l'editeur, plus a jour que le disque. */
export async function loadAllProjects(open?: { projectName: string; data(): ProjectData }): Promise<AllProjectsSource> {
  const [stored, goals] = await Promise.all([window.api.getProjects(), window.api.getGlobalGoals()]);
  const projects: Record<string, ProjectData> = { ...(stored ?? {}) };
  if (open) projects[open.projectName] = open.data();
  const merged = {
    projectType: 'novel', chapters: {}, world: {},
    writingSessions: mergeSessions(projects),
    goals: goals as ProjectGoal[]
  } as unknown as ProjectData;
  return {
    data: () => merged,
    words: Object.values(projects).reduce((total, data) => total + (data ? goalWords(data) : 0), 0),
    save: () => Promise.resolve(),
    saveWholeProject: () => window.api.saveGlobalGoals(merged.goals ?? [])
  };
}
