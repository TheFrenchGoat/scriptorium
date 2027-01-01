// src/renderer/components/editor/modals/SettingsModal.tsx
// Fenêtre des paramètres de Scriptorium : apparence, correction,
// minuteur, suivi des sessions d'écriture et mises à jour.

import React, { useEffect, useState } from 'react';
import { useI18n } from '../../../i18n';
import { Modal } from '../../common/Modal';
import { Select } from '../../common/Select';
import {
  playTimerSound,
  TIMER_SOUND_IDS,
  type TimerSoundId
} from '../../../lib/sound';
import type { EditorController } from '../useEditorController';
import type { ThemeName } from '../../../../shared/types';
import {
  LINE_HEIGHTS,
  normalizeSessionRatingScale,
  READING_FONTS,
  SESSION_RATING_SCALES,
  TIMER_SOUND_LABEL_KEYS,
  WIDTHS
} from '../../../lib/settings-options';
import {
  BackupsSection,
  CorrectionSection,
  HelpSection,
  ReadingPreview,
  ThemeLanguageFields,
  UiFontFields,
  UpdatesSection
} from '../../settings/SettingsSections';
import {
  SettingsTabsLayout,
  useSettingsTab,
  type SettingsTabDef
} from '../../settings/SettingsTabs';
import { CreditsSection } from '../../settings/CreditsSection';
import { StatsResetSection } from '../../settings/StatsResetSection';
import { ToolbarSection } from '../../settings/ToolbarSection';

export type EditorSettingsTab =
  | 'appearance'
  | 'writing'
  | 'toolbar'
  | 'correction'
  | 'sessions'
  | 'backups'
  | 'updates'
  | 'help'
  | 'credits';

/** Onglets de la fenêtre, dans l'ordre d'affichage. */
const EDITOR_TABS: SettingsTabDef<EditorSettingsTab>[] = [
  { id: 'appearance', labelKey: 'settingsSectionAppearance' },
  { id: 'writing', labelKey: 'settingsSectionWriting' },
  { id: 'toolbar', labelKey: 'settingsSectionToolbar' },
  { id: 'correction', labelKey: 'settingsSectionCorrection' },
  { id: 'sessions', labelKey: 'settingsSectionSessionsTimer' },
  { id: 'backups', labelKey: 'settingsSectionBackups' },
  { id: 'updates', labelKey: 'settingsSectionUpdates' },
  { id: 'help', labelKey: 'settingsSectionHelp' },
  { id: 'credits', labelKey: 'settingsSectionCredits' }
];

