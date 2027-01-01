// src/renderer/components/editor/modals/StatsModal.tsx
//
// Tableau de bord des statistiques d’écriture.
//
// Fonctionnalités :
// - résumé des sessions ;
// - séries de jours consécutifs ;
// - calendrier d’écriture par mots ou durée ;
// - graphiques d’activité ;
// - historique détaillé des sessions ;
// - mots écrits par chapitre lorsque ces données sont disponibles ;
// - gestion des objectifs du projet.

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import { useI18n } from '../../../i18n';
import { Modal } from '../../common/Modal';
import { Icon } from '../../common/Icon';
import { calculateWritingStreak, filterSessionsByRange, formatDuration, formatSessionDateTime, formatSessionTime, getAllProjectGoalProgress, getDateKey, getMoodEmoji, getProjectSessions, getSessionDateRange, getWritingCalendarDays, getWritingCalendarMonthSummary, groupSessionsByDay, groupSessionsByHour, groupSessionsByMood, groupSessionsByProject, groupSessionsByWeekday, parseDateKey, summarizeSessions, type SessionStatsPeriod, type WritingCalendarMetric } from '../../../lib/stats';
import type { ProjectGoal, ProjectGoalProgressMode, WritingSession } from '../../../../shared/types';
import type { EditorController } from '../useEditorController';
import { sceneWords } from '../../../lib/scene-comments';
import { loadAllProjects, type AllProjectsSource, type StatsSource } from '../../../lib/all-projects-stats';
import { dailyWords, wordsOutsideSessions, type DailyWords } from '../../../lib/outside-words';
import './stats.css';
import {
  clamp,
  inputDateValue,
  createGoalId,
  getSessionDocumentNames,
  moodTranslationKey,
  MetricCard,
  EmptyPanel,
  ActivityChart,
  DocumentsList,
  DocumentStatsList,
  CalendarCell
} from './StatsParts';

export interface StatsModalProps {
  open: boolean;
  /** Projet ouvert. Absent sur l'accueil : tous les projets seulement. */
  controller?: EditorController;
  onClose: () => void;
}

interface StatsViewProps {
  open: boolean;
  controller: StatsSource;
  onClose: () => void;
  /** Vue de tous les projets. */
  everything: boolean;
  /** Total des mots de tous les projets (vue commune). */
  words?: number;
  /** Mots de chaque jour, par projet, sessions comprises. */
  daily: DailyWords;
  /** Projet affiché (vue d'un seul projet). */
  projectName?: string;
  /** Choix de la vue, affiché en haut. */
  head?: React.ReactNode;
  /** Message affiché à la place du contenu (lecture en cours, échec). */
  waiting?: string;
}

type StatsTab =
  | 'overview'
  | 'calendar'
  | 'sessions'
  | 'goals';

interface GoalDraft {
  id: string | null;
  title: string;
  deadline: string;
  progressMode: ProjectGoalProgressMode;
  targetWords: string;
  targetHours: string;
  timePeriod: string;
  targetMinutes: string;
  manualProgress: string;
}

const EMPTY_GOAL_DRAFT: GoalDraft = {
  id: null,
  title: '',
  deadline: '',
  progressMode: 'words',
  targetWords: "",
  targetHours: "",
  timePeriod: "total",
  targetMinutes: "",
  manualProgress: "0"
};

const PERIODS: {
  value: SessionStatsPeriod;
  labelKey:
    | 'statsRangeToday'
    | 'statsRangeWeek'
    | 'statsRangeMonth'
    | 'statsRangeYear'
    | 'statsRangeCustom';
}[] = [
  {
    value: 'today',
    labelKey: 'statsRangeToday'
  },
  {
    value: 'week',
    labelKey: 'statsRangeWeek'
  },
  {
    value: 'month',
    labelKey: 'statsRangeMonth'
  },
  {
    value: 'year',
    labelKey: 'statsRangeYear'
  },
  {
    value: 'custom',
    labelKey: 'statsRangeCustom'
  }
];

const STATS_TABS: {
  value: StatsTab;
  labelKey:
    | 'statsTabOverview'
    | 'statsWritingCalendar'
    | 'statsTabSessions'
    | 'statsTabGoals';
}[] = [
  { value: 'overview', labelKey: 'statsTabOverview' },
  { value: 'calendar', labelKey: 'statsWritingCalendar' },
  { value: 'sessions', labelKey: 'statsTabSessions' },
  { value: 'goals', labelKey: 'statsTabGoals' }
];

