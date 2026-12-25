// src/renderer/components/editor/StatusBar.tsx
//
// Barre de statut commune aux projets roman et scénario.
//
// Le minuteur et les sessions d’écriture (Timer.tsx) sont affichés dans la
// barre d’outils (Toolbar.tsx).

import React, {
  memo,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  useI18n
} from '../../i18n';

import {
  useEditorStatus
} from './editor-status';

import {
  SCREENPLAY_POSITION_EVENT
} from './ScreenplayEditor';

import type {
  ScreenplayPositionDetail
} from './ScreenplayEditor';

import type {
  EditorController
} from './useEditorController';

import {
  MusicPlayer
} from './MusicPlayer';

export interface StatusBarProps {
  controller: EditorController;

  /*
   * Cette propriété est déjà fournie par EditorPage.
   * Elle reste facultative pour que StatusBar puisse aussi être utilisé sans
   * fenêtre de configuration du correcteur.
   */
  onOpenGrammarSetup?: () => void;
}

const MemoMusicPlayer =
  memo(MusicPlayer);

function getScreenplayElementLabel(
  type:
    ScreenplayPositionDetail['type'],
  language: 'fr' | 'en'
): string {
  if (
    language === 'en'
  ) {
    switch (type) {
      case 'scene-heading':
        return 'Scene heading';

      case 'action':
        return 'Action';

      case 'character':
        return 'Character';

      case 'parenthetical':
        return 'Parenthetical';

      case 'dialogue':
        return 'Dialogue';

      case 'transition':
        return 'Transition';

      case 'shot':
        return 'Shot';
    }
  }

  switch (type) {
    case 'scene-heading':
      return 'En-tête';

    case 'action':
      return 'Action';

    case 'character':
      return 'Personnage';

    case 'parenthetical':
      return 'Indication';

    case 'dialogue':
      return 'Dialogue';

    case 'transition':
      return 'Transition';

    case 'shot':
      return 'Plan';
  }
}

function getScreenplayPositionText(
  position:
    ScreenplayPositionDetail,
  language: 'fr' | 'en'
): string {
  const sceneText =
    language === 'en'
      ? `Scene ${position.sceneIndex + 1}/${position.sceneCount}`
      : `Scène ${position.sceneIndex + 1}/${position.sceneCount}`;

  const typeText =
    getScreenplayElementLabel(
      position.type,
      language
    );

  if (
    position.type ===
      'scene-heading' ||
    position.elementIndex ===
      null ||
    position.elementCount <= 0
  ) {
    return `${sceneText} · ${typeText}`;
  }

  const elementText =
    language === 'en'
      ? `Element ${position.elementIndex + 1}/${position.elementCount}`
      : `Élément ${position.elementIndex + 1}/${position.elementCount}`;

  return `${sceneText} · ${elementText} · ${typeText}`;
}

