import { DicoButton } from './DicoPanel';
import { sceneWords } from '../../lib/scene-comments';
// src/renderer/components/editor/Toolbar.tsx
//
// Barre d’outils commune aux romans et aux scénarios.
//
// En mode roman :
// - police ;
// - taille ;
// - gras, italique, souligné ;
// - couleur ;
// - caractères spéciaux ;
// - alignement.
//
// En mode scénario :
// - type du paragraphe actif ;
// - gras, italique, souligné ;
// - couleur ;
// - caractères spéciaux.
//
// Les réglages de police, de taille et d’alignement sont volontairement
// masqués en mode scénario afin de préserver sa mise en page normalisée.
//
// La commande de couleur (bouton A + panneau ▾) est dans TextColorControl.
// Chaque couleur appliquée est marquée data-user-color : le nettoyage des
// couleurs parasites de Chromium ne la retire donc jamais.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import {
  getAvailableScreenplayElementTypes,
  getScreenplayElementLabel
} from '../../lib/screenplay';
import { USER_COLOR_ATTRIBUTE, isInsideWorldBuildingMention, removeTextColorFromSelection, stripAutomaticTextColors } from '../../lib/text-color';
import { Dropdown, DropdownItem } from '../common/Dropdown';
import { Icon } from '../common/Icon';
import { toolbarLayout, type ToolbarItem, type ToolbarItemId } from '../../lib/toolbar-layout';
import { ToolbarMenu, type ToolbarMenuPlace } from './ToolbarMenu';
import { TextColorControl } from './TextColorControl';
import { SCREENPLAY_HISTORY_EVENT } from './ScreenplayEditor';
import {
  canRedoWbHistory,
  canUndoWbHistory,
  isWbHistoryScope,
  performWbHistory,
  useWbHistoryScopeVersion
} from '../../lib/wb-history';
import { useEditorStatus } from './editor-status';
import { shallowEqual } from './typing-helpers';
import { EXPORT_SETTINGS_EVENT } from '../../lib/drop-cap';
import { useScreenplayHistoryState } from '../../lib/screenplay-history-state';
import type { EditorController } from './useEditorController';
import type {
  ScreenplayElementType,
  ScreenplayParagraphType
} from '../../../shared/types';
import { type SelectionFormatting } from './toolbar-selection';
import {
  DEFAULT_FONT,
  DEFAULT_FONT_SIZE,
  getNovelEditor,
  getWritingRootForRange,
  getCurrentWritingRoot,
  rangeBelongsToRoot,
  getActiveScreenplayElement,
  isSceneHeadingFocused,
  clampFontSize,
  applyInlineStyleToSelection,
  getSelectionFormatting,
  FONTS,
  type FontChoice
} from './toolbar-selection';

export interface ToolbarProps {
  controller: EditorController;
  onOpenGlobalSearch: () => void;
  onOpenReplace: () => void;
  /** Reçoit l'emplacement où Timer affiche le bouton Session. */
  sessionSlotRef?: (node: HTMLDivElement | null) => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  /** Panneau Notes (romans seulement) : sans onToggleNotes, le bouton est cache. */
  notesOpen?: boolean;
  notesHasContent?: boolean;
  onToggleNotes?: () => void;
  draftsOpen?: boolean;
  onToggleDrafts?: () => void;
  repetitionsOpen?: boolean;
  onToggleRepetitions?: () => void;
  /** Ouvre les parametres, onglet Barre d'outils. */
  onCustomize?: () => void;
}

/** Bloc auquel appartient un element de la barre (voir data-item dans les reperes). */
function itemAt(bar: HTMLElement, host: HTMLElement): ToolbarItemId | null {
  let current: ToolbarItemId | null = null;
  for (const child of Array.from(bar.children)) {
    const mark = (child as HTMLElement).dataset.item;
    if (mark) current = mark as ToolbarItemId;
    else if (child.matches('.toolbar-separator, .toolbar-spacer')) current = null;
    if (child === host) return mark ? null : current;
  }
  return null;
}

const SPECIAL_CHARACTERS = [
  'À', 'Â', 'Ä', 'Ç', 'É', 'È', 'Ê', 'Ë', 'Î', 'Ï', 'Ô', 'Ö', 'Ù', 'Û', 'Ü',
  'Ÿ', 'Æ', 'Œ', 'à', 'â', 'ä', 'ç', 'é', 'è', 'ê', 'ë', 'î', 'ï', 'ô', 'ö',
  'ù', 'û', 'ü', 'ÿ', 'æ', 'œ', '«', '»', '—', '…', '’', '“', '”'
];

// ---------------------------------------------------------------------------
// ICÔNES
// ---------------------------------------------------------------------------

