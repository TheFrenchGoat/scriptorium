// src/renderer/components/editor/ScreenplayElementEditor.tsx
//
// Éditeur d’un paragraphe de scénario.
//
// Le contentEditable est volontairement non contrôlé par React.
// React ne réinjecte donc jamais element.html pendant la saisie, ce qui
// empêche le curseur de revenir au début après chaque caractère.
//
// Surlignage World Building (version 2e-1) :
// - pendant la saisie, il est lancé après une courte pause (pas à chaque touche) ;
// - quand le paragraphe n'a pas le focus, il est relancé si le texte ou les
//   fiches changent (nom, alias, couleur, catégorie) ;
// - à la sortie du paragraphe, il est appliqué APRÈS le nettoyage du texte
//   (sinon les répliques de personnage perdraient leur couleur).
// Le surlignage d'un paragraphe sans focus n'est pas renvoyé au document :
// cela évite de modifier le scénario à sa simple ouverture.
//
// Panneau des fiches (étape 3c) :
// - un clic simple sur une mention ouvre la fiche dans le panneau latéral ;
// - rien ne s'ouvre pendant une sélection de texte ;
// - un Ctrl+clic (Cmd+clic) envoie l'événement WB_OPEN_TAB_EVENT, que le
//   contrôleur de l'éditeur écoute pour ouvrir la fiche dans un onglet.

import { wbLinksEnabled } from '../../lib/wb-links';
import { applyAutoReplaceBeforeCaret, isAutoReplaceTrigger } from '../../lib/auto-replace';
import { applyTypingFix } from '../../lib/typo-typing';
import { getLanguage } from '../../i18n';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';

import {
  escapeScreenplayHtml,
  getNextScreenplayTypeAfterEnter,
  normalizeCharacterCue,
  normalizeParenthetical,
  normalizeTransition,
  screenplayHtmlToPlainText
} from '../../lib/screenplay';

import {
  highlightWorldBuilding
} from '../../lib/highlight';

import type {
  WbRegistry
} from '../../lib/wb-registry';

import { openWbPanel } from '../../lib/wb-panel';

import {
  WB_OPEN_TAB_EVENT,
  type WbOpenTabEventDetail
} from '../../lib/wb-events';

import type {
  ProjectData,
  ScreenplayConventionLanguage,
  ScreenplayElement,
  ScreenplayElementType
} from '../../../shared/types';

/** Pause après la dernière frappe avant de surligner. */
const HIGHLIGHT_DELAY_MS =
  300;

export interface ScreenplayElementEditorProps {
  element: ScreenplayElement;
  conventionLanguage: ScreenplayConventionLanguage;
  enableShotElement: boolean;
  active: boolean;

  /** Données du projet (fiches). Sans elles, pas de surlignage. */
  projectData?: ProjectData;

  /** Registre des couleurs et catégories. Sans lui, pas de surlignage. */
  wbRegistry?: WbRegistry;

  /** Change dès qu'une fiche change (nom, alias, couleur, catégorie). */
  worldSignature?: string;

  /** Remplacements automatiques du livre (réglages bruts). */
  autoReplace?: unknown;

  onFocus: () => void;

  onChangeHtml: (
    elementId: string,
    html: string,
    options?: { newStep?: boolean }
  ) => void;

  onChangeType: (
    elementId: string,
    type: ScreenplayElementType
  ) => void;

  onInsertAfter: (
    elementId: string,
    type: ScreenplayElementType,
    html: string
  ) => void;

  onDelete: (
    elementId: string
  ) => void;
}

/** Paragraphes où s'appliquent les remplacements automatiques (texte libre). */
const AUTO_REPLACE_TYPES: ReadonlySet<ScreenplayElementType> = new Set<ScreenplayElementType>([
  'action',
  'dialogue',
  'parenthetical'
]);

const TAB_ORDER: readonly ScreenplayElementType[] = [
  'action',
  'character',
  'parenthetical',
  'dialogue',
  'transition',
  'shot'
] as const;

function getAvailableTypes(
  enableShotElement: boolean
): ScreenplayElementType[] {
  return TAB_ORDER.filter(
    (type) =>
      type !== 'shot' ||
      enableShotElement
  );
}

function cycleType(
  currentType: ScreenplayElementType,
  direction: 1 | -1,
  availableTypes: ScreenplayElementType[]
): ScreenplayElementType {
  if (availableTypes.length === 0) {
    return 'action';
  }

  const currentIndex =
    availableTypes.indexOf(
      currentType
    );

  if (currentIndex < 0) {
    return availableTypes[0];
  }

  const nextIndex =
    (
      currentIndex +
      direction +
      availableTypes.length
    ) %
    availableTypes.length;

  return availableTypes[nextIndex];
}

