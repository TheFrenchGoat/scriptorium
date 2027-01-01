// Fenetre Statistiques : cartes, graphiques, listes et cases du calendrier.
import React from 'react';
import { formatDuration, type SessionActivityBucket, type WritingCalendarDay, type WritingCalendarMetric } from '../../../lib/stats';
import type { WritingSession, WritingSessionMood } from '../../../../shared/types';

export interface SessionDocumentStat {
  documentName: string;
  wordsBefore: number;
  wordsAfter: number;
  wordsWritten: number;
}

export function clamp(
  value: number,
  min: number,
  max: number
): number {
  return Math.min(max, Math.max(min, value));
}

export function inputDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function createGoalId(): string {
  if (
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID ===
      'function'
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `goal_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function getSessionDocumentNames(
  session: WritingSession
): string[] {
  const names: string[] = [];

  const extendedSession =
    session as WritingSession & {
      documentNames?: string[];
    };

  if (
    Array.isArray(
      extendedSession.documentNames
    )
  ) {
    names.push(
      ...extendedSession.documentNames
    );
  }

  if (session.documentName) {
    names.push(session.documentName);
  }

  return Array.from(
    new Set(
      names
        .filter(
          (name): name is string =>
            typeof name === 'string'
        )
        .map((name) => name.trim())
        .filter(
          (name) => name.length > 0
        )
    )
  );
}

/**
 * Accepte plusieurs anciens formats possibles pour les statistiques par
 * chapitre afin de ne pas rendre les projets existants incompatibles.
 */
export function getSessionDocumentStats(
  session: WritingSession
): SessionDocumentStat[] {
  const extendedSession =
    session as WritingSession & {
      documentStats?: unknown;
      chapterStats?: unknown;
      documentWordCounts?: unknown;
    };

  const source =
    extendedSession.documentStats ??
    extendedSession.chapterStats ??
    extendedSession.documentWordCounts;

  if (Array.isArray(source)) {
    return source
      .map((entry): SessionDocumentStat | null => {
        if (
          !entry ||
          typeof entry !== 'object'
        ) {
          return null;
        }

        const value = entry as Record<
          string,
          unknown
        >;

        const documentName =
          typeof value.documentName ===
          'string'
            ? value.documentName
            : typeof value.chapterName ===
                'string'
              ? value.chapterName
              : typeof value.name === 'string'
                ? value.name
                : '';

        if (!documentName.trim()) {
          return null;
        }

        const wordsBefore = Number(
          value.wordsBefore ?? 0
        );

        const wordsAfter = Number(
          value.wordsAfter ?? 0
        );

        const explicitWordsWritten =
          Number(value.wordsWritten);

        const wordsWritten =
          Number.isFinite(
            explicitWordsWritten
          )
            ? explicitWordsWritten
            : wordsAfter - wordsBefore;

        return {
          documentName:
            documentName.trim(),
          wordsBefore:
            Number.isFinite(wordsBefore)
              ? wordsBefore
              : 0,
          wordsAfter:
            Number.isFinite(wordsAfter)
              ? wordsAfter
              : 0,
          wordsWritten:
            Number.isFinite(wordsWritten)
              ? wordsWritten
              : 0
        };
      })
      .filter(
        (
          entry
        ): entry is SessionDocumentStat =>
          entry !== null
      );
  }

  if (
    source &&
    typeof source === 'object'
  ) {
    return Object.entries(
      source as Record<string, unknown>
    )
      .map(
        ([
          documentName,
          rawValue
        ]): SessionDocumentStat | null => {
          if (
            typeof rawValue === 'number'
          ) {
            return {
              documentName,
              wordsBefore: 0,
              wordsAfter: rawValue,
              wordsWritten: rawValue
            };
          }

          if (
            !rawValue ||
            typeof rawValue !== 'object'
          ) {
            return null;
          }

          const value =
            rawValue as Record<
              string,
              unknown
            >;

          const wordsBefore = Number(
            value.wordsBefore ?? 0
          );

          const wordsAfter = Number(
            value.wordsAfter ?? 0
          );

          const explicitWordsWritten =
            Number(value.wordsWritten);

          const wordsWritten =
            Number.isFinite(
              explicitWordsWritten
            )
              ? explicitWordsWritten
              : wordsAfter - wordsBefore;

          return {
            documentName,
            wordsBefore:
              Number.isFinite(
                wordsBefore
              )
                ? wordsBefore
                : 0,
            wordsAfter:
              Number.isFinite(wordsAfter)
                ? wordsAfter
                : 0,
            wordsWritten:
              Number.isFinite(
                wordsWritten
              )
                ? wordsWritten
                : 0
          };
        }
      )
      .filter(
        (
          entry
        ): entry is SessionDocumentStat =>
          entry !== null
      );
  }

  return [];
}

export function moodTranslationKey(
  mood: WritingSessionMood
):
  | 'sessionMoodVeryGood'
  | 'sessionMoodGood'
  | 'sessionMoodNeutral'
  | 'sessionMoodDifficult'
  | 'sessionMoodVeryDifficult' {
  switch (mood) {
    case 'very-good':
      return 'sessionMoodVeryGood';

    case 'good':
      return 'sessionMoodGood';

    case 'difficult':
      return 'sessionMoodDifficult';

    case 'very-difficult':
      return 'sessionMoodVeryDifficult';

    case 'neutral':
    default:
      return 'sessionMoodNeutral';
  }
}

export function MetricCard({
  label,
  value,
  accent
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  accent?: string;
}): React.ReactElement {
  return (
    <div className="stats-box">
      <div
        className="stats-metric-label"
      >
        {label}
      </div>

      <div
        className="stats-metric-value"
        style={{ color: accent ?? 'var(--text-main)' }}
      >
        {value}
      </div>
    </div>
  );
}

export function EmptyPanel({
  children
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      className="stats-empty"
    >
      {children}
    </div>
  );
}

export function ActivityChart({
  rows,
  value,
  formatValue,
  emptyText
}: {
  rows: {
    key: string;
    label: string;
    bucket: SessionActivityBucket;
  }[];
  value: (
    bucket: SessionActivityBucket
  ) => number;
  formatValue: (
    value: number,
    bucket: SessionActivityBucket
  ) => string;
  emptyText: string;
}): React.ReactElement {
  const maxValue = Math.max(
    0,
    ...rows.map((row) =>
      value(row.bucket)
    )
  );

  if (
    rows.length === 0 ||
    maxValue <= 0
  ) {
    return (
      <EmptyPanel>{emptyText}</EmptyPanel>
    );
  }

  return (
    <div
      className="stats-bars"
    >
      {rows.map((row) => {
        const currentValue = value(
          row.bucket
        );

        const width =
          currentValue > 0 &&
          maxValue > 0
            ? Math.max(
                2,
                Math.round(
                  (currentValue /
                    maxValue) *
                    100
                )
              )
            : 0;

        return (
          <div
            key={row.key}
            className="stats-bar-row"
          >
            <span
              title={row.label}
              className="stats-bar-label"
            >
              {row.label}
            </span>

            <div
              className="stats-bar-track"
            >
              <div
                className="stats-bar-fill"
                style={{ width: `${width}%` }}
              />
            </div>

            <span
              className="stats-bar-value"
            >
              {formatValue(
                currentValue,
                row.bucket
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function DocumentsList({
  session,
  fallback
}: {
  session: WritingSession;
  fallback: string;
}): React.ReactElement {
  const documents =
    getSessionDocumentNames(session);

  if (documents.length === 0) {
    return <>{fallback}</>;
  }

  return (
    <div
      className="stats-doc-chips"
    >
      {documents.map(
        (documentName) => (
          <span
            key={documentName}
            title={documentName}
            className="stats-doc-chip"
          >
            {documentName}
          </span>
        )
      )}
    </div>
  );
}

export function DocumentStatsList({
  session,
  wordsLabel
}: {
  session: WritingSession;
  wordsLabel: string;
}): React.ReactElement | null {
  const stats =
    getSessionDocumentStats(session);

  if (stats.length === 0) {
    return null;
  }

  return (
    <div
      className="stats-doc-list"
    >
      {stats.map((entry) => (
        <div
          key={entry.documentName}
          className="stats-doc-item"
        >
          <span
            title={entry.documentName}
            className="stats-doc-name"
          >
            {entry.documentName}
          </span>

          <strong
            className={'stats-doc-delta ' + (entry.wordsWritten > 0 ? 'stats-positive' : entry.wordsWritten < 0 ? 'stats-negative' : 'stats-muted')}
          >
            {entry.wordsWritten > 0
              ? '+'
              : ''}
            {entry.wordsWritten}{' '}
            {wordsLabel}
          </strong>
        </div>
      ))}
    </div>
  );
}

export function CalendarCell({
  day,
  todayKey,
  metric,
  locale
}: {
  day: WritingCalendarDay;
  todayKey: string;
  metric: WritingCalendarMetric;
  locale: string;
}): React.ReactElement {
  const isToday =
    day.key === todayKey;

  const formattedDate =
    day.date.toLocaleDateString(
      locale,
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    );

  const activityText =
    metric === 'words'
      ? `${day.wordsWritten} mots`
      : formatDuration(
          day.durationSeconds
        );

  const intensityOpacity = [
    0,
    0.18,
    0.35,
    0.58,
    0.85
  ][day.intensity];

  return (
    <div
      title={`${formattedDate} — ${activityText}`}
      style={{
        position: 'relative',
        minHeight: 78,
        padding: 8,
        border: isToday
          ? '2px solid var(--accent)'
          : '1px solid var(--border)',
        borderRadius: 7,
        background:
          day.intensity > 0
            ? `color-mix(in srgb, var(--accent) ${
                Math.round(
                  intensityOpacity * 100
                )
              }%, var(--bg-input))`
            : 'var(--bg-input)',
        opacity:
          day.inDisplayedMonth
            ? 1
            : 0.42
      }}
    >
      <div
        className="stats-day-head"
      >
        <span
          style={{
            fontSize: 12,
            fontWeight:
              isToday ? 800 : 600
          }}
        >
          {day.date.getDate()}
        </span>

        {day.sessionCount > 0 && (
          <span
            className="stats-day-small"
          >
            {day.sessionCount}×
          </span>
        )}
      </div>

      {(day.sessionCount > 0 || (metric === 'words' && day.wordsWritten > 0)) && (
        <div
   className="stats-day-words"
        >
          {metric === 'words'
            ? `${day.wordsWritten > 0 ? '+' : ''}${day.wordsWritten}`
            : formatDuration(
                day.durationSeconds
              )}
        </div>
      )}
    </div>
  );
}