function AlignIcon({ path }: { path: string }): React.ReactElement {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none">
      <path d={path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const ALIGN_LEFT_PATH = 'M2 3.5H16M2 7.2H11.5M2 10.8H16M2 14.5H10';
const ALIGN_CENTER_PATH = 'M2 3.5H16M4.5 7.2H13.5M2 10.8H16M5 14.5H13';
const ALIGN_RIGHT_PATH = 'M2 3.5H16M6.5 7.2H16M2 10.8H16M8 14.5H16';
const ALIGN_JUSTIFY_PATH = 'M2 3.5H16M2 7.2H16M2 10.8H16M2 14.5H16';

// ---------------------------------------------------------------------------
// COMPOSANT
// ---------------------------------------------------------------------------

/** Interrupteur « Lettrine » : le menu reste ouvert pour voir le resultat. */
function DropCapItem({ controller }: { controller: EditorController }): React.ReactElement {
  const { t } = useI18n();
  const [enabled, setEnabled] = useState(() => controller.getExportSettings().content.dropCaps);

  useEffect(() => {
    const read = (): void => setEnabled(controller.getExportSettings().content.dropCaps);
    read();
    window.addEventListener(EXPORT_SETTINGS_EVENT, read);
    return () => window.removeEventListener(EXPORT_SETTINGS_EVENT, read);
  }, [controller]);

  const toggle = (): void => {
    const settings = controller.getExportSettings();
    void controller
      .saveExportSettings({
 ...settings,
        content: { ...settings.content, dropCaps: !settings.content.dropCaps }
      })
      .catch((error: unknown) => console.error(error));
  };

  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={enabled}
      className="dropcap-toggle"
      title={t('dropCapsHint')}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
 event.stopPropagation();
 toggle();
      }}
    >
      <span className="dropcap-toggle-box" aria-hidden="true">
        {enabled && <Icon name="check" size={12} />}
      </span>
      {t('dropCaps')}
    </button>
  );
}