export function StatusBar({
  controller,
  onOpenGrammarSetup
}: StatusBarProps): React.ReactElement {
  const {
    t,
    lang
  } = useI18n();

  const status =
    useEditorStatus(
      controller.status
    );

  const activeType =
    controller.activeType();

  const isScreenplay =
    controller.data()
      .projectType ===
    'screenplay';

  const [
    screenplayPosition,
    setScreenplayPosition
  ] = useState<
    ScreenplayPositionDetail | null
  >(null);

  useEffect(() => {
    let animationFrame:
      | number
      | null = null;

    const updateSelectionStats =
      (): void => {
        /*
         * Étape 4d : en mode chapitre, un simple déplacement du curseur
         * (sans sélection) ne change pas les nombres affichés, et la frappe
         * les met déjà à jour. On ne recalcule que s'il y a une
         * sélection, ou si une sélection vient de disparaître.
         */
        const selection =
          window.getSelection();

        const hasSelection =
          selection !== null &&
          selection.rangeCount > 0 &&
          !selection.isCollapsed;

        if (
          !hasSelection &&
          controller.activeType() === 'chapter' &&
          !controller.status.get().selectionActive
        ) {
          return;
        }

        if (
          animationFrame !==
          null
        ) {
          window.cancelAnimationFrame(
            animationFrame
          );
        }

        animationFrame =
          window.requestAnimationFrame(
            () => {
              animationFrame =
                null;

              controller.updateStats();
            }
          );
      };

    document.addEventListener(
      'selectionchange',
      updateSelectionStats
    );

    return () => {
      document.removeEventListener(
        'selectionchange',
        updateSelectionStats
      );

      if (
        animationFrame !== null
      ) {
        window.cancelAnimationFrame(
          animationFrame
        );
      }
    };
  }, [controller]);

  useEffect(() => {
    const updatePosition =
      (
        event: Event
      ): void => {
        const customEvent =
          event as CustomEvent<
            ScreenplayPositionDetail | null
          >;

        setScreenplayPosition(
          customEvent.detail ??
          null
        );
      };

    window.addEventListener(
      SCREENPLAY_POSITION_EVENT,
      updatePosition
    );

    return () => {
      window.removeEventListener(
        SCREENPLAY_POSITION_EVENT,
        updatePosition
      );
    };
  }, []);

  useEffect(() => {
    if (
      !isScreenplay ||
      activeType !== 'scene'
    ) {
      setScreenplayPosition(
        null
      );
    }
  }, [activeType, isScreenplay]);

  // Total calcule par le controleur, sans les en-tetes de scene, comme le
  // compteur de la scene (lot E3).
  const totalWords = status.totalWords;

  const statisticsText =
    useMemo((): string => {
      if (status.sheetMode) {
        return t(
          'statsSheetMode'
        );
      }

      if (
        status.selectionActive
      ) {
        return t(
          'statsSelected',
          {
            words:
              status.words,

            chars:
              status.chars
          }
        );
      }

      return t(
        'statsNormal',
        {
          words:
            status.words,

          chars:
            status.chars,

          total:
            Math.max(
              totalWords,
              status.words
            )
        }
      );
    }, [status.chars, status.selectionActive, status.sheetMode, status.words, t, totalWords]);

  const saveStatusText =
    useMemo((): string => {
      switch (
        status.saveState
      ) {
        case 'pending':
          return t(
            'saveStatusPending'
          );

        case 'error':
          return t(
            'saveStatusError'
          );

        case 'saved':
        default:
          return status.savedAt
            ? t(
                'saveStatusSavedAt',
                {
                  time:
                    status.savedAt
                }
              )
            : t(
                'saveStatusSaved'
              );
      }
    }, [status.saveState, status.savedAt, t]);

  const saveStatusClassName =
    status.saveState ===
    'error'
      ? 'error'
      : status.saveState ===
          'pending'
        ? 'pending'
        : 'saved';

  const grammarStatus =
    useMemo((): {
      text: string;
      title: string;
      className: string;
    } | null => {
      if (
        !status.grammarEnabled
      ) {
        return null;
      }

      if (
        status.grammarStarting
      ) {
        return {
          text:
            t(
              'grammarStatusBarStarting'
            ),

          title:
            status.grammarMessage ||
            t(
              'grammarStatusBarStartingTitle'
            ),

          className:
            'starting'
        };
      }

      if (
        status.grammarReady
      ) {
        return {
          text:
            t(
              'grammarStatusBarReady'
            ),

          title:
            status.grammarMessage ||
            t(
              'grammarStatusBarReadyTitle'
            ),

          className:
            'ready'
        };
      }

      return {
        text:
          t(
            'grammarStatusBarError'
          ),

        title:
          status.grammarMessage ||
          t(
            'grammarStatusBarErrorTitle'
          ),

        className:
          'error'
      };
    }, [status.grammarEnabled, status.grammarMessage, status.grammarReady, status.grammarStarting, t]);

  const positionText =
    screenplayPosition
      ? getScreenplayPositionText(
          screenplayPosition,
          lang === 'en'
            ? 'en'
            : 'fr'
        )
      : '';

  return (
    <div
      className="status"
      role="status"
      aria-live="polite"
    >
      <div className="status-left">
        <span
          id="stats"
          className="status-stats"
        >
          {statisticsText}
        </span>

        {positionText && (
          <>
            <span
              className="status-bar-divider"
              aria-hidden="true"
            >
              ·
            </span>

            <span
              className="screenplay-status-position"
              title={positionText}
            >
              {positionText}
            </span>
          </>
        )}

        <span
          className="status-bar-divider"
          aria-hidden="true"
        >
          ·
        </span>

        {(activeType === 'chapter' || activeType === 'scene') && (
          <>
            <button
              type="button"
              id="zoomStatus"
              title={lang === 'en' ? 'Page zoom (click: 100%)' : 'Zoom de la page (clic : 100 %)'}
              onMouseDown={(event) => { event.preventDefault(); }}
              onClick={() => { controller.setZoom(1); }}
              style={{ border: 0, margin: 0, padding: 0, background: 'transparent', boxShadow: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
            >
              {Math.round(controller.zoom() * 100)}{lang === 'en' ? '%' : ' %'}
            </button>

            <span className="status-bar-divider" aria-hidden="true">
              {'\u00b7'}
            </span>
          </>
        )}

        <span
          id="saveStatus"
          className={`save-status ${saveStatusClassName}`}
        >
          {saveStatusText}
        </span>

        {grammarStatus && (
          <>
            <span
              className="status-bar-divider"
              aria-hidden="true"
            >
              ·
            </span>

            <button
              type="button"
              className={`grammar-status ${grammarStatus.className}`}
              title={
                grammarStatus.title
              }
              onClick={() => {
                onOpenGrammarSetup?.();
              }}
              style={{
                border: 0,
                padding: 0,
                background:
                  'transparent',
                color:
                  'inherit',
                font:
                  'inherit',
                cursor:
                  onOpenGrammarSetup
                    ? 'pointer'
                    : 'default'
              }}
            >
              {grammarStatus.text}
            </button>
          </>
        )}
      </div>

      {controller.prefs().showMusicPlayer !== false && <MemoMusicPlayer />}
    </div>
  );
}