export interface SettingsModalProps {
  open: boolean;
  controller: EditorController;
  /** Onglet à montrer à l'ouverture (sinon le dernier consulté). */
  startTab?: EditorSettingsTab;
  theme: ThemeName;
  onChangeTheme: (theme: ThemeName) => void;
  onOpenGrammarSetup: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  controller,
  startTab,
  theme,
  onChangeTheme,
  onOpenGrammarSetup,
  onClose
}: SettingsModalProps): React.ReactElement {
  const { t } = useI18n();
  const [tab, setTab] = useSettingsTab('scriptorium.settingsTab.editor', EDITOR_TABS);
  const prefs = controller.prefs();

  useEffect(() => {
    if (open && startTab) setTab(startTab);
  }, [open, startTab, setTab]);

  const grammarPrefs = controller.grammarPrefs();

  // Correction exigeante (level=picky de LanguageTool) : activée par défaut.
  // Lue directement dans les réglages enregistrés (elle a pu être modifiée
  // depuis l'accueil) ; le processus principal la relit à chaque
  // vérification, l'éditeur n'a donc rien d'autre à faire.
  const [picky, setPicky] = useState(true);

  useEffect(() => {
    if (!open) return;

    void window.api
      .getGrammarPrefs()
      .then((value) => setPicky(value.picky !== false))
      .catch((error) => {
        console.error(
          'Impossible de lire les réglages du correcteur :',
          error
        );
      });
  }, [open]);

  const patchPrefs = (patch: Partial<typeof prefs>): void => {
    controller.updatePrefs({
      ...prefs,
      ...patch
    });
  };

  const togglePicky = (value: boolean): void => {
    setPicky(value);
    void window.api.saveGrammarPrefs({ picky: value });
  };

  const concentrationScale = normalizeSessionRatingScale(
    prefs.sessionConcentrationScale
  );

  const energyScale = normalizeSessionRatingScale(
    prefs.sessionEnergyScale
  );

  return (
    <Modal
      open={open}
      title={t('settingsModalTitle')}
      width="min(720px, 95vw)"
      maxHeight="90vh"
      onCancel={onClose}
      footer={<button onClick={onClose}>{t('close')}</button>}
    >
      <SettingsTabsLayout tabs={EDITOR_TABS} active={tab} onSelect={setTab}>
        {tab === 'appearance' && (
          <div className="settings-section">
            <h4 className="settings-section-title">
              {t('settingsSectionAppearance')}
            </h4>

            <ThemeLanguageFields
              theme={theme}
              onChangeTheme={onChangeTheme}
            />

            <UiFontFields
              uiFontSize={prefs.uiFontSize ?? 14}
              uiFontFamily={prefs.uiFontFamily ?? "'Roboto', sans-serif"}
              onChange={patchPrefs}
            />

     <label className="settings-checkbox-row" style={{ marginTop: 16 }}>
       <input
  type="checkbox"
         checked={prefs.showMusicPlayer !== false}
         onChange={(event) => patchPrefs({ showMusicPlayer: event.target.checked })}
       />
<span>{t('showMusicPlayerLabel')}</span>
     </label>
          </div>
        )}

        {tab === 'writing' && (
          <div className="settings-section">
            <h4 className="settings-section-title">
              {t('settingsSectionWriting')}
            </h4>

            <div className="wb-form-group">
              <label className="wb-label">{t('prefWidthLabel')}</label>

              <Select
                block
                ariaLabel={t('prefWidthLabel')}
                value={String(prefs.width)}
                options={WIDTHS.map((width) => ({ value: String(width.value), label: t(width.key) }))}
                onChange={(value) => patchPrefs({ width: parseInt(value, 10) })}
              />
            </div>

            <div className="wb-form-group">
              <label className="wb-label">{t('prefFontLabel')}</label>

              <Select
                block
                ariaLabel={t('prefFontLabel')}
                value={prefs.fontFamily ?? "'Roboto', sans-serif"}
                buttonStyle={{ fontFamily: prefs.fontFamily ?? "'Roboto', sans-serif" }}
                options={READING_FONTS.map((font) => ({
                  value: font.value,
                  label: font.label,
                  style: { fontFamily: font.value }
                }))}
                onChange={(value) => patchPrefs({ fontFamily: value })}
              />
            </div>

            <div className="wb-form-group">
              <label className="wb-label">
                {t('prefLineHeightLabel')}
              </label>

              <Select
                block
                ariaLabel={t('prefLineHeightLabel')}
                value={String(prefs.lineHeight ?? 1.6)}
                options={LINE_HEIGHTS.map((lineHeight) => ({
                  value: String(lineHeight.value),
                  label: t(lineHeight.key)
                }))}
                onChange={(value) => patchPrefs({ lineHeight: parseFloat(value) })}
              />
            </div>

            <label className="settings-checkbox-row">
              <input
                type="checkbox"
                checked={prefs.focusDimParagraphs === true}
                onChange={(event) => patchPrefs({ focusDimParagraphs: event.target.checked })}
              />

              <span>{t('prefFocusDimLabel')}</span>
            </label>

            <label className="settings-checkbox-row">
              <input
                type="checkbox"
                checked={prefs.wbLinksInText !== false}
                onChange={(event) => patchPrefs({ wbLinksInText: event.target.checked })}
              />

              <span>{t('prefWbLinksLabel')}</span>
            </label>

            <p style={{ margin: '4px 0 16px', fontSize: 12, color: 'var(--text-muted)' }}>
              {t('prefWbLinksHint')}
            </p>

            <ReadingPreview
              fontFamily={prefs.fontFamily ?? "'Roboto', sans-serif"}
              lineHeight={prefs.lineHeight ?? 1.6}
              width={prefs.width ?? 800}
            />
          </div>
        )}

               {tab === 'toolbar' && <ToolbarSection prefs={prefs} onChange={patchPrefs} />}

        {tab === 'correction' && (
          <CorrectionSection
            grammarEnabled={grammarPrefs.enabled}
            onToggleGrammar={(enabled) => {
              void (async () => {
                await controller.setGrammarEnabled(enabled);

                // Précaution : si le contrôleur enregistre ses préférences
                // gardées en mémoire, il pourrait remettre une ancienne
                // valeur de « Correction exigeante ». On réaffirme donc le
                // choix affiché dans cette fenêtre.
                await window.api.saveGrammarPrefs({ picky });
              })();
            }}
            picky={picky}
            onTogglePicky={togglePicky}
            nativeSpellcheck={{
              enabled: controller.nativeSpellcheckEnabled(),
              onToggle: (enabled) => {
                void controller.setNativeSpellcheck(enabled);
              }
            }}
            onConfigureGrammar={() => {
              onClose();
              onOpenGrammarSetup();
            }}
          />
        )}

        {/* Un seul onglet : le minuteur, puis les sessions. */}
        {tab === 'sessions' && (
          <div className="settings-section">
            <h4 className="settings-section-title">
              {t('settingsSectionTimer')}
            </h4>

            <label className="settings-checkbox-row">
              <input
                type="checkbox"
                checked={prefs.timerSoundEnabled !== false}
                onChange={(event) =>
                  patchPrefs({
                    timerSoundEnabled: event.target.checked
                  })
                }
              />

              <span>{t('timerSoundEnabledLabel')}</span>
            </label>

            <div
              className="wb-form-group"
              style={{ marginTop: 10 }}
            >
              <label className="wb-label">
                {t('timerSoundChoiceLabel')}
              </label>

              <Select
                block
                ariaLabel={t('timerSoundChoiceLabel')}
                disabled={prefs.timerSoundEnabled === false}
                value={(prefs.timerSoundId as TimerSoundId) || 'chime'}
                options={TIMER_SOUND_IDS.map((id) => ({ value: id, label: t(TIMER_SOUND_LABEL_KEYS[id]) }))}
                onChange={(value) => patchPrefs({ timerSoundId: value })}
              />
            </div>

            <div
              className="wb-form-group"
              style={{
                marginTop: 10,
                marginBottom: 0
              }}
            >
              <label className="wb-label">
                {t('timerVolumeLabel')}
              </label>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}
              >
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  disabled={prefs.timerSoundEnabled === false}
                  value={prefs.timerVolume ?? 0.5}
                  onChange={(event) =>
                    patchPrefs({
                      timerVolume: parseFloat(event.target.value)
                    })
                  }
                  style={{ flex: 1 }}
                />

                <button
                  type="button"
                  disabled={prefs.timerSoundEnabled === false}
                  onClick={() =>
                    playTimerSound(
                      (prefs.timerSoundId as TimerSoundId) ||
                        'chime',
                      prefs.timerVolume ?? 0.5
                    )
                  }
                >
                  {t('timerVolumeTestBtn')}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'sessions' && (
          <div className="settings-section">
            <h4 className="settings-section-title">
              {t('settingsSectionSessions')}
            </h4>

            <p
              style={{
                color: 'var(--text-muted)',
                fontSize: 13,
                lineHeight: 1.5,
                marginBottom: 16
              }}
            >
              {t('sessionScaleDescription')}
            </p>

            <div className="wb-form-group">
              <label className="wb-label">
                {t('sessionConcentrationScaleLabel')}
              </label>

              <div className="settings-choice-row">
                {SESSION_RATING_SCALES.map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    className={`settings-choice-btn${
                      concentrationScale === scale ? ' active' : ''
                    }`}
                    onClick={() =>
                      patchPrefs({
                        sessionConcentrationScale: scale
                      })
                    }
                  >
                    /{scale}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="wb-form-group"
              style={{ marginBottom: 0 }}
            >
              <label className="wb-label">
                {t('sessionEnergyScaleLabel')}
              </label>

              <div className="settings-choice-row">
                {SESSION_RATING_SCALES.map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    className={`settings-choice-btn${
                      energyScale === scale ? ' active' : ''
                    }`}
                    onClick={() =>
                      patchPrefs({
                        sessionEnergyScale: scale
                      })
                    }
                  >
                    /{scale}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

 {tab === 'sessions' && (
   <StatsResetSection projectName={controller.projectName} onReset={(everything) => controller.resetWritingStats(everything)} />
        )}

 {tab === 'backups' && (
          <BackupsSection
            open={open}
            projectName={controller.projectName}
            onRestore={(fileName) => controller.restoreBackup(fileName)}
            onCreateVersion={(label) => controller.createNamedVersion(label)}
            getCurrentData={() => controller.data()}
            onRecoverChapter={(name, html, suffix) => controller.recoverChapterCopy(name, html, suffix)}
            onRestored={onClose}
          />
        )}

        {tab === 'updates' && <UpdatesSection open={open} />}

        {tab === 'help' && <HelpSection />}

        {tab === 'credits' && <CreditsSection />}
      </SettingsTabsLayout>
    </Modal>
  );
}
