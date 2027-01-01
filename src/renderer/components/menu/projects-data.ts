// Accueil : preparation, sauvegarde et nettoyage des donnees de projets (sans affichage).
import { createScreenplayProject } from '../../lib/screenplay';
import { migrateUiTabs } from '../../lib/wb-migration';
import type { ProjectData, ProjectType, ProjectsMap, ScreenplayConventionLanguage, ScreenplayInteriorExterior, ScreenplayPageFormat, WritingStats } from '../../../shared/types';

export interface NewProjectDraft {
  projectType: ProjectType | null;
  name: string;

  /**
   * Paramètres propres au scénario.
   */
  conventionLanguage: ScreenplayConventionLanguage;
  pageFormat: ScreenplayPageFormat;
  author: string;
  workingTitle: string;
  interiorExterior: ScreenplayInteriorExterior;
  customInteriorExterior: string;
  location: string;
  time: string;
}

/**
 * Retourne un nouveau brouillon de création de projet.
 */
export function createNewProjectDraft(
  defaultName: string
): NewProjectDraft {
  return {
    projectType: null,
    name: defaultName,
    conventionLanguage: 'fr',
    pageFormat: 'a4',
    author: '',
    workingTitle: '',
    interiorExterior: 'INT.',
    customInteriorExterior: '',
    location: '',
    time: ''
  };
}

/**
 * Normalise un projet importé ou provenant d'une ancienne version.
 *
 * Le World Building n'est pas converti ici : cela se fait avec
 * prepareWorldBuilding / prepareAllProjects. Un éventuel ancien
 * `customWbTypes` est conservé tel quel pour que la conversion puisse
 * le reprendre, mais il n'est plus créé.
 */
export function normalizeProjectData(
  data: ProjectData
): ProjectData {
  const projectType: ProjectType =
    data?.projectType === 'screenplay'
      ? 'screenplay'
      : 'novel';

  if (projectType === 'screenplay') {
    const fallback =
      createScreenplayProject({
        title: ''
      });

    return {
      ...data,
      projectType: 'screenplay',
      chapters: data?.chapters || {},
      world: data?.world || {},
      writingSessions: Array.isArray(
        data?.writingSessions
      )
        ? data.writingSessions
        : [],
      goals: Array.isArray(data?.goals)
        ? data.goals
        : [],
      screenplay:
        data?.screenplay ||
        fallback.screenplay
    };
  }

  return {
    ...data,
    projectType: 'novel',
    chapters: data?.chapters || {},
    world: data?.world || {},
    writingSessions: Array.isArray(
      data?.writingSessions
    )
      ? data.writingSessions
      : [],
    goals: Array.isArray(data?.goals)
      ? data.goals
      : []
  };
}

// ---------------------------------------------------------------------------
// MIGRATION DU WORLD BUILDING
// ---------------------------------------------------------------------------

/**
 * Indique si un projet contient au moins une fiche de World Building.
 */
export function hasWorldItems(
  data: ProjectData | null | undefined
): boolean {
  return (
    !!data &&
    !!data.world &&
    typeof data.world === 'object' &&
    Object.keys(data.world).length > 0
  );
}

export type BackupFunction = (
  name: string,
  data: ProjectData
) => Promise<unknown>;

/**
 * Récupère window.api.createBackup s'il existe.
 */
export function getBackupFunction(): BackupFunction | null {
  const api = window.api as unknown as {
    createBackup?: unknown;
  };

  if (typeof api.createBackup !== 'function') {
    return null;
  }

  return (api.createBackup as BackupFunction).bind(
    window.api
  );
}

/**
 * Sauvegarde les versions d'origine des projets convertis.
 * Retourne false si au moins une sauvegarde nécessaire a échoué.
 */
export async function backupOriginalProjects(
  originals: Record<string, ProjectData>
): Promise<boolean> {
  const toBackup = Object.entries(originals).filter(
    ([, original]) => hasWorldItems(original)
  );

  if (toBackup.length === 0) {
    return true;
  }

  const createBackup = getBackupFunction();

  if (!createBackup) {
    console.warn(
      'World Building : window.api.createBackup est introuvable, la conversion ne sera pas enregistrée.'
    );

    return false;
  }

  let allSucceeded = true;

  for (const [name, original] of toBackup) {
    try {
      await createBackup(name, original);
    } catch (error) {
      allSucceeded = false;

      console.error(
        `World Building : impossible de sauvegarder « ${name} » avant la conversion :`,
        error
      );
    }
  }

  return allSucceeded;
}

/**
 * Reconnecte les onglets de fiches enregistrés dans l'état de l'interface.
 */
export async function migrateStoredUiState(
  projects: ProjectsMap
): Promise<void> {
  let uiState: Awaited<
    ReturnType<typeof window.api.getUiState>
  >;

  try {
    uiState = await window.api.getUiState();
  } catch (error) {
    console.error(
      "World Building : impossible de lire l'état de l'interface :",
      error
    );

    return;
  }

  if (!uiState) {
    return;
  }

  let changed = false;

  Object.entries(projects).forEach(
    ([name, data]) => {
      const projectUi = uiState[name];

      if (!projectUi) {
        return;
      }

      const result = migrateUiTabs(
        projectUi,
        data
      );

      if (result.changed) {
        uiState[name] = result.ui;
        changed = true;
      }
    }
  );

  if (!changed) {
    return;
  }

  try {
    await window.api.saveUiState(uiState);
  } catch (error) {
    console.error(
      "World Building : impossible d'enregistrer les onglets reconnectés :",
      error
    );
  }
}

/**
 * Supprime l'ancien historique quotidien associé à un projet supprimé.
 */
export async function deleteWritingStatsProject(
  projectName: string
): Promise<void> {
  let stats: WritingStats;

  try {
    stats =
      (await window.api.getWritingStats()) ||
      {};
  } catch (error) {
    console.error(
      'Impossible de charger les statistiques pendant la suppression :',
      error
    );

    return;
  }

  if (!stats.projects?.[projectName]) {
    return;
  }

  const projects = {
    ...stats.projects
  };

  delete projects[projectName];

  try {
    await window.api.saveWritingStats({
      ...stats,
      projects
    });
  } catch (error) {
    console.error(
      'Impossible de supprimer les statistiques du projet :',
      error
    );
  }
}
