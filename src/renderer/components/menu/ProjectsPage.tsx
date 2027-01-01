// src/renderer/components/menu/ProjectsPage.tsx
//
// Écran d'accueil :
// - liste des projets ;
// - création d'un roman ou d'un scénario ;
// - importation ;
// - renommage ;
// - exportation ;
// - suppression ;
// - paramètres généraux (thème, langue, police de l'interface, correcteur,
//   mises à jour) via la fenêtre HomeSettingsModal.
//
// Les anciens projets qui ne possèdent pas encore `projectType` sont
// automatiquement considérés comme des romans.
//
// World Building : au chargement, les projets à l'ancien format sont
// convertis au format 2. Une sauvegarde de chaque projet qui contenait des
// fiches est faite avant l'enregistrement du résultat. Les onglets de fiches
// ouverts sont ensuite reconnectés à leurs identifiants.

import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { useI18n } from '../../i18n';
import { useDialogs } from '../common/Dialogs';
import { Modal } from '../common/Modal';
import { ProjectCard } from './ProjectCard';
import {
  countNovelWords,
  markProjectOpened,
  readOpenedProjects,
  readProjectSort,
  renameOpenedProject,
  saveProjectSort,
  sortProjectNames,
  type ProjectSortMode
} from '../../lib/project-sort';
import { countScreenplayProjectWords } from '../../lib/screenplay';
import { Icon } from '../common/Icon';
import { Select } from '../common/Select';
import { HomeSettingsModal } from './HomeSettingsModal';
import { StatsModal } from '../editor/modals/StatsModal';
import { ImportPreviewModal } from './ImportPreviewModal';
import { ScreenplayImportPreviewModal } from './ScreenplayImportPreviewModal';
import { describeError } from '../../lib/errors';
import { renameWritingStatsProject } from '../../lib/writing-stats-rename';
import {
  createScreenplayProject,
  getDefaultSceneHeading
} from '../../lib/screenplay';
import { createDefaultCategories } from '../../lib/wb-config';
import {
  migrateUiTabs,
  prepareAllProjects,
  prepareWorldBuilding
} from '../../lib/wb-migration';
import { WB_FORMAT_VERSION } from '../../../shared/types';
import type {
  ImportedProject,
  ProjectData,
  ProjectType,
  ProjectsMap,
  ScreenplayConventionLanguage,
  ScreenplayInteriorExterior,
  ScreenplayPageFormat,
  ThemeName,
  WritingStats
} from '../../../shared/types';

export interface ProjectsPageProps {
  onOpenProject: (
    name: string
  ) => void | Promise<void>;
  theme: ThemeName;
  onChangeTheme: (
    theme: ThemeName
  ) => void;
}