function getRangeInsideEditor(
  editor: HTMLElement
): Range | null {
  const selection =
    window.getSelection();

  if (
    !selection ||
    selection.rangeCount === 0
  ) {
    return null;
  }

  const range =
    selection.getRangeAt(0);

  if (
    !editor.contains(
      range.startContainer
    ) ||
    !editor.contains(
      range.endContainer
    )
  ) {
    return null;
  }

  return range;
}

function fragmentToHtml(
  fragment: DocumentFragment
): string {
  const container =
    document.createElement('div');

  container.appendChild(
    fragment.cloneNode(true)
  );

  return container.innerHTML;
}

function normalizeEmptyHtml(
  html: string
): string {
  const plainText =
    screenplayHtmlToPlainText(html);

  if (!plainText) {
    return '';
  }

  return html;
}

function normalizeElementHtml(
  type: ScreenplayElementType,
  html: string
): string {
  const plainText =
    screenplayHtmlToPlainText(html);

  switch (type) {
    case 'character':
      return escapeScreenplayHtml(
        normalizeCharacterCue(
          plainText
        )
      );

    case 'parenthetical':
      return escapeScreenplayHtml(
        normalizeParenthetical(
          plainText
        )
      );

    case 'transition':
      return escapeScreenplayHtml(
        normalizeTransition(
          plainText
        )
      );

    case 'action':
    case 'dialogue':
    case 'shot':
    default:
      return normalizeEmptyHtml(
        html
      );
  }
}

function isRangeAtStart(
  editor: HTMLElement,
  range: Range
): boolean {
  const beforeRange =
    document.createRange();

  beforeRange.selectNodeContents(
    editor
  );

  beforeRange.setEnd(
    range.startContainer,
    range.startOffset
  );

  return (
    beforeRange
      .toString()
      .replace(/\u200b/g, '')
      .length === 0
  );
}

function getPlaceholder(
  type: ScreenplayElementType,
  language: ScreenplayConventionLanguage
): string {
  if (language === 'en') {
    switch (type) {
      case 'action':
        return 'Describe the action…';

      case 'character':
        return 'CHARACTER';

      case 'parenthetical':
        return '(parenthetical)';

      case 'dialogue':
        return 'Dialogue…';

      case 'transition':
        return 'CUT TO:';

      case 'shot':
        return 'SHOT / TECHNICAL DIRECTION';
    }
  }

  switch (type) {
    case 'action':
      return "Décrivez l'action…";

    case 'character':
      return 'PERSONNAGE';

    case 'parenthetical':
      return '(indication de jeu)';

    case 'dialogue':
      return 'Dialogue…';

    case 'transition':
      return 'COUPE À :';

    case 'shot':
      return 'PLAN / INDICATION TECHNIQUE';
  }
}