export function Toolbar({
  controller,
  onOpenGlobalSearch,
  onOpenReplace,
  sessionSlotRef,
  focusMode = false,
  notesOpen = false,
  notesHasContent = false,
  onToggleNotes,
  draftsOpen,
  onToggleDrafts,
  repetitionsOpen = false,
  onToggleRepetitions,
  onToggleFocusMode,
  onCustomize
}: ToolbarProps): React.ReactElement {
  const { t, lang } = useI18n();
  const status = useEditorStatus(controller.status);
  const [menu, setMenu] = useState<ToolbarMenuPlace | null>(null);
  const closeMenu = useCallback((): void => setMenu(null), []);
  const screenplayHistory = useScreenplayHistoryState();

  // World Building : les boutons annuler / rétablir suivent la zone active.
  useWbHistoryScopeVersion();
  const wbScope = isWbHistoryScope();

  const data = controller.data();
  const screenplay = data.screenplay;
  const activeTab = controller.activeTab();

  const isScreenplayMode =
    controller.isScreenplayProject() &&
    controller.activeType() === 'scene' &&
    Boolean(screenplay);

  const screenplayLanguage =
    screenplay?.settings.conventionLanguage ?? (lang === 'en' ? 'en' : 'fr');

  const availableScreenplayTypes = useMemo(
    () =>
      screenplay ? getAvailableScreenplayElementTypes(screenplay.settings) : [],
    [screenplay]
  );

  const savedRangeRef = useRef<Range | null>(null);
  const activeScreenplayElementIdRef = useRef<string | null>(null);

  /**
   * Couleur choisie avec un simple curseur (sans sélection) : Chromium crée
   * l’élément coloré lui-même pendant la frappe. Le nettoyage le reconnaît
   * grâce à cette couleur et le marque comme choix de l’utilisateur.
   */
  const pendingUserColorRef = useRef<string | null>(null);

  const [activeScreenplayParagraphType, setActiveScreenplayParagraphType] =
    useState<ScreenplayParagraphType>('action');

  const [formatting, setFormatting] = useState<SelectionFormatting>({
    fontFamily: DEFAULT_FONT,
    fontSize: DEFAULT_FONT_SIZE,
    fontMixed: false,
    sizeMixed: false,
    bold: false,
    italic: false,
    underline: false,
    superscript: false,
    align: 'left'
  });

  const [sizeDraft, setSizeDraft] = useState(String(DEFAULT_FONT_SIZE));

  // -----------------------------------------------------------------------
  // SÉLECTION
  // -----------------------------------------------------------------------

  const refreshScreenplayElement = useCallback((): void => {
    if (!isScreenplayMode) {
      activeScreenplayElementIdRef.current = null;
      return;
    }

    if (isSceneHeadingFocused()) {
      activeScreenplayElementIdRef.current = null;
      setActiveScreenplayParagraphType('scene-heading');
      return;
    }

    const active = getActiveScreenplayElement();

    if (!active) {
      return;
    }

    activeScreenplayElementIdRef.current = active.id;
    setActiveScreenplayParagraphType(active.type);
  }, [isScreenplayMode]);

  const rememberCurrentSelection = useCallback((): void => {
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);

    if (!getWritingRootForRange(range)) {
      return;
    }

    savedRangeRef.current = range.cloneRange();
    refreshScreenplayElement();
  }, [refreshScreenplayElement]);

  const restoreSavedSelection = useCallback((): boolean => {
    const range = savedRangeRef.current;

    if (
      !range ||
      !range.startContainer.isConnected ||
      !range.endContainer.isConnected
    ) {
      return false;
    }

    const root = getWritingRootForRange(range);
    const selection = window.getSelection();

    if (!root || !selection) {
      return false;
    }

    root.focus({ preventScroll: true });
    selection.removeAllRanges();
    selection.addRange(range);

    return true;
  }, []);

  const refreshFormatting = useCallback((): void => {
    const root = getCurrentWritingRoot();

    if (!root) {
      return;
    }

    const next = getSelectionFormatting(root);

    if (!next) {
      return;
    }

    // Pas de nouvel affichage si le format n'a pas changé (étape 4d).
    setFormatting((previous) => (shallowEqual(previous, next) ? previous : next));

    if (!isScreenplayMode) {
      setSizeDraft(
        next.sizeMixed || next.fontSize === null ? '' : String(next.fontSize)
      );
    }
  }, [isScreenplayMode]);

  const scheduleRefresh = useCallback((): void => {
    window.setTimeout(() => {
      rememberCurrentSelection();
      refreshFormatting();
    }, 0);
  }, [refreshFormatting, rememberCurrentSelection]);

  useEffect(() => {
    const update = (): void => {
      rememberCurrentSelection();
      refreshFormatting();
      refreshScreenplayElement();
    };

    /*
     * Frappe et déplacement du curseur (étape 4d) : une seule vérification
     * par image. Les clics et le retour dans le texte restent immédiats.
     */
    let frame: number | null = null;

    const scheduleUpdate = (): void => {
      if (frame !== null) {
        return;
      }

      frame = window.requestAnimationFrame(() => {
        frame = null;
        update();
      });
    };

    document.addEventListener('selectionchange', scheduleUpdate);
    document.addEventListener('focusin', update, true);
    document.addEventListener('keyup', scheduleUpdate, true);
    document.addEventListener('mouseup', update, true);

    return () => {
      document.removeEventListener('selectionchange', scheduleUpdate);
      document.removeEventListener('focusin', update, true);
      document.removeEventListener('keyup', scheduleUpdate, true);
      document.removeEventListener('mouseup', update, true);

      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
    };
  }, [refreshFormatting, refreshScreenplayElement, rememberCurrentSelection]);

  /**
   * Retire les couleurs parasites ajoutées par Chromium (couleur du thème ou
   * d’une mention recopiée sur du texte ordinaire). Les couleurs choisies par
   * l’utilisateur (data-user-color) ne sont jamais touchées. Exécuté à
   * l’ouverture du chapitre puis après chaque pause de frappe ; seuls des
   * attributs sont modifiés, le curseur ne bouge pas.
   */
  useEffect(() => {
    pendingUserColorRef.current = null;

    if (isScreenplayMode) {
      return;
    }

    let timer: number | null = null;

    const clean = (): void => {
      timer = null;
      const editor = getNovelEditor();

      if (editor) {
        stripAutomaticTextColors(editor, {
          adoptColor: pendingUserColorRef.current
        });
      }
    };

    const schedule = (delay: number): void => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }

      timer = window.setTimeout(clean, delay);
    };

    const onInput = (event: Event): void => {
      const target = event.target;

      if (target instanceof HTMLElement && target.id === 'editor') {
        schedule(150);
      }
    };

    document.addEventListener('input', onInput, true);
    schedule(50);

    return () => {
      document.removeEventListener('input', onInput, true);

      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [activeTab, isScreenplayMode]);

  /**
   * Signale au contentEditable de scénario qu’une modification directe du DOM
   * vient d’être réalisée.
   */
  const notifyScreenplayInput = useCallback(
    (root: HTMLElement | null): void => {
      if (!isScreenplayMode || !root) {
        return;
      }

      root.dispatchEvent(new Event('input', { bubbles: true }));
      controller.updateStats();
    },
    [controller, isScreenplayMode]
  );

  const finalizeCustomFormatting = useCallback(
    (root?: HTMLElement | null): void => {
      if (isScreenplayMode) {
        notifyScreenplayInput(root ?? getCurrentWritingRoot());
      } else {
        controller.handleInput();
      }

      rememberCurrentSelection();
      refreshFormatting();
      document.dispatchEvent(new Event('selectionchange'));
    },
    [controller, isScreenplayMode, notifyScreenplayInput, refreshFormatting, rememberCurrentSelection]
  );

  const runCommand = useCallback(
    (command: string, value?: string): void => {
      restoreSavedSelection();

      const root = getCurrentWritingRoot();

      controller.format(command, value);

      if (isScreenplayMode) {
        notifyScreenplayInput(root);
      }

      scheduleRefresh();
    },
    [controller, isScreenplayMode, notifyScreenplayInput, restoreSavedSelection, scheduleRefresh]
  );

  // -----------------------------------------------------------------------
  // POLICE ET TAILLE — ROMAN UNIQUEMENT
  // -----------------------------------------------------------------------

  const applyFontFamily = useCallback(
    (font: FontChoice): void => {
      restoreSavedSelection();

      const editor = getNovelEditor();
      const selection = window.getSelection();

      if (!editor || !selection || selection.rangeCount === 0) {
        return;
      }

      const range = selection.getRangeAt(0);

      if (!rangeBelongsToRoot(range, editor)) {
        return;
      }

      if (range.collapsed) {
        controller.setFontFamily(font.css);
        scheduleRefresh();
        return;
      }

      if (applyInlineStyleToSelection(editor, { fontFamily: font.css })) {
        finalizeCustomFormatting(editor);
      }
    },
    [controller, finalizeCustomFormatting, restoreSavedSelection, scheduleRefresh]
  );

  const applyFontSize = useCallback(
    (requestedSize: number): void => {
      if (!Number.isFinite(requestedSize)) {
        return;
      }

      const size = clampFontSize(Math.round(requestedSize));

      setSizeDraft(String(size));
      restoreSavedSelection();

      const editor = getNovelEditor();
      const selection = window.getSelection();

      if (!editor || !selection || selection.rangeCount === 0) {
        return;
      }

      const range = selection.getRangeAt(0);

      if (!rangeBelongsToRoot(range, editor)) {
        return;
      }

      if (range.collapsed) {
        controller.setFontSizePx(size);
        scheduleRefresh();
        return;
      }

      if (applyInlineStyleToSelection(editor, { fontSize: `${size}px` })) {
        finalizeCustomFormatting(editor);
      }
    },
    [controller, finalizeCustomFormatting, restoreSavedSelection, scheduleRefresh]
  );

  const changeFontSize = (amount: number): void => {
    const parsed = Number.parseInt(sizeDraft, 10);
    const current = Number.isFinite(parsed)
      ? parsed
      : formatting.fontSize ?? DEFAULT_FONT_SIZE;

    applyFontSize(current + amount);
  };

  const resetSizeDraft = (): void => {
    setSizeDraft(
      formatting.sizeMixed
        ? ''
        : String(formatting.fontSize ?? DEFAULT_FONT_SIZE)
    );
  };

  const commitSizeDraft = (): void => {
    const parsed = Number.parseInt(sizeDraft, 10);

    if (!Number.isFinite(parsed)) {
      resetSizeDraft();
      return;
    }

    applyFontSize(parsed);
  };

  // -----------------------------------------------------------------------
  // TYPE DE PARAGRAPHE — SCÉNARIO UNIQUEMENT
  // -----------------------------------------------------------------------

  const changeScreenplayElementType = useCallback(
    (type: ScreenplayElementType): void => {
      if (!screenplay || !isScreenplayMode) {
        return;
      }

      restoreSavedSelection();

      const currentElement = getActiveScreenplayElement();
      const elementId =
        currentElement?.id ?? activeScreenplayElementIdRef.current;

      if (!elementId) {
        return;
      }

      let changed = false;

      const nextScreenplay = {
        ...screenplay,
        scenes: screenplay.scenes.map((scene) => {
          const containsElement = scene.elements.some(
            (element) => element.id === elementId
          );

          if (!containsElement) {
            return scene;
          }

          changed = true;

          return {
            ...scene,
            elements: scene.elements.map((element) =>
              element.id === elementId ? { ...element, type } : element
            )
          };
        })
      };

      if (!changed) {
        return;
      }

      controller.updateScreenplay(nextScreenplay);
      setActiveScreenplayParagraphType(type);
      activeScreenplayElementIdRef.current = elementId;

      window.requestAnimationFrame(() => {
        const escapedId =
          typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
            ? CSS.escape(elementId)
            : elementId.replace(/"/g, '\\"');

        const wrapper = document.querySelector<HTMLElement>(
          `[data-screenplay-element-id="${escapedId}"]`
        );

        const editable = wrapper?.matches('.screenplay-element-content')
          ? wrapper
          : wrapper?.querySelector<HTMLElement>('.screenplay-element-content');

        editable?.focus({ preventScroll: true });
        rememberCurrentSelection();
        refreshFormatting();
      });
    },
    [controller, isScreenplayMode, refreshFormatting, rememberCurrentSelection, restoreSavedSelection, screenplay]
  );

  // -----------------------------------------------------------------------
  // COULEUR
  // -----------------------------------------------------------------------

  const applyTextColor = useCallback(
    (color: string): void => {
      restoreSavedSelection();

      const root = getCurrentWritingRoot();
      const selection = window.getSelection();

      if (!root || !selection || selection.rangeCount === 0) {
        return;
      }

      const range = selection.getRangeAt(0);

      if (!rangeBelongsToRoot(range, root)) {
        return;
      }

      const skipWorldBuilding = !isScreenplayMode;

      // Curseur simple : la couleur s’appliquera au texte tapé ensuite.
      if (range.collapsed) {
        if (skipWorldBuilding && isInsideWorldBuildingMention(range.startContainer)) {
          return;
        }

        pendingUserColorRef.current = color;
        controller.format('foreColor', color);

        if (isScreenplayMode) {
          notifyScreenplayInput(root);
        }

        scheduleRefresh();
        return;
      }

      pendingUserColorRef.current = null;

      // On retire d’abord l’ancienne couleur : évite l’empilement de <span>
      // colorés à chaque changement de couleur.
      const removed = removeTextColorFromSelection(root, { skipWorldBuilding });
      const applied = applyInlineStyleToSelection(
        root,
        { color },
        {
          skipWorldBuilding,
          attributes: { [USER_COLOR_ATTRIBUTE]: 'true' }
        }
      );

      if (removed || applied) {
        finalizeCustomFormatting(root);
      }
    },
    [controller, finalizeCustomFormatting, isScreenplayMode, notifyScreenplayInput, restoreSavedSelection, scheduleRefresh]
  );

  /** Rend au texte sélectionné la couleur du thème. */
  const applyAutomaticTextColor = useCallback((): void => {
    pendingUserColorRef.current = null;
    restoreSavedSelection();

    const root = getCurrentWritingRoot();
    const selection = window.getSelection();

    if (!root || !selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);

    if (range.collapsed || !rangeBelongsToRoot(range, root)) {
      return;
    }

    if (
      removeTextColorFromSelection(root, {
        skipWorldBuilding: !isScreenplayMode
      })
    ) {
      finalizeCustomFormatting(root);
    }
  }, [finalizeCustomFormatting, isScreenplayMode, restoreSavedSelection]);

  // -----------------------------------------------------------------------
  // CARACTÈRES SPÉCIAUX
  // -----------------------------------------------------------------------

  const insertSpecialCharacter = useCallback(
    (character: string): void => {
      restoreSavedSelection();
      controller.insertText(character);
      scheduleRefresh();
    },
    [controller, restoreSavedSelection, scheduleRefresh]
  );

  // -----------------------------------------------------------------------
  // RENDU
  // -----------------------------------------------------------------------

  const fontButtonLabel = formatting.fontMixed
    ? 'Mixte'
    : formatting.fontFamily || DEFAULT_FONT;

  const isUnlistedFont =
    !formatting.fontMixed &&
    !!formatting.fontFamily &&
    !FONTS.some((font) => font.label === formatting.fontFamily);

  const screenplayTypeLabel = getScreenplayElementLabel(
    activeScreenplayParagraphType,
    screenplayLanguage
  );

  const isEnglish = lang === 'en';

  const preventFocusLoss = (event: React.MouseEvent): void => {
    event.preventDefault();
  };

  const layout = toolbarLayout(controller.prefs());

  const openMenu = (event: React.MouseEvent<HTMLDivElement>): void => {
    const target = event.target as HTMLElement;
    if (target.closest('input, .dropdown-menu')) return;
    event.preventDefault();
    // Bloc vise : celui dont la zone contient la souris.
    const host = target.closest<HTMLElement>('.toolbar > *');
    setMenu({ x: event.clientX, y: event.clientY, item: host ? itemAt(event.currentTarget, host) : null });
  };

  const blocks: Record<ToolbarItemId, React.ReactNode> = {
    history: (
      <>
      <button
        type="button"
        title={t('undoTitle')}
        disabled={wbScope ? !canUndoWbHistory() : isScreenplayMode ? !screenplayHistory.canUndo : !status.canUndo}
        onMouseDown={preventFocusLoss}
        onClick={() => {
          if (isWbHistoryScope()) {
            performWbHistory('undo');
            return;
          }

          if (isScreenplayMode) {
            window.dispatchEvent(
              new CustomEvent(
                SCREENPLAY_HISTORY_EVENT,
                { detail: 'undo' }
              )
            );
            return;
          }

          controller.undo();
        }}
      >
        <Icon name="undo" />
      </button>

      <button
        type="button"
        title={t('redoTitle')}
        disabled={wbScope ? !canRedoWbHistory() : isScreenplayMode ? !screenplayHistory.canRedo : !status.canRedo}
        onMouseDown={preventFocusLoss}
        onClick={() => {
          if (isWbHistoryScope()) {
            performWbHistory('redo');
            return;
          }

          if (isScreenplayMode) {
            window.dispatchEvent(
              new CustomEvent(
                SCREENPLAY_HISTORY_EVENT,
                { detail: 'redo' }
              )
            );
            return;
          }

          controller.redo();
        }}
      >
        <Icon name="redo" />
      </button>
      </>
    ),

    type: isScreenplayMode && (
      <>
          <Dropdown
            label={
              <span
                title={screenplayTypeLabel}
                style={{
                  display: 'block',
                  width: 150,
                  maxWidth: 150,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textAlign: 'left'
                }}
              >
                {screenplayTypeLabel}
              </span>
            }
            buttonClassName="dropdown-btn screenplay-type-button"
            buttonTitle={isEnglish ? 'Paragraph type' : 'Type de paragraphe'}
            containerStyle={{
              width: 182,
              minWidth: 182,
              maxWidth: 182,
              flex: '0 0 182px'
            }}
            menuStyle={{ minWidth: 220 }}
          >
            {(close) => (
              <>
                {availableScreenplayTypes.map((type) => (
                  <DropdownItem
                    key={type}
                    preserveSelection
                    onSelect={() => {
                      changeScreenplayElementType(type);
                      close();
                    }}
                  >
                    {getScreenplayElementLabel(type, screenplayLanguage)}
                  </DropdownItem>
                ))}
              </>
            )}
          </Dropdown>
      </>
    ),

    format: (
      <>
      <button
        type="button"
        className={formatting.bold ? 'active' : undefined}
        title={t('boldTitle')}
        onMouseDown={preventFocusLoss}
        onClick={() => runCommand('bold')}
      >
        <strong>B</strong>
      </button>

      <button
        type="button"
        className={formatting.italic ? 'active' : undefined}
        title={t('italicTitle')}
        onMouseDown={preventFocusLoss}
        onClick={() => runCommand('italic')}
      >
        <em>I</em>
      </button>

      <button
        type="button"
        className={formatting.underline ? 'active' : undefined}
        title={t('underlineTitle')}
        onMouseDown={preventFocusLoss}
        onClick={() => runCommand('underline')}
      >
        <u>U</u>
      </button>
      </>
    ),

    superscript: !isScreenplayMode && (
      <>
        <button
          type="button"
          className={formatting.superscript ? 'active' : undefined}
          title={t('superscriptTitle')}
          onMouseDown={preventFocusLoss}
          onClick={() => runCommand('superscript')}
        >
          X<sup>2</sup>
        </button>
      </>
    ),

    font: !isScreenplayMode && (
      <>
          <Dropdown
            label={
              <span
                title={fontButtonLabel}
                style={{
                  display: 'block',
                  width: 110,
                  maxWidth: 110,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textAlign: 'left'
                }}
              >
                {fontButtonLabel}
              </span>
            }
            buttonClassName="dropdown-btn toolbar-font-button"
            buttonTitle={fontButtonLabel}
            containerStyle={{
              width: 142,
              minWidth: 142,
              maxWidth: 142,
              flex: '0 0 142px'
            }}
            menuStyle={{ minWidth: 190 }}
          >
            {(close) => (
              <>
                {isUnlistedFont && (
                  <div
                    onMouseDown={(event) => event.preventDefault()}
                    title={
                      isEnglish
                        ? 'This font is not in the list. Pick one below to harmonize the text.'
                        : 'Cette police n’est pas dans la liste. Choisissez-en une ci-dessous pour harmoniser le texte.'
                    }
                    style={{
                      padding: '6px 12px 8px',
                      marginBottom: 4,
                      borderBottom: '1px solid var(--border-color, rgba(127, 127, 127, 0.25))',
                      cursor: 'default'
                    }}
                  >
                    <div style={{ fontSize: 11, opacity: 0.65, marginBottom: 2 }}>
                      {isEnglish ? 'Document font' : 'Police du document'}
                    </div>
                    <div
                      style={{
                        fontFamily: `'${formatting.fontFamily}', sans-serif`,
                        fontWeight: 600
                      }}
                    >
                      {formatting.fontFamily}
                    </div>
                  </div>
                )}
                {FONTS.map((font) => (
                  <DropdownItem
                    key={font.css}
                    preserveSelection
                    style={{ fontFamily: font.css }}
                    onSelect={() => {
                      applyFontFamily(font);
                      close();
                    }}
                  >
                    {font.label}
                  </DropdownItem>
                ))}
              </>
            )}
          </Dropdown>
      </>
    ),

    size: !isScreenplayMode && (
      <>
          <div
            className="toolbar-font-size-control"
            style={{ display: 'flex', alignItems: 'center', flex: '0 0 auto' }}
          >
            <button
              type="button"
              aria-label={t('fontSizeDecrease')}
              title={t('fontSizeDecrease')}
              onMouseDown={preventFocusLoss}
              onClick={() => changeFontSize(-1)}
              style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
            >
              <Icon name="minus" size={14} />
            </button>

            <input
              type="text"
              inputMode="numeric"
              aria-label={t('sizeDropdown')}
              title={
                formatting.sizeMixed
                  ? 'Mixte'
                  : `${formatting.fontSize ?? DEFAULT_FONT_SIZE} px`
              }
              placeholder={formatting.sizeMixed ? 'Mixte' : undefined}
              value={sizeDraft}
              onChange={(event) => {
                const value = event.target.value;

                if (value === '' || /^\d{0,2}$/.test(value)) {
                  setSizeDraft(value);
                }
              }}
              onFocus={() => rememberCurrentSelection()}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitSizeDraft();
                  event.currentTarget.blur();
                }

                if (event.key === 'Escape') {
                  event.preventDefault();
                  resetSizeDraft();
                  event.currentTarget.blur();
                }
              }}
              onBlur={() => commitSizeDraft()}
              style={{
                width: 46,
                minWidth: 46,
                height: 30,
                boxSizing: 'border-box',
                padding: '0 4px',
                textAlign: 'center',
                borderRadius: 0
              }}
            />

            <button
              type="button"
              aria-label={t('fontSizeIncrease')}
              title={t('fontSizeIncrease')}
              onMouseDown={preventFocusLoss}
              onClick={() => changeFontSize(1)}
              style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
            >
              <Icon name="plus" size={14} />
            </button>
          </div>
      </>
    ),

    color: (
      <>
      <TextColorControl
        lang={lang}
        onApplyColor={applyTextColor}
        onApplyAutomatic={applyAutomaticTextColor}
      />
      </>
    ),

    characters: (
      <>
      <Dropdown
        label={t('specialCharsBtn')}
        buttonTitle={t('specialCharsBtnTitle')}
               menuStyle={{ width: 244, padding: 8 }}
      >
        {(close) => (
   <>
   <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4
            }}
          >
            {SPECIAL_CHARACTERS.map((character, index) => (
              <DropdownItem
                key={`${character}-${index}`}
                preserveSelection
                title={character}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 28,
                  minHeight: 28,
                  padding: 2,
                  fontSize: 16
                }}
                onSelect={() => {
                  insertSpecialCharacter(character);
                  close();
                }}
              >
         {character}
       </DropdownItem>
     ))}
          </div>
   {!isScreenplayMode && (
     <div className="dropcap-toggle-row">
       <DropCapItem controller={controller} />
            </div>
   )}
   </>
)}
      </Dropdown>
      </>
    ),

    align: !isScreenplayMode && (
      <>
          <button
            type="button"
            className={formatting.align === 'left' ? 'active' : undefined}
            title={t('alignLeftTitle')}
            onMouseDown={preventFocusLoss}
            onClick={() => runCommand('justifyLeft')}
          >
            <AlignIcon path={ALIGN_LEFT_PATH} />
          </button>

          <button
            type="button"
            className={formatting.align === 'center' ? 'active' : undefined}
            title={t('alignCenterTitle')}
            onMouseDown={preventFocusLoss}
            onClick={() => runCommand('justifyCenter')}
          >
            <AlignIcon path={ALIGN_CENTER_PATH} />
          </button>

          <button
            type="button"
            className={formatting.align === 'right' ? 'active' : undefined}
            title={t('alignRightTitle')}
            onMouseDown={preventFocusLoss}
            onClick={() => runCommand('justifyRight')}
          >
            <AlignIcon path={ALIGN_RIGHT_PATH} />
          </button>

          <button
            type="button"
            className={formatting.align === 'justify' ? 'active' : undefined}
            title={t('alignJustifyTitle')}
            onMouseDown={preventFocusLoss}
            onClick={() => runCommand('justifyFull')}
          >
            <AlignIcon path={ALIGN_JUSTIFY_PATH} />
          </button>
      </>
    ),

    search: (
      <>
      <button
        type="button"
        className="toolbar-global-search-btn"
        title={t('globalSearchBtnTitle')}
        aria-label={t('globalSearchBtnTitle')}
        onClick={onOpenGlobalSearch}
      >
        <Icon name="search" />
      </button>
      </>
    ),

    replace: (
      <>
      <button
        type="button"
        className="toolbar-replace-btn"
        title={t('replaceBtnTitle')}
        aria-label={t('replaceBtnTitle')}
        onClick={onOpenReplace}
      >
        <Icon name="replace" />
      </button>
      </>
    ),

    dictionary: (
      <>
        <DicoButton />
      </>
    ),

    repetitions: onToggleRepetitions && (
      <>
        <button
          type="button"
   id="btnRepetitions"
   className={repetitionsOpen ? 'active' : ''}
   aria-pressed={repetitionsOpen}
   title={lang === 'en' ? 'Words repeated close together' : 'Mots répétés trop près les uns des autres'}
   onMouseDown={(event) => { event.preventDefault(); }}
   onClick={onToggleRepetitions}
        >
          {lang === 'en' ? 'Repetitions' : 'Répétitions'}
        </button>
      </>
    ),

    drafts: onToggleDrafts && (
      <>
          <button
            type="button"
   id="btnDrafts"
   className={draftsOpen ? 'active' : ''}
   aria-pressed={draftsOpen}
   title={lang === 'en' ? 'Chapter versions and reserve' : 'Versions du chapitre et réserve'}
   onMouseDown={(event) => { event.preventDefault(); }}
   onClick={onToggleDrafts}
   >
   {lang === 'en' ? 'Drafts' : 'Brouillons'}
   </button>
      </>
    ),

    notes: onToggleNotes && (
      <>
        <button
          type="button"
          className={notesOpen ? 'toolbar-notes-btn active' : 'toolbar-notes-btn'}
          title={sceneWords(t('notesBtnTitle'))}
          aria-label={t('notesBtn')}
          aria-pressed={notesOpen}
          onMouseDown={(event) => { event.preventDefault(); }}
          onClick={() => { onToggleNotes(); }}
        >
          <Icon name="notes" size={15} />
          {notesHasContent && <span className="toolbar-notes-dot" aria-hidden="true" />}
        </button>
      </>
    ),

    // Bouton Session : place ici par Timer, via un portail. L'emplacement reste
    // toujours present ; masque, il revient pendant une session.
    session: (
      <>
        <div className={'toolbar-session-slot' + (layout.hidden.has('session') ? ' is-hidden' : '')} ref={sessionSlotRef} />
      </>
    ),

    focus: (
      <>
      <button
        type="button"
        className={focusMode ? 'toolbar-focus-btn active' : 'toolbar-focus-btn'}
        title={focusMode ? t('focusModeExitTitle') : t('focusModeBtnTitle')}
        onMouseDown={(event) => { event.preventDefault(); }}
        onClick={() => { onToggleFocusMode?.(); }}
      >
        {focusMode ? t('focusModeExit') : t('focusModeBtn')}
      </button>
      </>
    )
  };

  const visible = (items: ToolbarItem[]): ToolbarItem[] => items.filter((item) =>
    blocks[item.id] && (!layout.hidden.has(item.id) || item.id === 'session' || (item.id === 'focus' && focusMode)));

  const renderZone = (items: ToolbarItem[]): React.ReactNode => visible(items).map((item, index, list) => (
    <React.Fragment key={item.id}>
      {index > 0 && list[index - 1].family !== item.family && <span className="toolbar-separator" aria-hidden="true" />}
      <i hidden data-item={item.id} />
      {blocks[item.id]}
    </React.Fragment>
  ));

  return (
    <>
    <div
      className={`toolbar${isScreenplayMode ? ' screenplay-toolbar' : ''}`}
      onMouseDownCapture={(event) => {
        const target = event.target as HTMLElement;

        if (target.closest('button, .dropdown-item, input')) {
          rememberCurrentSelection();
        }
      }}
      onContextMenu={openMenu}
    >
      {renderZone(layout.left)}
      <span className="toolbar-spacer" aria-hidden="true" />
      {renderZone(layout.right)}
    </div>
      {menu && (
        <ToolbarMenu
          place={menu}
   onClose={closeMenu}
          onCustomize={() => onCustomize?.()}
   onHide={(id) => {
            const prefs = controller.prefs();
     controller.updatePrefs({ ...prefs, toolbarHidden: [...layout.hidden, id] });
   }}
        />
      )}
    </>
  );
}