interface NewProjectDraft {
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
function createNewProjectDraft(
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
function normalizeProjectData(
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
function hasWorldItems(
  data: ProjectData | null | undefined
): boolean {
  return (
    !!data &&
    !!data.world &&
    typeof data.world === 'object' &&
    Object.keys(data.world).length > 0
  );
}

type BackupFunction = (
  name: string,
  data: ProjectData
) => Promise<unknown>;

/**
 * Récupère window.api.createBackup s'il existe.
 */
function getBackupFunction(): BackupFunction | null {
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
async function backupOriginalProjects(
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
async function migrateStoredUiState(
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
async function deleteWritingStatsProject(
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

export function ProjectsPage({
  onOpenProject,
  theme,
  onChangeTheme
}: ProjectsPageProps): React.ReactElement {
  const {
    t,
    lang
  } = useI18n();

  const {
    showInfo,
    showConfirm
  } = useDialogs();

  const [
    projects,
    setProjects
  ] = useState<ProjectsMap>({});

  const [statsOpen, setStatsOpen] = useState(false);

  const [
    settingsOpen,
    setSettingsOpen
  ] = useState(false);

  const [
    newProjectDraft,
    setNewProjectDraft
  ] = useState<NewProjectDraft | null>(
    null
  );

  const [
    renaming,
    setRenaming
  ] = useState<{
    oldName: string;
    value: string;
  } | null>(null);

  const [
    importPreview,
    setImportPreview
  ] = useState<{
    filePath: string;
    imported: ImportedProject;
  } | null>(null);

  const [sortMode, setSortMode] = useState<ProjectSortMode>(() => readProjectSort());

  const newProjectInputRef =
    useRef<HTMLInputElement | null>(
      null
    );

  const renameInputRef =
    useRef<HTMLInputElement | null>(
      null
    );

  /**
   * Langue courante, lue par le chargement sans le relancer
   * à chaque changement de langue.
   */
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    void (async () => {
      try {
        const loadedProjects =
          (await window.api.getProjects()) ||
          {};

        const normalizedProjects: ProjectsMap =
          {};

        Object.entries(
          loadedProjects
        ).forEach(
          ([name, projectData]) => {
            normalizedProjects[name] =
              normalizeProjectData(
                projectData
              );
          }
        );

        // Conversion du World Building au format actuel.
        const prepared =
          prepareAllProjects(
            normalizedProjects,
            langRef.current
          );

        if (
          prepared.changedNames.length > 0
        ) {
          const backupsDone =
            await backupOriginalProjects(
              prepared.originals
            );

          if (backupsDone) {
            await window.api.saveProjects(
              prepared.projects
            );
          } else {
            console.warn(
              "World Building : conversion non enregistrée, car une sauvegarde a échoué. Elle sera retentée au prochain démarrage."
            );
          }
        }

        await migrateStoredUiState(
          prepared.projects
        );

        setProjects(
          prepared.projects
        );
      } catch (error) {
        const message =
          describeError(error);

        showInfo(
          t('menuInitErrorPrefix') +
            message +
            t('initErrorSuffix')
        );
      }
    })();
  }, [showInfo, t]);

  const persist = useCallback(
    async (
      next: ProjectsMap
    ): Promise<void> => {
      setProjects({ ...next });

      await window.api.saveProjects(
        next
      );
    },
    []
  );

  // -----------------------------------------------------------------------
  // CRÉATION
  // -----------------------------------------------------------------------

  const openNewProjectModal =
    (): void => {
      const projectNumber =
        Object.keys(projects).length + 1;

      setNewProjectDraft(
        createNewProjectDraft(
          `${t('defaultProjectName')} ${projectNumber}`
        )
      );
    };

  const chooseProjectType = (
    projectType: ProjectType
  ): void => {
    setNewProjectDraft(
      (previous) => {
        if (!previous) {
          return previous;
        }

        const projectNumber =
          Object.keys(projects).length +
          1;

        const defaultName =
          projectType === 'screenplay'
            ? lang === 'fr'
              ? `Scénario ${projectNumber}`
              : `Screenplay ${projectNumber}`
            : `${t(
                'defaultProjectName'
              )} ${projectNumber}`;

        return {
          ...previous,
          projectType,
          name: defaultName,
          conventionLanguage:
            lang === 'en'
              ? 'en'
              : 'fr'
        };
      }
    );

    window.setTimeout(() => {
      newProjectInputRef.current?.focus();
      newProjectInputRef.current?.select();
    }, 0);
  };

  const returnToProjectTypeChoice =
    (): void => {
      setNewProjectDraft(
        (previous) =>
          previous
            ? {
                ...previous,
                projectType: null
              }
            : previous
      );
    };

  const confirmNewProject =
    async (): Promise<void> => {
      if (
        !newProjectDraft ||
        !newProjectDraft.projectType
      ) {
        return;
      }

      const name =
        newProjectDraft.name.trim();

      if (!name) {
        showInfo(t('nameRequired'));
        return;
      }

      if (projects[name]) {
        showInfo(t('alreadyExists'));
        return;
      }

      let newProject: ProjectData;

      if (
        newProjectDraft.projectType ===
        'screenplay'
      ) {
        const interiorExterior =
          newProjectDraft.interiorExterior;

        const customInteriorExterior =
          interiorExterior === 'OTHER'
            ? newProjectDraft
                .customInteriorExterior
                .trim()
            : '';

        newProject =
          createScreenplayProject({
            title: name,
            author:
              newProjectDraft.author.trim(),
            conventionLanguage:
              newProjectDraft
                .conventionLanguage,
            pageFormat:
              newProjectDraft.pageFormat,
            firstScene: {
              workingTitle:
                newProjectDraft
                  .workingTitle
                  .trim(),
              interiorExterior,
              customInteriorExterior,
              location:
                newProjectDraft
                  .location
                  .trim(),
              time:
                newProjectDraft
                  .time
                  .trim()
            }
          });
      } else {
        newProject = {
          projectType: 'novel',
          chapters: {
            'Chapitre 1': ''
          },
          wbFormat: WB_FORMAT_VERSION,
          world: {},
          wbCategories:
            createDefaultCategories(),
          wbFolders: [],
          wbRelationTypes: [],
          wbRelations: [],
          wbTimeline: [],
          writingSessions: [],
          goals: []
        };
      }

      // Garantit le format actuel du World Building (utile pour le scénario).
      newProject = prepareWorldBuilding(
        newProject,
        lang
      ).data;

      const next: ProjectsMap = {
        ...projects,
        [name]: newProject
      };

      await persist(next);

      setNewProjectDraft(null);

      markProjectOpened(name);
      await onOpenProject(name);
    };

  // -----------------------------------------------------------------------
  // RENOMMAGE
  // -----------------------------------------------------------------------

  const openRenameModal = (
    name: string
  ): void => {
    setRenaming({
      oldName: name,
      value: name
    });

    window.setTimeout(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }, 0);
  };

  const confirmRename =
    async (): Promise<void> => {
      if (!renaming) {
        return;
      }

      const { oldName } = renaming;

      const newName =
        renaming.value.trim();

      if (
        !newName ||
        newName === oldName
      ) {
        setRenaming(null);
        return;
      }

      if (projects[newName]) {
        showInfo(t('alreadyExists'));
        return;
      }

      const next: ProjectsMap = {};

      Object.keys(projects).forEach(
        (key) => {
          if (key !== oldName) {
            next[key] =
              projects[key];

            return;
          }

          const oldProject =
            normalizeProjectData(
              projects[oldName]
            );

          const screenplay =
            oldProject.screenplay
              ? {
                  ...oldProject.screenplay,
                  titlePage: {
                    ...oldProject.screenplay
                      .titlePage,
                    title:
                      oldProject.screenplay
                        .titlePage.title ||
                      newName
                  }
                }
              : undefined;

          next[newName] = {
            ...oldProject,
            ...(screenplay
              ? { screenplay }
              : {}),
            writingSessions:
              oldProject.writingSessions?.map(
                (session) => ({
                  ...session,
                  projectName: newName
                })
              ) || []
          };
        }
      );

      await persist(next);

      const uiState =
        await window.api.getUiState();

      if (uiState[oldName]) {
        uiState[newName] =
          uiState[oldName];

        delete uiState[oldName];

        await window.api.saveUiState(
          uiState
        );
      }

      renameOpenedProject(oldName, newName);

      await renameWritingStatsProject(
        oldName,
        newName
      );

      // Sauvegardes horodatées : déplacées vers le nouveau nom (sans bloquer).
      try {
        await window.api.renameProjectBackups(
          oldName,
          newName
        );
      } catch (error) {
        console.error(
          'Échec du déplacement des sauvegardes du projet renommé :',
          error
        );
      }

      const currentProject =
        await window.api.getCurrentProject();

      if (
        currentProject === oldName
      ) {
        await window.api.setCurrentProject(
          newName
        );
      }

      setRenaming(null);
    };

  // -----------------------------------------------------------------------
  // SUPPRESSION
  // -----------------------------------------------------------------------

  const deleteProject = async (
    name: string
  ): Promise<void> => {
    const confirmed =
      await showConfirm(
        t('confirmDeleteProject', {
          name
        })
      );

    if (!confirmed) {
      return;
    }

    const next = {
      ...projects
    };

    delete next[name];

    await persist(next);

    const uiState =
      await window.api.getUiState();

    if (uiState[name]) {
      delete uiState[name];

      await window.api.saveUiState(
        uiState
      );
    }

    await deleteWritingStatsProject(
      name
    );

    const currentProject =
      await window.api.getCurrentProject();

    if (currentProject === name) {
      await window.api.clearCurrentProject();
    }
  };

  // -----------------------------------------------------------------------
  // EXPORT
  // -----------------------------------------------------------------------

  const exportProject = async (
    name: string
  ): Promise<void> => {
    const result =
      await window.api.showSaveDialog({
        title:
          lang === 'fr'
            ? 'Exporter le projet'
            : 'Export project',
        defaultPath: `${name}.scriptorium`,
        filters: [
          {
            name: 'Projet Scriptorium',
            extensions: [
              'scriptorium'
            ]
          }
        ]
      });

    if (
      result.canceled ||
      !result.filePath
    ) {
      return;
    }

    try {
      await window.api.exportProject(
        result.filePath,
        name,
        normalizeProjectData(
          projects[name]
        )
      );

      showInfo(
        t('exportSuccess')
      );
    } catch (error) {
      console.error(error);

      showInfo(
        t('exportError') +
          describeError(error)
      );
    }
  };

  // -----------------------------------------------------------------------
  // IMPORT
  // -----------------------------------------------------------------------

  const importProject =
    async (): Promise<void> => {
      const result =
        await window.api.showOpenDialog({
          title:
            lang === 'fr'
              ? 'Importer un projet ou un document (LibreOffice, Word, texte, Markdown, Fountain)'
              : 'Import a project or a document (LibreOffice, Word, text, Markdown, Fountain)',
          filters: [
            {
              name:
                lang === 'fr'
                  ? 'Formats pris en charge'
                  : 'Supported formats',
              extensions: [
                'scriptorium',
                'odt',
                'docx',
                'txt',
                'md',
                'markdown',
                'fountain',
                'json'
              ]
            },
            {
              name:
                lang === 'fr'
                  ? 'Document LibreOffice Writer'
                  : 'LibreOffice Writer document',
              extensions: ['odt']
            },
            {
              name:
                lang === 'fr'
                  ? 'Document Word'
                  : 'Word document',
              extensions: ['docx']
            },
            {
              name:
                lang === 'fr'
                  ? 'Texte brut'
                  : 'Plain text',
              extensions: ['txt']
            },
            {
              name: 'Markdown',
              extensions: ['md', 'markdown']
            },
            {
              name:
                lang === 'fr'
                  ? 'Scénario Fountain'
                  : 'Fountain screenplay',
              extensions: ['fountain']
            },
            {
              name:
                lang === 'fr'
                  ? 'Projet Scriptorium'
                  : 'Scriptorium project',
              extensions: [
                'scriptorium',
                'json'
              ]
            }
          ],
          properties: ['openFile']
        });

      if (
        result.canceled ||
        !result.filePaths ||
        result.filePaths.length === 0
      ) {
        return;
      }

      const selectedFile =
        result.filePaths[0];

      try {
        const imported =
          await window.api.importProject(
            selectedFile
          );

        // Document (LibreOffice, Word, texte, Markdown) : aperçu avant la
        // création du projet. Projet Scriptorium : import direct.
        if (
          imported.format &&
          imported.format !== 'scriptorium'
        ) {
          setImportPreview({
            filePath: selectedFile,
            imported
          });
          return;
        }

        await createImportedProject(
          imported.projectName,
          imported.projectData
        );
      } catch (error) {
        showImportError(error);
      }
    };

  // Crée le projet importé sous un nom libre (suffixe " (2)" si besoin).
  const createImportedProject =
    async (
      requestedName: string,
      projectData: ProjectData
    ): Promise<void> => {
      let name =
        requestedName.trim();

      if (!name) {
        name =
          t('defaultProjectName');
      }

      if (projects[name]) {
        const baseName = name;
        let index = 2;

        while (
          projects[
            `${baseName} (${index})`
          ]
        ) {
          index++;
        }

        name = `${baseName} (${index})`;
      }

      // Normalisation, puis conversion du World Building au format actuel.
      // Pas de sauvegarde ici : le fichier importé reste intact sur le disque.
      const importedProject =
        prepareWorldBuilding(
          normalizeProjectData(
            projectData
          ),
          lang
        ).data;

      const normalizedImportedProject: ProjectData =
        {
          ...importedProject,
          writingSessions:
            importedProject.writingSessions?.map(
              (session) => ({
                ...session,
                projectName: name
              })
            ) || []
        };

      await persist({
        ...projects,
        [name]:
          normalizedImportedProject
      });

      showInfo(
        t('importSuccess', {
          name
        })
      );
    };

  const showImportError =
    (error: unknown): void => {
      console.error(error);

      const errorPrefix =
        lang === 'fr'
          ? "Erreur lors de l'importation : le fichier sélectionné n'est peut-être pas un projet Scriptorium ou un document valide (LibreOffice, Word, texte, Markdown, Fountain).\n\n"
          : 'Import error: the selected file may not be a valid Scriptorium project or document (LibreOffice, Word, text, Markdown, Fountain).\n\n';

      showInfo(
        errorPrefix +
          describeError(error)
      );
    };

  // Validation de l'aperçu : création du projet avec les chapitres retenus.
  const confirmImportPreview =
    async (
      name: string,
      projectData: ProjectData
    ): Promise<void> => {
      setImportPreview(null);

      try {
        await createImportedProject(
          name,
          projectData
        );
      } catch (error) {
        showImportError(error);
      }
    };

  const projectNames =
    Object.keys(projects);

  const sortedNames = sortProjectNames(
    projectNames,
    sortMode,
    readOpenedProjects(),
    (name) => {
      const data = projects[name];
      return data.projectType === 'screenplay'
        ? countScreenplayProjectWords(data)
        : countNovelWords(data.chapters);
    }
  );

  const newProjectTitle =
    newProjectDraft?.projectType ===
    'screenplay'
      ? lang === 'fr'
        ? 'Nouveau scénario'
        : 'New screenplay'
      : newProjectDraft?.projectType ===
          'novel'
        ? lang === 'fr'
          ? 'Nouveau roman'
          : 'New novel'
        : lang === 'fr'
          ? 'Choisir le type de projet'
          : 'Choose the project type';

  return (
    <>
      <div className="menu-container">
        <header className="menu-header">
          <div className="menu-header-title">
            <h1>Scriptorium</h1>

            <span className="menu-header-subtitle">
              {projectNames.length ===
              0
                ? t('noProjects')
                : t(
                    'projectCountSubtitle',
                    {
                      count:
                        projectNames.length
                    }
                  )}
            </span>
          </div>

          <div className="menu-header-actions">
            {projectNames.length > 1 && (
              <Select
                id="projectSort"
                ariaLabel={lang === 'fr' ? 'Trier les projets' : 'Sort projects'}
                value={sortMode}
                options={[
                  { value: 'default', label: lang === 'fr' ? 'Ordre habituel' : 'Usual order' },
                  { value: 'opened', label: lang === 'fr' ? 'Derni\u00e8re ouverture' : 'Last opened' },
                  { value: 'name', label: lang === 'fr' ? 'Nom (A \u00e0 Z)' : 'Name (A to Z)' },
                  { value: 'words', label: lang === 'fr' ? 'Nombre de mots' : 'Word count' }
                ]}
                onChange={(value) => {
                  const mode = value as ProjectSortMode;
                  saveProjectSort(mode);
                  setSortMode(mode);
                }}
              />
            )}
     {projectNames.length > 0 && (
<button
         id="btnHomeStats"
  type="button"
         title={lang === 'fr' ? 'Statistiques et objectifs de tous les projets' : 'Statistics and goals of all projects'}
  onClick={() => { setStatsOpen(true); }}
>
         <Icon name="stats" size={15} /> {lang === 'fr' ? 'Statistiques' : 'Statistics'}
       </button>
            )}
     <button
       id="btnHomeSettings"
              type="button"
              title={
                lang === 'fr'
                  ? 'Thème, langue, police, correcteur et mises à jour'
                  : 'Theme, language, font, proofreading and updates'
              }
              onClick={() => {
                setSettingsOpen(true);
              }}
            >
              <Icon name="settings" size={15} />{' '}
              {lang === 'fr'
                ? 'Paramètres'
                : 'Settings'}
            </button>

            <button
              id="btnImportProject"
              type="button"
              title={
                lang === 'fr'
                  ? 'Importer un projet Scriptorium ou un document (LibreOffice, Word, texte, Markdown)'
                  : 'Import a Scriptorium project or a document (LibreOffice, Word, text, Markdown)'
              }
              onClick={() => {
                void importProject();
              }}
            >
              <Icon name="importFile" size={15} />{' '}
              {t('importProject')}
            </button>

            <button
              id="btnNewProject"
              type="button"
              className="btn-primary"
              onClick={
                openNewProjectModal
              }
            >
              <span><Icon name="plus" size={14} /> {t('newProject')}</span>
            </button>
          </div>
        </header>

        <div
          id="projectsList"
          className="projects-list"
        >
          {projectNames.length ===
          0 ? (
            <div className="projects-empty-state">
              <h3>
                {t('noProjects')}
              </h3>

              <p>
                {t('noProjectsHint')}
              </p>

              <button
                type="button"
                className="btn-primary"
                onClick={
                  openNewProjectModal
                }
              >
                <span><Icon name="plus" size={14} /> {t('newProject')}</span>
              </button>
            </div>
          ) : (
            sortedNames.map(
              (name) => (
                <ProjectCard
                  key={name}
                  name={name}
                  data={
                    projects[name]
                  }
                  onOpen={() => {
                    markProjectOpened(name);
                    void onOpenProject(
                      name
                    );
                  }}
                  onRename={() => {
                    openRenameModal(
                      name
                    );
                  }}
                  onExport={() => {
                    void exportProject(
                      name
                    );
                  }}
                  onDelete={() => {
                    void deleteProject(
                      name
                    );
                  }}
                />
              )
            )
          )}
        </div>
      </div>

      <StatsModal open={statsOpen} onClose={() => { setStatsOpen(false); }} />

      <HomeSettingsModal
        open={settingsOpen}
        theme={theme}
        onChangeTheme={onChangeTheme}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />

      {importPreview && importPreview.imported.format === 'fountain' && (
        <ScreenplayImportPreviewModal
          filePath={importPreview.filePath}
          imported={importPreview.imported}
          existingNames={Object.keys(projects)}
          onCancel={() => {
            setImportPreview(null);
          }}
          onConfirm={(name, projectData) => {
            void confirmImportPreview(
              name,
              projectData
            );
          }}
        />
      )}

      {importPreview && importPreview.imported.format !== 'fountain' && (
        <ImportPreviewModal
          filePath={importPreview.filePath}
          imported={importPreview.imported}
          existingNames={Object.keys(projects)}
          onCancel={() => {
            setImportPreview(null);
          }}
          onConfirm={(name, projectData) => {
            void confirmImportPreview(
              name,
              projectData
            );
          }}
        />
      )}

      <Modal
        open={
          newProjectDraft !== null
        }
        title={newProjectTitle}
        width={
          newProjectDraft?.projectType ===
          'novel'
            ? 500
            : 680
        }
        onCancel={() => {
          setNewProjectDraft(null);
        }}
        onPrimary={() => {
          if (
            newProjectDraft?.projectType
          ) {
            void confirmNewProject();
          }
        }}
        footer={
          newProjectDraft?.projectType ? (
            <>
              <button
                type="button"
                onClick={
                  returnToProjectTypeChoice
                }
              >
                {lang === 'fr'
                  ? 'Retour'
                  : 'Back'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNewProjectDraft(
                    null
                  );
                }}
              >
                {t('cancel')}
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void confirmNewProject();
                }}
              >
                {t('create')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNewProjectDraft(null);
              }}
            >
              {t('cancel')}
            </button>
          )
        }
      >
        {newProjectDraft &&
        !newProjectDraft.projectType ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(2, minmax(0, 1fr))',
              gap: 16
            }}
          >
            <button
              type="button"
              onClick={() => {
                chooseProjectType(
                  'novel'
                );
              }}
              style={{
                display: 'flex',
                minHeight: 190,
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: 24,
                border:
                  '1px solid var(--border)',
                borderRadius: 12,
                background:
                  'var(--bg-panel)',
                color: 'var(--text)',
                cursor: 'pointer'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  fontSize: 44
                }}
              >
                <Icon name="book" size={44} />
              </span>