export function ScreenplayElementEditor({
  element,
  conventionLanguage,
  enableShotElement,
  active,
  projectData,
  wbRegistry,
  worldSignature,
  autoReplace,
  onFocus,
  onChangeHtml,
  onChangeType,
  onInsertAfter,
  onDelete
}: ScreenplayElementEditorProps): React.ReactElement {
  const editorRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const focusedRef =
    useRef(false);

  // Vrai pendant une saisie composée (accents morts, emoji…).
  const composingRef =
    useRef(false);

  const highlightTimerRef =
    useRef<number | null>(
      null
    );

  const lastReportedHtmlRef =
    useRef(element.html);

  // Toujours les valeurs les plus récentes, même dans une minuterie.
  const projectDataRef =
    useRef(projectData);

  const registryRef =
    useRef(wbRegistry);

  projectDataRef.current =
    projectData;

  registryRef.current =
    wbRegistry;

  // Remplacements automatiques du livre (toujours la version la plus récente).
  const autoReplaceRef =
    useRef(autoReplace);

  autoReplaceRef.current =
    autoReplace;

  const availableTypes =
    useMemo(
      () =>
        getAvailableTypes(
          enableShotElement
        ),
      [enableShotElement]
    );

  /** Surligne le paragraphe. Retourne true si son contenu a changé. */
  const applyHighlight =
    useCallback(
      (
        editor: HTMLElement
      ): boolean => {
        const data =
          projectDataRef.current;

        const registry =
          registryRef.current;

        if (
          !data ||
          !registry
        ) {
          return false;
        }

        try {
          return highlightWorldBuilding(
            editor,
            data,
            registry
          );
        } catch (error) {
          console.error(
            'Scénario : surlignage impossible.',
            error
          );

          return false;
        }
      },
      []
    );

  const cancelHighlightTimer =
    useCallback((): void => {
      if (
        highlightTimerRef.current !==
        null
      ) {
        window.clearTimeout(
          highlightTimerRef.current
        );

        highlightTimerRef.current =
          null;
      }
    }, []);

  /*
   * Synchronisation impérative du HTML.
   *
   * Le DOM n’est jamais remplacé pendant que l’utilisateur écrit. C’est ce
   * qui évite la perte de sélection et le retour du curseur au début.
   */
  useLayoutEffect(() => {
    const editor =
      editorRef.current;

    if (
      !editor ||
      focusedRef.current
    ) {
      return;
    }

    if (
      editor.innerHTML !==
      element.html
    ) {
      editor.innerHTML =
        element.html;
    }

    lastReportedHtmlRef.current =
      element.html;
  }, [element.html, element.id]);

  /*
   * Surlignage d'un paragraphe qui n'a pas le focus : à l'ouverture, quand
   * son texte change de l'extérieur, ou quand une fiche change.
   * Doit rester déclaré APRÈS la synchronisation ci-dessus.
   */
  useLayoutEffect(() => {
    const editor =
      editorRef.current;

    if (
      !editor ||
      focusedRef.current
    ) {
      return;
    }

    applyHighlight(
      editor
    );
  }, [applyHighlight, element.html, element.id, worldSignature, wbRegistry, projectData]);

  // Nettoyage de la minuterie quand le paragraphe disparaît.
  useEffect(() => {
    return () => {
      cancelHighlightTimer();
    };
  }, [cancelHighlightTimer]);

  const reportHtml =
    useCallback(
      (html: string): void => {
        if (
          html ===
          lastReportedHtmlRef.current
        ) {
          return;
        }

        lastReportedHtmlRef.current =
          html;

        onChangeHtml(
          element.id,
          html
        );
      },
      [element.id, onChangeHtml]
    );

  // Version la plus récente de reportHtml, utilisée par la minuterie.
  const reportHtmlRef =
    useRef(reportHtml);

  reportHtmlRef.current =
    reportHtml;

  /** Surlignage différé pendant la saisie. */
  const scheduleHighlight =
    useCallback((): void => {
      cancelHighlightTimer();

      highlightTimerRef.current =
        window.setTimeout(() => {
          highlightTimerRef.current =
            null;

          const editor =
            editorRef.current;

          if (
            !editor ||
            focusedRef.current ||
            composingRef.current
          ) {

            return;
          }

          if (
            applyHighlight(
              editor
            )
          ) {
            reportHtmlRef.current(
              editor.innerHTML
            );
          }
        }, HIGHLIGHT_DELAY_MS);
    }, [applyHighlight, cancelHighlightTimer]);

  const commitCurrentContent =
    useCallback((): void => {
      const editor =
        editorRef.current;

      if (!editor) {
        return;
      }

      cancelHighlightTimer();

      const normalizedHtml =
        normalizeElementHtml(
          element.type,
          editor.innerHTML
        );

      if (
        editor.innerHTML !==
        normalizedHtml
      ) {
        editor.innerHTML =
          normalizedHtml;
      }

      // Surlignage APRÈS le nettoyage, puis envoi du résultat final.
      applyHighlight(
        editor
      );

      reportHtml(
        editor.innerHTML
      );
    }, [applyHighlight, cancelHighlightTimer, element.type, reportHtml]);

  const changeType =
    useCallback(
      (
        nextType: ScreenplayElementType
      ): void => {
        if (
          nextType === element.type
        ) {
          return;
        }

        commitCurrentContent();

        onChangeType(
          element.id,
          nextType
        );
      },
      [commitCurrentContent, element.id, element.type, onChangeType]
    );

  const splitAtSelection =
    useCallback(
      (
        range: Range
      ): {
        beforeHtml: string;
        afterHtml: string;
      } => {
        const editor =
          editorRef.current;

        if (!editor) {
          return {
            beforeHtml: '',
            afterHtml: ''
          };
        }

        const beforeRange =
          document.createRange();

        beforeRange.selectNodeContents(
          editor
        );

        beforeRange.setEnd(
          range.startContainer,
          range.startOffset
        );

        const afterRange =
          document.createRange();

        afterRange.selectNodeContents(
          editor
        );

        afterRange.setStart(
          range.endContainer,
          range.endOffset
        );

        return {
          beforeHtml:
            normalizeEmptyHtml(
              fragmentToHtml(
                beforeRange.cloneContents()
              )
            ),

          afterHtml:
            normalizeEmptyHtml(
              fragmentToHtml(
                afterRange.cloneContents()
              )
            )
        };
      },
      []
    );

  const handleEnter =
    useCallback((): void => {
      const editor =
        editorRef.current;

      if (!editor) {
        return;
      }

      const range =
        getRangeInsideEditor(
          editor
        );

      if (!range) {
        return;
      }

      cancelHighlightTimer();

      const {
        beforeHtml,
        afterHtml
      } = splitAtSelection(
        range
      );

      // Un nom coupé en deux par Entrée perd sa mention : le surlignage
      // nettoie les morceaux invalides.
      editor.innerHTML =
        normalizeElementHtml(
          element.type,
          beforeHtml
        );

      applyHighlight(
        editor
      );

      const finalBefore =
        editor.innerHTML;

      lastReportedHtmlRef.current =
        finalBefore;

      onChangeHtml(
        element.id,
        finalBefore
      );

      const nextType =
        screenplayHtmlToPlainText(
          afterHtml
        )
          ? element.type
          : getNextScreenplayTypeAfterEnter(
              element.type
            );

      onInsertAfter(
        element.id,
        nextType,
        normalizeElementHtml(
          nextType,
          afterHtml
        )
      );
    }, [applyHighlight, cancelHighlightTimer, element.id, element.type, onChangeHtml, onInsertAfter, splitAtSelection]);

  const handlePaste =
    useCallback(
      (
        event:
          React.ClipboardEvent<HTMLDivElement>
      ): void => {
        event.preventDefault();

        const plainText =
          event.clipboardData.getData(
            'text/plain'
          );

        document.execCommand(
          'insertText',
          false,
          plainText
        );

        const editor =
          editorRef.current;

        if (editor) {
          reportHtml(
            editor.innerHTML
          );

          scheduleHighlight();
        }
      },
      [reportHtml, scheduleHighlight]
    );

  /**
   * Clic sur une mention.
   *
   * - Clic simple : la fiche s'ouvre dans le panneau latéral, et le curseur
   *   se place normalement (pas de preventDefault). Rien ne s'ouvre pendant
   *   une sélection de texte.
   * - Ctrl+clic (Cmd+clic) : demande l'ouverture de la fiche dans un onglet
   *   via l'événement WB_OPEN_TAB_EVENT.
   */
  const handleClick =
    useCallback(
      (
        event:
          React.MouseEvent<HTMLDivElement>
      ): void => {
        const target =
          event.target as HTMLElement;

        const mention =
          target.closest<HTMLElement>(
            '.wb-mention'
          );

        if (!mention || !wbLinksEnabled()) {
          return;
        }

        const itemId =
          mention.dataset.wbKey;

        const data =
          projectDataRef.current;

        const itemExists =
          Boolean(
            itemId &&
            data &&
            data.world[itemId]
          );

        const withModifier =
          event.ctrlKey ||
          event.metaKey;

        if (withModifier) {
          event.preventDefault();
          event.stopPropagation();

          if (
            !itemId ||
            !itemExists
          ) {
            return;
          }

          window.dispatchEvent(
            new CustomEvent<WbOpenTabEventDetail>(
              WB_OPEN_TAB_EVENT,
              {
                detail: {
                  itemId
                }
              }
            )
          );

          return;
        }

        // Pas d'ouverture pendant une sélection de texte.
        const selection =
          window.getSelection();

        if (
          selection &&
          !selection.isCollapsed
        ) {
          return;
        }

        if (
          !itemId ||
          !itemExists
        ) {
          return;
        }

        openWbPanel(
          itemId
        );
      },
      []
    );

  const rootClassName = [
    'screenplay-element',
    `screenplay-element-${element.type}`,
    active
      ? 'active'
      : ''
  ].filter(Boolean).join(' ');

  return (
    <div
      className={rootClassName}
      data-screenplay-element-type={
        element.type
      }
    >
      <span
        className="screenplay-element-type-indicator"
        aria-hidden="true"
      />

      <div
        ref={editorRef}
        className="screenplay-element-content"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        tabIndex={0}
        data-screenplay-element-id={
          element.id
        }
        data-placeholder={getPlaceholder(
          element.type,
          conventionLanguage
        )}
        onFocus={() => {
          focusedRef.current = true;
          onFocus();
        }}
        onBlur={() => {
          focusedRef.current = false;
          composingRef.current = false;
          commitCurrentContent();
        }}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={() => {
          composingRef.current = false;
          scheduleHighlight();
        }}
        onInput={(event) => {
          reportHtml(
            event.currentTarget
              .innerHTML
          );

          if (
            !composingRef.current
          ) {
            scheduleHighlight();
          }
        }}
        onPaste={handlePaste}
        onClick={handleClick}
        onKeyDown={(event) => {
          // Remplacement automatique AVANT l'insertion de la touche (et avant la coupe par Entrée).
          if (
            AUTO_REPLACE_TYPES.has(element.type) &&
            !composingRef.current &&
            isAutoReplaceTrigger(event.nativeEvent)
          ) {
            const editor =
              editorRef.current;

            if (
              editor &&
              applyAutoReplaceBeforeCaret(
                editor,
                autoReplaceRef.current
              )
            ) {
              // Étape d'annulation à part : Ctrl+Z remet le mot tapé.
              lastReportedHtmlRef.current =
                editor.innerHTML;

              onChangeHtml(
                element.id,
                editor.innerHTML,
                { newStep: true }
              );
            }
          }

          // Typographie pendant la frappe (lot E2, reglage du livre) : la touche est
          // ecrite sous sa forme typographique. Le texte tel qu'il a ete tape est
          // d'abord transmis, puis la correction devient une etape d'annulation a part :
          // Ctrl+Z juste apres remet ce qui a ete tape (comme dans un chapitre).
          if (
            AUTO_REPLACE_TYPES.has(element.type) &&
            !composingRef.current
          ) {
            const editor = editorRef.current;
            const data: unknown = projectDataRef.current;
            const typography: unknown =
              data && typeof data === 'object' ? Reflect.get(data, 'typography') : undefined;
            // Langue : reglage du livre, sinon langue de l'interface (comme le controleur).
            const typingLanguage = (): 'fr' | 'en' => {
              const own: unknown =
                typography && typeof typography === 'object' ? Reflect.get(typography, 'language') : undefined;
              if (own === 'fr' || own === 'en') return own;
              return String(getLanguage()) === 'en' ? 'en' : 'fr';
            };
            let typed: ReturnType<typeof applyTypingFix> = null;
            if (editor) {
              try {
                typed = applyTypingFix(editor, event.nativeEvent, typography, typingLanguage);
              } catch (error) {
  console.error('[typo-typing]', error);
  typed = null;
              }
            }
            if (editor && typed) {
              event.preventDefault();
              const fixedHtml = editor.innerHTML;
let typedHtml = '';
const target: unknown = typed.node;
              const end = typed.start + typed.replacement.length;
              if (target instanceof Text && target.data.slice(typed.start, end) === typed.replacement) {
  target.replaceData(typed.start, typed.replacement.length, typed.original);
                typedHtml = editor.innerHTML;
  target.replaceData(typed.start, typed.original.length, typed.replacement);
  window.getSelection()?.collapse(target, end);
}
              if (typedHtml !== '' && typedHtml !== lastReportedHtmlRef.current) {
                lastReportedHtmlRef.current = typedHtml;
  onChangeHtml(element.id, typedHtml);
              }
              lastReportedHtmlRef.current = fixedHtml;
              onChangeHtml(element.id, fixedHtml, { newStep: true });
scheduleHighlight();
              return;
            }
          }

          if (
            event.key === 'Tab'
          ) {
            event.preventDefault();

            const direction:
              | 1
              | -1 =
              event.shiftKey
                ? -1
                : 1;

            changeType(
              cycleType(
                element.type,
                direction,
                availableTypes
              )
            );

            return;
          }

          if (
            event.key === 'Enter' &&
            !event.shiftKey
          ) {
            event.preventDefault();
            handleEnter();
            return;
          }

          if (
            event.key ===
              'Backspace' ||
            event.key === 'Delete'
          ) {
            const editor =
              editorRef.current;

            if (!editor) {
              return;
            }

            const range =
              getRangeInsideEditor(
                editor
              );

            if (!range) {
              return;
            }

            const empty =
              screenplayHtmlToPlainText(
                editor.innerHTML
              ).length === 0;

            if (
              empty &&
              range.collapsed &&
              isRangeAtStart(
                editor,
                range
              )
            ) {
              event.preventDefault();

              onDelete(
                element.id
              );
            }
          }
        }}
      />
    </div>
  );
}