/** Statistiques du projet ouvert, ou de tous les projets. */
export function StatsModal({ open, controller, onClose }: StatsModalProps): React.ReactElement {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [chosen, setChosen] = useState(false);
  const [all, setAll] = useState<AllProjectsSource | null>(null);
  const [failed, setFailed] = useState(false);
  const [daily, setDaily] = useState<DailyWords>({});
  const everything = chosen || !controller;

  // Mots de chaque jour : le texte en cours est d'abord enregistre.
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    const read = async (): Promise<void> => {
      if (controller) {
 await controller.save();
 await controller.recordWritingStats();
      }
      const stats = await window.api.getWritingStats();
      if (live) setDaily(dailyWords(stats));
    };
    read().catch((error: unknown) => { console.error('Mots de chaque jour :', error); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setAll(null);
    setFailed(false);
    if (!open || !everything) return undefined;
    let live = true;
    loadAllProjects(controller)
      .then((source) => { if (live) setAll(source); })
      .catch((error: unknown) => {
        console.error('Statistiques communes :', error);
 if (live) setFailed(true);
      });
    return () => { live = false; };
    // Relu à chaque ouverture ou changement de vue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, everything]);

  const head = controller && (
    <div className="stats-row-8 stats-scope" role="group" aria-label={en ? 'Projects shown' : 'Projets affichés'}>
      {[false, true].map((value) => (
        <button key={String(value)} type="button" aria-pressed={chosen === value}
   className={chosen === value ? 'settings-choice-btn active' : 'settings-choice-btn'}
   onClick={() => { setChosen(value); }}>
   {value ? (en ? 'All projects' : 'Tous les projets') : (en ? 'This project' : 'Ce projet')}
        </button>
      ))}
    </div>
  );
  const waiting = !everything || all
    ? undefined
    : failed
      ? (en ? 'The projects could not be read.' : 'Lecture des projets impossible.')
      : (en ? 'Reading the projects…' : 'Lecture des projets…');

  return (
    <StatsView open={open} onClose={onClose} everything={everything} head={head} waiting={waiting}
      daily={daily} projectName={controller?.projectName}
      controller={everything ? all ?? NOTHING : controller} words={everything ? all?.words ?? 0 : undefined} />
  );
}

const NO_DATA = { projectType: 'novel', chapters: {}, world: {}, writingSessions: [], goals: [] } as unknown as ReturnType<StatsSource['data']>;
const NOTHING: StatsSource = { data: () => NO_DATA, save: () => Promise.resolve(), saveWholeProject: () => Promise.resolve() };

function StatsView({
  open,
  controller,
  onClose,
  everything,
  words,
  daily,
  projectName,
  head,
  waiting
}: StatsViewProps): React.ReactElement {
  const { t, lang } = useI18n();

  const [tab, setTab] =
    useState<StatsTab>('overview');

  const [period, setPeriod] =
    useState<SessionStatsPeriod>(
      'week'
    );

  const [customStart, setCustomStart] =
    useState('');

  const [customEnd, setCustomEnd] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  const [
    selectedSessionId,
    setSelectedSessionId
  ] = useState<string | null>(null);

  const [
    sessionToDelete,
    setSessionToDelete
  ] =
    useState<WritingSession | null>(
      null
    );

  const [goalDraft, setGoalDraft] =
    useState<GoalDraft | null>(null);

  const [
    goalToDelete,
    setGoalToDelete
  ] = useState<ProjectGoal | null>(
    null
  );

  const [saving, setSaving] =
    useState(false);

  const [
    calendarMonth,
    setCalendarMonth
  ] = useState(
    () =>
      new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      )
  );

  const [
    calendarMetric,
    setCalendarMetric
  ] =
    useState<WritingCalendarMetric>(
      'words'
    );

  useEffect(() => {
    if (!open) return;

    const now = new Date();
    const thirtyDaysAgo =
      new Date(now);

    thirtyDaysAgo.setDate(
      thirtyDaysAgo.getDate() - 29
    );

    setCustomStart(
      inputDateValue(thirtyDaysAgo)
    );

    setCustomEnd(
      inputDateValue(now)
    );

    setCalendarMonth(
      new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      )
    );

    setSelectedSessionId(null);
    setSessionToDelete(null);
    setGoalDraft(null);
    setGoalToDelete(null);

    setRevision(
      (value) => value + 1
    );
  }, [open]);

  const projectData =
    controller.data();

  const allSessions = useMemo(
    () =>
      getProjectSessions(
        projectData
      ),
    // Le contrôleur conserve la référence du projet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [projectData, revision, open]
  );

  /** Mots écrits hors session, jour par jour. */
  const outside = useMemo(
    () => everything
      ? Object.entries(daily).flatMap(([name, history]) =>
   wordsOutsideSessions(name, history, allSessions.filter((session) => session.projectName === name)))
      : projectName
        ? wordsOutsideSessions(projectName, daily[projectName], allSessions)
        : [],
    [everything, daily, allSessions, projectName]
  );

  const dateRange = useMemo(() => {
    const start =
      period === 'custom' &&
      customStart
        ? parseDateKey(customStart)
        : null;

    const end =
      period === 'custom' &&
      customEnd
        ? parseDateKey(customEnd)
        : null;

    return getSessionDateRange(
      period,
      new Date(),
      start,
      end
    );
  }, [
    period,
    customStart,
    customEnd
  ]);

  const filteredSessions = useMemo(
    () =>
      filterSessionsByRange(
        allSessions,
        dateRange
      ),
    [allSessions, dateRange]
  );

  const filteredOutside = useMemo(
    () => filterSessionsByRange(outside, dateRange),
    [outside, dateRange]
  );

  /** Sessions et mots hors session : pour tout ce qui compte des mots. */
  const filteredWriting = useMemo(
    () => [...filteredSessions, ...filteredOutside],
    [filteredSessions, filteredOutside]
  );

  const outsideWords = filteredOutside.reduce((total, entry) => total + entry.wordsWritten, 0);

  const sortedSessions = useMemo(
    () =>
      [...filteredSessions].sort(
        (left, right) =>
          new Date(
            right.startedAt
          ).getTime() -
          new Date(
            left.startedAt
          ).getTime()
      ),
    [filteredSessions]
  );

  const summary = useMemo(
    () =>
      summarizeSessions(
        filteredSessions
      ),
    [filteredSessions]
  );

  const streakStats = useMemo(
    () => calculateWritingStreak([...allSessions, ...outside]),
    [allSessions, outside]
  );

  const goalProgress = useMemo(
    () =>
      getAllProjectGoalProgress(
        projectData,
 new Date(),
 words
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [projectData, revision, open, words]
  );

  const calendarDays = useMemo(
    () =>
      getWritingCalendarDays(
        allSessions,
        calendarMonth,
        calendarMetric,
 outside
      ),
    [
      allSessions,
      outside,
      calendarMonth,
      calendarMetric
    ]
  );

  const calendarSummary = useMemo(
    () =>
      getWritingCalendarMonthSummary(
        calendarDays
      ),
    [calendarDays]
  );

  const dayBuckets = useMemo(() => {
    const rangeDurationDays =
      Math.ceil(
        (dateRange.end.getTime() -
          dateRange.start.getTime()) /
          86_400_000
      );

    return groupSessionsByDay(
      filteredWriting,
      rangeDurationDays <= 40
        ? dateRange
        : undefined
    );
  }, [
    filteredWriting,
    dateRange
  ]);

  const projectRows = useMemo(
    () => everything
      ? groupSessionsByProject(filteredWriting).map((bucket) => ({ key: bucket.key, label: bucket.key, bucket }))
      : [],
    [everything, filteredWriting]
  );

  const hourBuckets = useMemo(
    () =>
      groupSessionsByHour(
        filteredSessions
      ),
    [filteredSessions]
  );

  const weekdayBuckets = useMemo(
    () =>
      groupSessionsByWeekday(
        filteredWriting
      ),
    [filteredWriting]
  );

  const moodBuckets = useMemo(
    () =>
      groupSessionsByMood(
        filteredSessions
      ),
    [filteredSessions]
  );

  const locale =
    lang === 'en'
      ? 'en-US'
      : 'fr-FR';

  const weekdayLabels =
    lang === 'en'
      ? [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday'
        ]
      : [
          'Lundi',
          'Mardi',
          'Mercredi',
          'Jeudi',
          'Vendredi',
          'Samedi',
          'Dimanche'
        ];

  const calendarWeekdayLabels =
    lang === 'en'
      ? [
          'Mon',
          'Tue',
          'Wed',
          'Thu',
          'Fri',
          'Sat',
          'Sun'
        ]
      : [
          'Lun',
          'Mar',
          'Mer',
          'Jeu',
          'Ven',
          'Sam',
          'Dim'
        ];

  const dayRows = dayBuckets.map(
    (bucket) => {
      const date = parseDateKey(
        bucket.key
      );

      return {
        key: bucket.key,
        label: date
          ? date.toLocaleDateString(
              locale,
              {
                weekday: 'short',
                day: '2-digit',
                month: '2-digit'
              }
            )
          : bucket.key,
        bucket
      };
    }
  );

  const hourRows = hourBuckets
    .filter(
      (bucket) =>
        bucket.sessionCount > 0 ||
        bucket.durationSeconds > 0 ||
        bucket.wordsWritten !== 0
    )
    .map((bucket) => ({
      key: bucket.key,
      label: bucket.key,
      bucket
    }));

  const weekdayRows =
    weekdayBuckets.map(
      (bucket) => ({
        key: bucket.key,
        label:
          weekdayLabels[
            parseInt(
              bucket.key,
              10
            )
          ] ?? bucket.key,
        bucket
      })
    );

  const concentrationHourRows =
    hourBuckets
      .filter(
        (bucket) =>
          bucket.averageConcentration10 !==
          null
      )
      .map((bucket) => ({
        key: bucket.key,
        label: bucket.key,
        bucket
      }));

  const periodLabel =
    PERIODS.find(
      (item) =>
        item.value === period
    )?.labelKey ??
    'statsRangeWeek';

  const todayKey =
    getDateKey(new Date());

  const calendarMonthTitle =
    calendarMonth.toLocaleDateString(
      locale,
      {
        month: 'long',
        year: 'numeric'
      }
    );

  const persistProjectMetadata =
    useCallback(
      async (): Promise<void> => {
        setSaving(true);

        try {
          // Enregistre le document ouvert, puis tout le projet (sessions,
          // objectifs) par la file d'enregistrement commune.
          await controller.save();
          await controller.saveWholeProject();
        } finally {
          setSaving(false);
        }
      },
      [controller]
    );

  const deleteSession =
    useCallback(
      async (): Promise<void> => {
        if (!sessionToDelete) return;

        const data =
          controller.data();

        const sessions =
          getProjectSessions(data);

        data.writingSessions =
          sessions.filter(
            (session) =>
              session.id !==
              sessionToDelete.id
          );

        if (
          selectedSessionId ===
          sessionToDelete.id
        ) {
          setSelectedSessionId(
            null
          );
        }

        setSessionToDelete(null);

        setRevision(
          (value) => value + 1
        );

        try {
          await persistProjectMetadata();
        } catch (error) {
          console.error(
            "Impossible de supprimer la session d’écriture :",
            error
          );
        }
      },
      [
        controller,
        persistProjectMetadata,
        selectedSessionId,
        sessionToDelete
      ]
    );

  const openNewGoal = (): void => {
    setGoalDraft({
      ...EMPTY_GOAL_DRAFT
    });
  };

  const openGoalEdition = (
    goal: ProjectGoal
  ): void => {
    setGoalDraft({
      id: goal.id,
      title: goal.title,
      deadline:
        goal.deadline ?? '',
      progressMode:
        goal.progressMode,
      targetHours: goal.targetHours ? String(goal.targetHours) : "",
      timePeriod: goal.timePeriod ?? "total",
      targetMinutes: goal.targetMinutes ? String(goal.targetMinutes) : "",
      targetWords:
        goal.targetWords !==
          undefined &&
        goal.targetWords !== null
          ? String(
              goal.targetWords
            )
          : '',
      manualProgress:
        goal.manualProgress !==
        undefined
          ? String(
              goal.manualProgress
            )
          : '0'
    });
  };

  const saveGoal =
    useCallback(
      async (): Promise<void> => {
        if (!goalDraft) return;

        const title =
          goalDraft.title.trim();

        if (!title) return;

        const now =
          new Date().toISOString();

        const parsedTargetWords =
          parseInt(
            goalDraft.targetWords,
            10
          );

        const parsedManualProgress =
          parseFloat(
            goalDraft.manualProgress.replace(
              ',',
              '.'
            )
          );

        const existingGoals =
          controller.data().goals ??
          [];

        const existingGoal =
          goalDraft.id
            ? existingGoals.find(
                (goal) =>
                  goal.id ===
                  goalDraft.id
              )
            : undefined;

        const goal: ProjectGoal = {
          id:
            goalDraft.id ??
            createGoalId(),
          title,
          deadline:
            goalDraft.deadline ||
            null,
          progressMode:
            goalDraft.progressMode,
          targetWords:
            goalDraft.progressMode ===
              'words' &&
            Number.isFinite(
              parsedTargetWords
            ) &&
            parsedTargetWords > 0
              ? parsedTargetWords
              : null,
          timePeriod:
            goalDraft.progressMode === "time" && goalDraft.timePeriod !== "total"
              ? (goalDraft.timePeriod as "day" | "week" | "month")
              : null,
          targetMinutes:
            goalDraft.progressMode === "time" && Number.parseInt(goalDraft.targetMinutes, 10) > 0
              ? Number.parseInt(goalDraft.targetMinutes, 10)
              : null,
          targetHours:
            goalDraft.progressMode === "time" &&
            Number.parseFloat(goalDraft.targetHours.replace(",", ".")) > 0
              ? Number.parseFloat(goalDraft.targetHours.replace(",", "."))
              : null,
manualProgress:
            goalDraft.progressMode ===
            'manual'
              ? clamp(
                  Number.isFinite(
                    parsedManualProgress
                  )
                    ? parsedManualProgress
                    : 0,
                  0,
                  100
                )
              : undefined,
          createdAt:
            existingGoal?.createdAt ??
            now,
          updatedAt: now
        };

        if (existingGoal) {
          controller.data().goals =
            existingGoals.map(
              (item) =>
                item.id === goal.id
                  ? goal
                  : item
            );
        } else {
          controller.data().goals =
            [
              ...existingGoals,
              goal
            ];
        }

        setGoalDraft(null);

        setRevision(
          (value) => value + 1
        );

        try {
          await persistProjectMetadata();
        } catch (error) {
          console.error(
            "Impossible d’enregistrer l’objectif :",
            error
          );
        }
      },
      [
        controller,
        goalDraft,
        persistProjectMetadata
      ]
    );

  const deleteGoal =
    useCallback(
      async (): Promise<void> => {
        if (!goalToDelete) return;

        const goals =
          controller.data().goals ??
          [];

        controller.data().goals =
          goals.filter(
            (goal) =>
              goal.id !==
              goalToDelete.id
          );

        if (
          goalDraft?.id ===
          goalToDelete.id
        ) {
          setGoalDraft(null);
        }

        setGoalToDelete(null);

        setRevision(
          (value) => value + 1
        );

        try {
          await persistProjectMetadata();
        } catch (error) {
          console.error(
            "Impossible de supprimer l’objectif :",
            error
          );
        }
      },
      [
        controller,
        goalDraft,
        goalToDelete,
        persistProjectMetadata
      ]
    );

  const previousCalendarMonth =
    (): void => {
      setCalendarMonth(
        (current) =>
          new Date(
            current.getFullYear(),
            current.getMonth() - 1,
            1
          )
      );
    };

  const nextCalendarMonth =
    (): void => {
      setCalendarMonth(
        (current) =>
          new Date(
            current.getFullYear(),
            current.getMonth() + 1,
            1
          )
      );
    };

  const goToCurrentMonth =
    (): void => {
      const now = new Date();

      setCalendarMonth(
        new Date(
          now.getFullYear(),
          now.getMonth(),
          1
        )
      );
    };

  const writtenWords = summary.wordsWritten + outsideWords;

  const overview = (
    <>
      <section
        className="stats-block"
      >
        <h4
          className="stats-subtitle"
        >
          {t('statsStreakTitle')}
        </h4>

        <div
          className="stats-metric-grid"
        >
          <MetricCard
            label={t(
              'statsCurrentStreak'
            )}
            value={t(
              'statsStreakDays',
              {
                count:
                  streakStats.currentStreak
              }
            )}
            accent={
              streakStats.currentStreak >
              0
                ? '#10b981'
                : undefined
            }
          />

          <MetricCard
            label={t(
              'statsLongestStreak'
            )}
            value={t(
              'statsStreakDays',
              {
                count:
                  streakStats.bestStreak
              }
            )}
          />

          <MetricCard
            label={t(
              'statsActiveDays'
            )}
            value={
              streakStats.totalActiveDays
            }
          />
        </div>
      </section>

      <div
        className="stats-kpi-grid"
      >
        <MetricCard
          label={t(
            'statsSessionsCount'
          )}
          value={
            summary.sessionCount
          }
        />

        <MetricCard
          label={t(
            'statsWritingTime'
          )}
          value={formatDuration(
            summary.durationSeconds
          )}
        />

        <MetricCard
          label={t(
            'statsWrittenWords'
          )}
   value={writtenWords > 0 ? `+${writtenWords}` : writtenWords}
          accent={writtenWords > 0 ? '#10b981' : writtenWords < 0 ? '#ef4444' : undefined}
        />

        <MetricCard
   label={lang === 'en' ? 'Of which outside sessions' : 'Dont hors session'}
          value={outsideWords}
 />

        <MetricCard
          label={t(
            'statsAverageSession'
          )}
          value={formatDuration(
            summary.averageDurationSeconds
          )}
        />

        <MetricCard
          label={t(
            'statsAverageConcentration'
          )}
          value={
            summary.averageConcentration10 ===
            null
              ? '—'
              : `${summary.averageConcentration10.toFixed(
                  1
                )}/10`
          }
        />

        <MetricCard
          label={t(
            'statsAverageEnergy'
          )}
          value={
            summary.averageEnergy10 ===
            null
              ? '—'
              : `${summary.averageEnergy10.toFixed(
                  1
                )}/10`
          }
        />
      </div>

      {everything && (
        <>
          <section className="stats-block-lg">
     <h4 className="stats-subtitle">{lang === 'en' ? 'Writing time per project' : 'Temps d’écriture par projet'}</h4>
     <ActivityChart rows={projectRows.filter((row) => row.bucket.durationSeconds > 0)} value={(bucket) => bucket.durationSeconds} formatValue={(value) => formatDuration(value)} emptyText={t('statsNoData')} />
   </section>
          <section className="stats-block-lg">
     <h4 className="stats-subtitle">{lang === 'en' ? 'Words written per project' : 'Mots écrits par projet'}</h4>
     <ActivityChart rows={projectRows} value={(bucket) => Math.max(0, bucket.wordsWritten)} formatValue={(value) => Math.round(value) + ' ' + t('statsWordsUnit')} emptyText={t('statsNoData')} />
   </section>
        </>
      )}

      <section
 className="stats-block-lg"
      >
        <h4
   className="stats-subtitle"
        >
   {t('statsActivityByDay')}
        </h4>

        <ActivityChart
          rows={dayRows}
          value={(bucket) =>
            bucket.durationSeconds
          }
          formatValue={(value) =>
            formatDuration(value)
          }
          emptyText={t(
            'statsNoData'
          )}
        />
      </section>

      <section className="stats-block-lg stats-words-by-day">
        <h4 className="stats-subtitle">{lang === 'en' ? 'Words written per day' : 'Mots écrits par jour'}</h4>
        <ActivityChart rows={dayRows} value={(bucket) => Math.max(0, bucket.wordsWritten)} formatValue={(value) => Math.round(value) + ' ' + t('statsWordsUnit')} emptyText={t('statsNoData')} />
      </section>

      <section
        className="stats-block-lg"
      >
        <h4
   className="stats-subtitle"
        >
   {t(
            'statsActivityByHour'
          )}
        </h4>

        <ActivityChart
          rows={hourRows}
          value={(bucket) =>
            bucket.durationSeconds
          }
          formatValue={(value) =>
            formatDuration(value)
          }
          emptyText={t(
            'statsNoData'
          )}
        />
      </section>

      <section
        className="stats-block-lg"
      >
        <h4
          className="stats-subtitle"
        >
          {t(
            'statsProductivityByWeekday'
          )}
        </h4>

        <ActivityChart
          rows={weekdayRows}
          value={(bucket) =>
            Math.max(
              0,
              bucket.wordsWritten
            )
          }
          formatValue={(value) =>
            `${Math.round(value)} ${t(
              'statsWordsUnit'
            )}`
          }
          emptyText={t(
            'statsNoData'
          )}
        />
      </section>

      <section
        className="stats-block-lg"
      >
        <h4
          className="stats-subtitle"
        >
          {t(
            'statsConcentrationByHour'
          )}
        </h4>

        <ActivityChart
          rows={
            concentrationHourRows
          }
          value={(bucket) =>
            bucket.averageConcentration10 ??
            0
          }
          formatValue={(
            _value,
            bucket
          ) =>
            bucket.averageConcentration10 ===
            null
              ? '—'
              : `${bucket.averageConcentration10.toFixed(
                  1
                )}/10`
          }
          emptyText={t(
            'statsNoData'
          )}
        />
      </section>

      <section>
        <h4
          className="stats-subtitle"
        >
          {t(
            'statsMoodProductivity'
          )}
        </h4>

        {moodBuckets.every(
          (bucket) =>
            bucket.sessionCount === 0
        ) ? (
          <EmptyPanel>
            {t('statsNoData')}
          </EmptyPanel>
        ) : (
          <div
            className="stats-mood-grid"
          >
            {moodBuckets
              .filter(
                (bucket) =>
                  bucket.sessionCount >
                  0
              )
              .map((bucket) => (
                <div
                  key={bucket.mood}
                  className="stats-box"
                >
                  <div
                    className="stats-mood-emoji"
                  >
                    {getMoodEmoji(
                      bucket.mood
                    )}
                  </div>

                  <div
                    className="stats-mood-label"
                  >
                    {t(
                      moodTranslationKey(
                        bucket.mood
                      )
                    )}
                  </div>

                  <div
                    className="stats-mood-text"
                  >
                    <div>
                      {
                        bucket.sessionCount
                      }{' '}
                      {t(
                        'statsSessionsCount'
                      ).toLowerCase()}
                    </div>

                    <div>
                      {formatDuration(
                        bucket.durationSeconds
                      )}
                    </div>

                    <div>
                      {bucket.wordsWritten >
                      0
                        ? '+'
                        : ''}
                      {bucket.wordsWritten}{' '}
                      {t(
                        'statsWordsUnit'
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </>
  );

  const calendarPanel = (
    <section>
      <div
        className="stats-head-row"
      >
        <div>
          <h4>
            {t(
              'statsWritingCalendar'
            )}
          </h4>

          <div
            className="stats-head-subtitle"
          >
            {calendarMonthTitle}
          </div>
        </div>

        <div
          className="stats-row-7"
        >
          <button
            type="button"
            title={t(
              'statsCalendarPreviousMonth'
            )}
            onClick={
              previousCalendarMonth
            }
          >
            <Icon name="chevronLeft" size={16} />
          </button>

          <button
            type="button"
            onClick={
              goToCurrentMonth
            }
          >
            {t(
              'statsCalendarToday'
            )}
          </button>

          <button
            type="button"
            title={t(
              'statsCalendarNextMonth'
            )}
            onClick={
              nextCalendarMonth
            }
          >
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>

      <div
        className="stats-row-8-spaced"
      >
        <button
          type="button"
          className={
            calendarMetric ===
            'words'
              ? 'settings-choice-btn active'
              : 'settings-choice-btn'
          }
          onClick={() =>
            setCalendarMetric(
              'words'
            )
          }
        >
          {t(
            'statsCalendarWords'
          )}
        </button>

        <button
          type="button"
          className={
            calendarMetric ===
            'duration'
              ? 'settings-choice-btn active'
              : 'settings-choice-btn'
          }
          onClick={() =>
            setCalendarMetric(
              'duration'
            )
          }
        >
          {t(
            'statsCalendarDuration'
          )}
        </button>
      </div>

      <div
        className="stats-kpi-grid-calendar"
      >
        <MetricCard
          label={t(
            'statsSessionsCount'
          )}
          value={
            calendarSummary.sessionCount
          }
        />

        <MetricCard
          label={t(
            'statsWrittenWords'
          )}
          value={
            calendarSummary.wordsWritten >
            0
              ? `+${calendarSummary.wordsWritten}`
              : calendarSummary.wordsWritten
          }
        />

        <MetricCard
          label={t(
            'statsWritingTime'
          )}
          value={formatDuration(
            calendarSummary.durationSeconds
          )}
        />

        <MetricCard
          label={t(
            'statsActiveDays'
          )}
          value={
            calendarSummary.activeDays
          }
        />
      </div>

      <div
        className="stats-calendar"
      >
        <div
          className="stats-calendar-weekdays"
        >
          {calendarWeekdayLabels.map(
            (label) => (
              <div
                key={label}
                className="stats-calendar-weekday"
              >
                {label}
              </div>
            )
          )}
        </div>

        <div
          className="stats-calendar-grid"
        >
          {calendarDays.map((day) => (
            <CalendarCell
              key={day.key}
              day={day}
              todayKey={todayKey}
              metric={
                calendarMetric
              }
              locale={locale}
            />
          ))}
        </div>
      </div>
    </section>
  );

  const sessionsHistory = (
    <section>
      <h4 className="stats-section-title">
        {t('statsSessionHistory')}
      </h4>

      {sortedSessions.length === 0 ? (
        <EmptyPanel>
          {t('statsNoSessions')}
        </EmptyPanel>
      ) : (
        <div className="stats-history">
          {sortedSessions.map(
            (session: WritingSession) => {
              const isSelected =
                selectedSessionId === session.id;

              const documentNames =
                getSessionDocumentNames(session);

                     const documentsSummary =
         (everything ? session.projectName + ' · ' : '') +
  (documentNames.length > 0
           ? documentNames.join(', ')
    : sceneWords(t('sessionNoDocument')));

              const wordsClass =
                session.wordsWritten > 0
                  ? 'stats-positive'
                  : session.wordsWritten < 0
                    ? 'stats-negative'
                    : '';

              const signedWords = `${
                session.wordsWritten > 0 ? '+' : ''
              }${session.wordsWritten}`;

              const moodText = session.mood
                ? `${getMoodEmoji(session.mood)} ${t(
                    moodTranslationKey(session.mood)
                  )}`
                : '\u2014';

              const concentrationText =
                session.concentration !== undefined &&
                session.concentration !== null &&
                session.concentrationScale
                  ? `${session.concentration}/${session.concentrationScale}`
                  : '\u2014';

              const energyText =
                session.energy !== undefined &&
                session.energy !== null &&
                session.energyScale
                  ? `${session.energy}/${session.energyScale}`
                  : '\u2014';

              const detailItem = (
                label: string,
                value: React.ReactNode
              ): React.ReactElement => (
                <div>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              );

              return (
                <div
                  key={session.id}
                  className={
                    isSelected
                      ? 'stats-session open'
                      : 'stats-session'
                  }
                >
                  <button
                    type="button"
                    className="stats-session-row"
                    aria-expanded={isSelected}
                    onClick={() =>
                      setSelectedSessionId(
                        isSelected ? null : session.id
                      )
                    }
                  >
                    <span
                      className="stats-session-chevron"
                      aria-hidden="true"
                    >
                      {'\u25B8'}
                    </span>

                    <span className="stats-session-main">
                      <span className="stats-session-date">
                        {formatSessionDateTime(session.startedAt)}
                      </span>
                      <span
                        className="stats-session-docs"
                        title={documentsSummary}
                      >
                        {documentsSummary}
                      </span>
                    </span>

                    {session.mood && (
                      <span
                        className="stats-session-mood"
                        title={t(moodTranslationKey(session.mood))}
                      >
                        {getMoodEmoji(session.mood)}
                      </span>
                    )}

                    <span className="stats-session-figures">
                      <span>
                        {formatDuration(session.durationSeconds)}
                      </span>
                      <span className={wordsClass}>
                        {signedWords} {t('statsWordsUnit')}
                      </span>
                    </span>
                  </button>

                  {isSelected && (
                    <div className="stats-session-detail">
                      <dl className="stats-session-grid">
                        {detailItem(t('statsSessionProject'), session.projectName)}
                        {detailItem(t('statsSessionStartedAt'), formatSessionDateTime(session.startedAt))}
                        {detailItem(t('statsSessionEndedAt'), formatSessionDateTime(session.endedAt))}
                        {detailItem(t('statsSessionDuration'), formatDuration(session.durationSeconds))}
                        {detailItem(t('statsSessionWords'), signedWords)}
                        {detailItem(t('statsSessionMood'), moodText)}
                        {detailItem(t('statsSessionConcentration'), concentrationText)}
                        {detailItem(t('statsSessionEnergy'), energyText)}
                        {detailItem(
                          t('statsSessionDetails'),
                          session.source === 'pomodoro'
                            ? t('statsSessionPomodoro')
                            : t('statsSessionManual')
                        )}
                      </dl>

                      <div className="stats-card">
                        <div className="stats-card-title">
                          {sceneWords(t('statsSessionDocument'))}
                        </div>
                        <DocumentsList
                          session={session}
                          fallback={sceneWords(t('sessionNoDocument'))}
                        />
                        <DocumentStatsList
                          session={session}
                          wordsLabel={t('statsWordsUnit')}
                        />
                      </div>

                      {session.pomodoro && (
                        <div className="stats-card stats-session-pomodoro">
                          <div className="stats-card-title">
                            {t('statsSessionPomodoro')}
                          </div>
                          <div>
                            {t('statsSessionStartedAt')}
                            {' : '}
                            {formatSessionTime(session.pomodoro.startedAt)}
                          </div>
                          <div>
                            {t('statsSessionEndedAt')}
                            {' : '}
                            {formatSessionTime(session.pomodoro.endedAt)}
                          </div>
                          <div>
                            {t('statsSessionDuration')}
                            {' : '}
                            {formatDuration(session.pomodoro.activeSeconds)}
                          </div>
                        </div>
                      )}

                      {session.note && (
                        <div className="stats-card stats-session-note">
                          <div className="stats-card-title">
                            {t('statsSessionNote')}
                          </div>
                          <div>{session.note}</div>
                        </div>
                      )}

        {/* Une session se supprime depuis son projet. */}
 {!everything && <div className="stats-session-actions">
   <button
     type="button"
     className="stats-danger-btn"
     onClick={() =>
       setSessionToDelete(session)
     }
   >
     {t('statsDeleteSession')}
          </button>
        </div>}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      )}
    </section>
  );

  const goalsPanel = (
    <section>
      <div className="stats-section-head">
        <h4 className="stats-section-title">
                 {everything ? (lang === 'en' ? 'Goals shared by all projects' : 'Objectifs communs à tous les projets') : t('goalsTitle')}
        </h4>

        <button
          type="button"
          className="btn-primary"
          onClick={openNewGoal}
        >
          <span><Icon name="plus" size={14} /> {t('goalNew')}</span>
        </button>
      </div>

      {goalProgress.length === 0 ? (
        <EmptyPanel>
   {everything
     ? (lang === 'en' ? 'No shared goal. Words and writing time of all your projects count towards it.' : 'Aucun objectif commun. Les mots et le temps d’écriture de tous vos projets y comptent.')
            : t('goalsNone')}
        </EmptyPanel>
      ) : (
        <div className="stats-goals">
          {goalProgress.map(
            (progress) => {
              const { goal } = progress;

              let deadlineText = t('goalNoDeadline');

              if (progress.completed) {
                deadlineText = t('goalCompleted');
              } else if (progress.overdue) {
                deadlineText = t('goalOverdue', {
                  days: Math.abs(
                    progress.daysRemaining ?? 0
                  )
                });
              } else if (
                progress.daysRemaining === 0
              ) {
                deadlineText = t('goalDueToday');
              } else if (
                progress.daysRemaining !== null
              ) {
                deadlineText = t('goalDaysRemaining', {
                  days: progress.daysRemaining
                });
              }

              const percent = clamp(
                progress.percent,
                0,
                100
              );

              const goalClass = progress.completed
                ? 'stats-goal done'
                : progress.overdue
                  ? 'stats-goal overdue'
                  : 'stats-goal';

              return (
                <div
                  key={goal.id}
                  className={goalClass}
                >
                  <div className="stats-goal-head">
                    <div className="stats-goal-info">
                      <div className="stats-goal-title">
                        {goal.title}
                      </div>
                      <div className="stats-goal-deadline">
                        {goal.deadline
                          ? `${goal.deadline} \u2014 ${deadlineText}`
                          : deadlineText}
                      </div>
                    </div>

                    <div className="stats-goal-percent">
                      {Math.round(progress.percent)}%
                    </div>

                    <div className="stats-goal-actions">
                      <button
                        type="button"
                        className="stats-icon-btn"
                        title={t('edit')}
                        aria-label={t('edit')}
                        onClick={() =>
                          openGoalEdition(goal)
                        }
                      >
                        <Icon name="pencil" size={14} />
                      </button>

                      <button
                        type="button"
                        className="stats-icon-btn danger"
                        title={t('delete')}
                        aria-label={t('delete')}
                        onClick={() =>
                          setGoalToDelete(goal)
                        }
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>

                  <div
                    className="stats-goal-bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(percent)}
                  >
                    <div
                      className="stats-goal-fill"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="stats-goal-foot">
                    {goal.progressMode === "time"
                      ? t(goal.timePeriod === "day" ? "goalProgressDay" : goal.timePeriod === "week" ? "goalProgressWeek" : goal.timePeriod === "month" ? "goalProgressMonth" : "goalTimeProgress", {
                          current: formatDuration(progress.currentValue),
                          target: formatDuration(progress.targetValue)
                        })
                      : goal.progressMode === "words" &&
                    progress.targetValue !== null
                      ? t('goalWordsProgress', {
                          current: progress.currentValue,
                          target: progress.targetValue
                        })
                      : t('goalManualProgressLabel', {
                          progress: Math.round(
                            progress.percent
                          )
                        })}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </section>
  );

  return (
    <>
      <Modal
        open={open}
        title={t(
          'statsModalTitle'
        )}
        width="min(960px, 94vw)"
        maxHeight="90vh"
        onCancel={onClose}
        footer={
          <button
            type="button"
            onClick={onClose}
          >
            {t('close')}
          </button>
        }
      >
        {head}

        <div
          className="stats-tabs"
          role="tablist"
        >
          {STATS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              className={
                tab === item.value
                  ? 'stats-tab active'
                  : 'stats-tab'
              }
              onClick={() => setTab(item.value)}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>

        {waiting && <EmptyPanel>{waiting}</EmptyPanel>}

        {!waiting && (tab === 'overview' ||
   tab === 'sessions') && (
          <div className="stats-period">
            <label
              className="wb-label stats-label-loose"
            >
              {t(
                'statsRangeLabel'
              )}
            </label>

            <div
              className="stats-row-8"
            >
              {PERIODS.map(
                (item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={
                      period ===
                      item.value
                        ? 'settings-choice-btn active'
                        : 'settings-choice-btn'
                    }
                    onClick={() =>
                      setPeriod(
                        item.value
                      )
                    }
                  >
                    {t(
                      item.labelKey
                    )}
                  </button>
                )
              )}
            </div>

            {period === 'custom' && (
              <div
                className="stats-custom-range"
              >
                <label>
                  <span
                    className="wb-label stats-label-tight"
                  >
                    {t(
                      'statsCustomStart'
                    )}
                  </span>

                  <input
                    type="date"
                    value={
                      customStart
                    }
                    max={
                      customEnd ||
                      undefined
                    }
                    onChange={(
                      event
                    ) =>
                      setCustomStart(
                        event.target
                          .value
                      )
                    }
                    className="stats-input-full"
                  />
                </label>

                <label>
                  <span
                    className="wb-label stats-label-tight"
                  >
                    {t(
                      'statsCustomEnd'
                    )}
                  </span>

                  <input
                    type="date"
                    value={customEnd}
                    min={
                      customStart ||
                      undefined
                    }
                    onChange={(
                      event
                    ) =>
                      setCustomEnd(
                        event.target
                          .value
                      )
                    }
                    className="stats-input-full"
                  />
                </label>
              </div>
            )}

            <div
              className="stats-range-hint"
            >
              {t(periodLabel)}
            </div>
          </div>
        )}

        {!waiting && tab === 'overview' &&
   overview}

 {!waiting && tab === 'calendar' &&
          calendarPanel}

        {!waiting && tab === 'sessions' &&
   sessionsHistory}

        {!waiting && tab === 'goals' &&
   goalsPanel}
      </Modal>

      <Modal
        open={
          sessionToDelete !== null
        }
        title={t(
          'statsDeleteSession'
        )}
        width={430}
        onCancel={() =>
          setSessionToDelete(null)
        }
        onPrimary={() =>
          void deleteSession()
        }
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                setSessionToDelete(
                  null
                )
              }
            >
              {t('cancel')}
            </button>

            <button
              type="button"
              className="stats-negative"
              disabled={saving}
              onClick={() =>
                void deleteSession()
              }
            >
              {t(
                'statsDeleteSession'
              )}
            </button>
          </>
        }
      >
        <p
          className="stats-confirm-text"
        >
          {t(
            'statsConfirmDeleteSession'
          )}
        </p>
      </Modal>

      <Modal
        open={goalDraft !== null}
        title={
          goalDraft?.id
            ? t('goalEdit')
            : t('goalNew')
        }
        width={500}
        maxHeight="85vh"
        onCancel={() =>
          setGoalDraft(null)
        }
        onPrimary={() =>
          void saveGoal()
        }
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                setGoalDraft(null)
              }
            >
              {t('cancel')}
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={
                saving ||
                !goalDraft?.title.trim()
              }
              onClick={() =>
                void saveGoal()
              }
            >
              {t('goalSave')}
            </button>
          </>
        }
      >
        {goalDraft && (
          <>
            <div className="wb-form-group">
              <label className="wb-label">
                {t('goalName')}
              </label>

              <input
                type="text"
                autoFocus
                placeholder={t(
                  'goalNamePlaceholder'
                )}
                value={
                  goalDraft.title
                }
                onChange={(event) =>
                  setGoalDraft(
                    (current) =>
                      current
                        ? {
                            ...current,
                            title:
                              event.target
                                .value
                          }
                        : current
                  )
                }
              />
            </div>

            <div className="wb-form-group">
              <label className="wb-label">
                {t(
                  'goalDeadline'
                )}
              </label>

              <input
                type="date"
                value={
                  goalDraft.deadline
                }
                onChange={(event) =>
                  setGoalDraft(
                    (current) =>
                      current
                        ? {
                            ...current,
                            deadline:
                              event.target
                                .value
                          }
                        : current
                  )
                }
                className="stats-input-full"
              />
            </div>

            <div className="wb-form-group">
              <label className="wb-label">
                {t(
                  'goalProgressMode'
                )}
              </label>

              <div
                className="settings-choice-row"
              >
                <button
                  type="button"
                  className={
                    goalDraft.progressMode ===
                    'words'
                      ? 'settings-choice-btn active'
                      : 'settings-choice-btn'
                  }
                  onClick={() =>
                    setGoalDraft(
                      (current) =>
                        current
                          ? {
                              ...current,
                              progressMode:
                                'words'
                            }
                          : current
                    )
                  }
                >
                  {t(
                    'goalModeWords'
                  )}
                </button>

                <button
                  type="button"
                  className={
                    goalDraft.progressMode ===
                    'manual'
                      ? 'settings-choice-btn active'
                      : 'settings-choice-btn'
                  }
                  onClick={() =>
                    setGoalDraft(
                      (current) =>
                        current
                          ? {
                              ...current,
                              progressMode:
                                'manual'
                            }
                          : current
                    )
                  }
                >
                  {t(
                    'goalModeManual'
                  )}
                </button>
                <button
                  type="button"
                  className={
                    goalDraft.progressMode === "time"
                      ? "settings-choice-btn active"
                      : "settings-choice-btn"
                  }
                  onClick={() =>
                    setGoalDraft((current) =>
                      current ? { ...current, progressMode: "time" } : current
                    )
                  }
                >
                  {t("goalModeTime")}
                </button>
              </div>
            </div>

            {goalDraft.progressMode === "time" && (
              <div className="wb-form-group">
                <label className="wb-label">{t("goalTimePeriod")}</label>
                <div className="settings-choice-row">
                  {(["total", "day", "week", "month"] as const).map((period) => (
                    <button
                      key={period}
                      type="button"
                      data-period={period}
                      className={goalDraft.timePeriod === period ? "settings-choice-btn active" : "settings-choice-btn"}
                      onClick={() => setGoalDraft((current) => current ? { ...current, timePeriod: period } : current)}
                    >
                      {t(period === "total" ? "goalPeriodTotal" : period === "day" ? "goalPeriodDay" : period === "week" ? "goalPeriodWeek" : "goalPeriodMonth")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {goalDraft.progressMode === "time" ? (
              <div className="wb-form-group stats-form-group-flush">
                <label className="wb-label">{t(goalDraft.timePeriod === "total" ? "goalTargetHours" : "goalTargetMinutes")}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={t(goalDraft.timePeriod === "total" ? "goalTargetHoursPlaceholder" : "goalTargetMinutesPlaceholder")}
                  value={goalDraft.timePeriod === "total" ? goalDraft.targetHours : goalDraft.targetMinutes}
                  onChange={(event) => {
                    const value = event.target.value;
                    setGoalDraft((current) =>
                      current
                        ? current.timePeriod === "total"
                          ? { ...current, targetHours: value }
                          : { ...current, targetMinutes: value.replace(/\D/g, "") }
                        : current
                    );
                  }}
                />
              </div>
            ) : goalDraft.progressMode === "words" ? (
              <div
                className="wb-form-group stats-form-group-flush"
              >
                <label className="wb-label">
                  {t(
                    'goalTargetWords'
                  )}
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={t(
                    'goalTargetWordsPlaceholder'
                  )}
                  value={
                    goalDraft.targetWords
                  }
                  onChange={(event) =>
                    setGoalDraft(
                      (current) =>
                        current
                          ? {
                              ...current,
                              targetWords:
                                event.target.value.replace(
                                  /[^\d]/g,
                                  ''
                                )
                            }
                          : current
                    )
                  }
                />
              </div>
            ) : (
              <div
                className="wb-form-group stats-form-group-flush"
              >
                <label className="wb-label">
                  {t(
                    'goalManualProgress'
                  )}
                </label>

                <div
                  className="stats-progress-row"
                >
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={clamp(
                      parseInt(
                        goalDraft.manualProgress,
                        10
                      ) || 0,
                      0,
                      100
                    )}
                    onChange={(
                      event
                    ) =>
                      setGoalDraft(
                        (current) =>
                          current
                            ? {
                                ...current,
                                manualProgress:
                                  event
                                    .target
                                    .value
                              }
                            : current
                      )
                    }
                    className="stats-range-input"
                  />

                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      goalDraft.manualProgress
                    }
                    onChange={(
                      event
                    ) => {
                      const raw =
                        event.target.value.replace(
                          /[^\d]/g,
                          ''
                        );

                      const value =
                        raw === ''
                          ? ''
                          : String(
                              clamp(
                                parseInt(
                                  raw,
                                  10
                                ) || 0,
                                0,
                                100
                              )
                            );

                      setGoalDraft(
                        (current) =>
                          current
                            ? {
                                ...current,
                                manualProgress:
                                  value
                              }
                            : current
                      );
                    }}
                    className="stats-percent-input"
                  />

                  <span>%</span>
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={
          goalToDelete !== null
        }
        title={t('goalDelete')}
        width={430}
        onCancel={() =>
          setGoalToDelete(null)
        }
        onPrimary={() =>
          void deleteGoal()
        }
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                setGoalToDelete(null)
              }
            >
              {t('cancel')}
            </button>

            <button
              type="button"
              className="stats-negative"
              disabled={saving}
              onClick={() =>
                void deleteGoal()
              }
            >
              {t('goalDelete')}
            </button>
          </>
        }
      >
        <p
          className="stats-confirm-text"
        >
          {t(
            'goalConfirmDelete',
            {
              name:
                goalToDelete?.title ??
                ''
            }
          )}
        </p>
      </Modal>
    </>
  );
}