              <strong
                style={{
                  fontSize: 18
                }}
              >
                {lang === 'fr'
                  ? 'Roman'
                  : 'Novel'}
              </strong>

              <span
                style={{
                  color:
                    'var(--text-muted)',
                  textAlign: 'center',
                  lineHeight: 1.5
                }}
              >
                {lang === 'fr'
                  ? 'Écriture organisée en chapitres avec mise en page libre.'
                  : 'Writing organized into chapters with free formatting.'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                chooseProjectType(
                  'screenplay'
                );
              }}
              style={{
                display: 'flex',
                minHeight: 190,
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: 24,
                border:
                  '1px solid var(--border)',
                borderRadius: 12,
                background:
                  'var(--bg-panel)',
                color: 'var(--text)',
                cursor: 'pointer'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  fontSize: 44
                }}
              >
                <Icon name="clapperboard" size={44} />
              </span>

              <strong
                style={{
                  fontSize: 18
                }}
              >
                {lang === 'fr'
                  ? 'Scénario'
                  : 'Screenplay'}
              </strong>

              <span
                style={{
                  color:
                    'var(--text-muted)',
                  textAlign: 'center',
                  lineHeight: 1.5
                }}
              >
                {lang === 'fr'
                  ? 'Écriture structurée en scènes avec les conventions du scénario.'
                  : 'Scene-based writing using screenplay conventions.'}
              </span>
            </button>
          </div>
        ) : null}

        {newProjectDraft?.projectType ===
        'novel' ? (
          <label
            style={{
              display: 'grid',
              gap: 8
            }}
          >
            <span>
              {lang === 'fr'
                ? 'Nom du roman'
                : 'Novel name'}
            </span>

            <input
              ref={
                newProjectInputRef
              }
              type="text"
              placeholder={t(
                'projectNamePlaceholder'
              )}
              value={
                newProjectDraft.name
              }
              onChange={(event) => {
                const value =
                  event.target.value;

                setNewProjectDraft(
                  (previous) =>
                    previous
                      ? {
                          ...previous,
                          name: value
                        }
                      : previous
                );
              }}
            />
          </label>
        ) : null}

        {newProjectDraft?.projectType ===
        'screenplay' ? (
          <div
            style={{
              display: 'grid',
              gap: 18
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(2, minmax(0, 1fr))',
                gap: 14
              }}
            >
              <label
                style={{
                  display: 'grid',
                  gap: 6
                }}
              >
                <span>
                  {lang === 'fr'
                    ? 'Nom du projet'
                    : 'Project name'}
                </span>

                <input
                  ref={
                    newProjectInputRef
                  }
                  type="text"
                  value={
                    newProjectDraft.name
                  }
                  onChange={(event) => {
                    const value =
                      event.target.value;

                    setNewProjectDraft(
                      (previous) =>
                        previous
                          ? {
                              ...previous,
                              name: value
                            }
                          : previous
                    );
                  }}
                />
              </label>

              <label
                style={{
                  display: 'grid',
                  gap: 6
                }}
              >
                <span>
                  {lang === 'fr'
                    ? 'Auteur ou auteurs'
                    : 'Author or authors'}
                </span>

                <input
                  type="text"
                  value={
                    newProjectDraft.author
                  }
                  onChange={(event) => {
                    const value =
                      event.target.value;

                    setNewProjectDraft(
                      (previous) =>
                        previous
                          ? {
                              ...previous,
                              author: value
                            }
                          : previous
                    );
                  }}
                />
              </label>

              <label
                style={{
                  display: 'grid',
                  gap: 6
                }}
              >
                <span>
                  {lang === 'fr'
                    ? 'Convention'
                    : 'Convention'}
                </span>

                <select
                  value={
                    newProjectDraft
                      .conventionLanguage
                  }
                  onChange={(event) => {
                    const value =
                      event.target
                        .value as ScreenplayConventionLanguage;

                    setNewProjectDraft(
                      (previous) =>
                        previous
                          ? {
                              ...previous,
                              conventionLanguage:
                                value
                            }
                          : previous
                    );
                  }}
                >
                  <option value="fr">
                    Française
                  </option>

                  <option value="en">
                    English
                  </option>
                </select>
              </label>

              <label
                style={{
                  display: 'grid',
                  gap: 6
                }}
              >
                <span>
                  {lang === 'fr'
                    ? 'Format de page'
                    : 'Page format'}
                </span>

                <select
                  value={
                    newProjectDraft
                      .pageFormat
                  }
                  onChange={(event) => {
                    const value =
                      event.target
                        .value as ScreenplayPageFormat;

                    setNewProjectDraft(
                      (previous) =>
                        previous
                          ? {
                              ...previous,
                              pageFormat:
                                value
                            }
                          : previous
                    );
                  }}
                >
                  <option value="a4">
                    A4
                  </option>

                  <option value="letter">
                    US Letter
                  </option>
                </select>
              </label>
            </div>

            <div
              style={{
                paddingTop: 14,
                borderTop:
                  '1px solid var(--border)'
              }}
            >
              <strong>
                {lang === 'fr'
                  ? 'Première scène'
                  : 'First scene'}
              </strong>

              <p
                style={{
                  margin:
                    '6px 0 14px',
                  color:
                    'var(--text-muted)',
                  fontSize: 13
                }}
              >
                {lang === 'fr'
                  ? 'Ces informations pourront être modifiées ultérieurement.'
                  : 'This information can be changed later.'}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(2, minmax(0, 1fr))',
                  gap: 14
                }}
              >
                <label
                  style={{
                    display: 'grid',
                    gap: 6,
                    gridColumn:
                      '1 / -1'
                  }}
                >
                  <span>
                    {lang === 'fr'
                      ? 'Titre de travail facultatif'
                      : 'Optional working title'}
                  </span>

                  <input
                    type="text"
                    placeholder={
                      lang === 'fr'
                        ? 'Ex. La rencontre'
                        : 'E.g. The meeting'
                    }
                    value={
                      newProjectDraft
                        .workingTitle
                    }
                    onChange={(
                      event
                    ) => {
                      const value =
                        event.target
                          .value;

                      setNewProjectDraft(
                        (previous) =>
                          previous
                            ? {
                                ...previous,
                                workingTitle:
                                  value
                              }
                            : previous
                      );
                    }}
                  />
                </label>

                <label
                  style={{
                    display: 'grid',
                    gap: 6
                  }}
                >
                  <span>
                    {lang === 'fr'
                      ? 'Intérieur / extérieur'
                      : 'Interior / exterior'}
                  </span>

                  <select
                    value={
                      newProjectDraft
                        .interiorExterior
                    }
                    onChange={(
                      event
                    ) => {
                      const value =
                        event.target
                          .value as ScreenplayInteriorExterior;

                      setNewProjectDraft(
                        (previous) =>
                          previous
                            ? {
                                ...previous,
                                interiorExterior:
                                  value
                              }
                            : previous
                      );
                    }}
                  >
                    <option value="INT.">
                      INT.
                    </option>

                    <option value="EXT.">
                      EXT.
                    </option>

                    <option value="INT./EXT.">
                      INT./EXT.
                    </option>

                    <option value="EXT./INT.">
                      EXT./INT.
                    </option>

                    <option value="OTHER">
                      {lang === 'fr'
                        ? 'Autre…'
                        : 'Other…'}
                    </option>
                  </select>
                </label>

                {newProjectDraft
                  .interiorExterior ===
                'OTHER' ? (
                  <label
                    style={{
                      display: 'grid',
                      gap: 6
                    }}
                  >
                    <span>
                      {lang === 'fr'
                        ? 'Mention personnalisée'
                        : 'Custom prefix'}
                    </span>

                    <input
                      type="text"
                      placeholder="I/E."
                      value={
                        newProjectDraft
                          .customInteriorExterior
                      }
                      onChange={(
                        event
                      ) => {
                        const value =
                          event.target
                            .value;

                        setNewProjectDraft(
                          (previous) =>
                            previous
                              ? {
                                  ...previous,
                                  customInteriorExterior:
                                    value
                                }
                              : previous
                        );
                      }}
                    />
                  </label>
                ) : (
                  <label
                    style={{
                      display: 'grid',
                      gap: 6
                    }}
                  >
                    <span>
                      {lang === 'fr'
                        ? 'Lieu'
                        : 'Location'}
                    </span>

                    <input
                      type="text"
                      placeholder={
                        lang === 'fr'
                          ? 'APPARTEMENT'
                          : 'APARTMENT'
                      }
                      value={
                        newProjectDraft
                          .location
                      }
                      onChange={(
                        event
                      ) => {
                        const value =
                          event.target
                            .value;

                        setNewProjectDraft(
                          (previous) =>
                            previous
                              ? {
                                  ...previous,
                                  location:
                                    value
                                }
                              : previous
                        );
                      }}
                    />
                  </label>
                )}

                {newProjectDraft
                  .interiorExterior ===
                'OTHER' ? (
                  <label
                    style={{
                      display: 'grid',
                      gap: 6
                    }}
                  >
                    <span>
                      {lang === 'fr'
                        ? 'Lieu'
                        : 'Location'}
                    </span>

                    <input
                      type="text"
                      placeholder={
                        lang === 'fr'
                          ? 'APPARTEMENT'
                          : 'APARTMENT'
                      }
                      value={
                        newProjectDraft
                          .location
                      }
                      onChange={(
                        event
                      ) => {
                        const value =
                          event.target
                            .value;

                        setNewProjectDraft(
                          (previous) =>
                            previous
                              ? {
                                  ...previous,
                                  location:
                                    value
                                }
                              : previous
                        );
                      }}
                    />
                  </label>
                ) : null}

                <label
                  style={{
                    display: 'grid',
                    gap: 6,
                    gridColumn:
                      newProjectDraft
                        .interiorExterior ===
                      'OTHER'
                        ? undefined
                        : '1 / -1'
                  }}
                >
                  <span>
                    {lang === 'fr'
                      ? 'Moment'
                      : 'Time'}
                  </span>

                  <input
                    type="text"
                    placeholder={
                      newProjectDraft
                        .conventionLanguage ===
                      'fr'
                        ? 'JOUR'
                        : 'DAY'
                    }
                    value={
                      newProjectDraft.time
                    }
                    onChange={(event) => {
                      const value =
                        event.target.value;

                      setNewProjectDraft(
                        (previous) =>
                          previous
                            ? {
                                ...previous,
                                time: value
                              }
                            : previous
                      );
                    }}
                  />
                </label>
              </div>

              <div
                style={{
                  marginTop: 16,
                  padding: 12,
                  border:
                    '1px solid var(--border)',
                  borderRadius: 8,
                  background:
                    'var(--bg-input)'
                }}
              >
                <span
                  style={{
                    display: 'block',
                    marginBottom: 6,
                    color:
                      'var(--text-muted)',
                    fontSize: 12
                  }}
                >
                  {lang === 'fr'
                    ? "Aperçu de l'en-tête"
                    : 'Scene heading preview'}
                </span>

                <strong
                  style={{
                    fontFamily:
                      "'Courier Prime', 'Courier New', monospace",
                    fontSize: 14
                  }}
                >
                  {getDefaultSceneHeading(
                    {
                      interiorExterior:
                        newProjectDraft
                          .interiorExterior,
                      customInteriorExterior:
                        newProjectDraft
                          .interiorExterior ===
                        'OTHER'
                          ? newProjectDraft
                              .customInteriorExterior
                          : '',
                      location:
                        newProjectDraft.location,
                      time:
                        newProjectDraft.time
                    },
                    newProjectDraft
                      .conventionLanguage
                  )}
                </strong>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={renaming !== null}
        title={t(
          'renameProjectModalTitle'
        )}
        onCancel={() => {
          setRenaming(null);
        }}
        onPrimary={() => {
          void confirmRename();
        }}
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setRenaming(null);
              }}
            >
              {t('cancel')}
            </button>

            <button
              type="button"
              onClick={() => {
                void confirmRename();
              }}
            >
              {t('rename')}
            </button>
          </>
        }
      >
        <input
          ref={renameInputRef}
          type="text"
          placeholder={t(
            'newNamePlaceholder'
          )}
          value={
            renaming?.value ?? ''
          }
          onChange={(event) => {
            setRenaming(
              (previous) =>
                previous
                  ? {
                      ...previous,
                      value:
                        event.target
                          .value
                    }
                  : previous
            );
          }}
        />
      </Modal>
    </>
  );
}
