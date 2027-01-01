// src/renderer/components/settings/StatsResetSection.tsx
// Parametres, onglet « Sessions et minuteur » : remettre les statistiques a zero,
// pour le projet ouvert ou pour tous. Les textes et les objectifs sont gardes.
import { useState, type ReactElement } from 'react';
import { useI18n } from '../../i18n';
import { useDialogs } from '../common/Dialogs';

interface StatsResetSectionProps {
  projectName: string;
  onReset: (everything: boolean) => Promise<void>;
}

export function StatsResetSection({ projectName, onReset }: StatsResetSectionProps): ReactElement {
  const { lang } = useI18n();
  const en = lang === 'en';
  const { showConfirm, showInfo } = useDialogs();
  const [busy, setBusy] = useState(false);

  const reset = async (everything: boolean): Promise<void> => {
    const target = everything
      ? (en ? 'ALL your projects' : 'TOUS vos projets')
      : (en ? `the project “${projectName}”` : `le projet « ${projectName} »`);
    const accepted = await showConfirm(en
      ? `Reset the statistics of ${target}?\n\nWriting sessions, their notes and the words counted each day will be erased. This cannot be undone.\n\nYour texts and goals are kept, but writing time goals start again from zero.`
      : `Remettre à zéro les statistiques pour ${target} ?\n\nLes sessions d’écriture, leurs notes et les mots comptés chaque jour seront effacés. Cette action est définitive.\n\nVos textes et vos objectifs sont gardés, mais les objectifs de temps d’écriture repartent de zéro.`);
    if (!accepted) return;

    setBusy(true);
    try {
      await onReset(everything);
      showInfo(en ? 'The statistics have been reset.' : 'Les statistiques sont remises à zéro.');
    } catch (error) {
      console.error('Remise a zero des statistiques :', error);
      showInfo(en ? 'The statistics could not be fully reset. Please try again.' : 'Les statistiques n’ont pas pu être entièrement remises à zéro. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="settings-section" id="statsReset">
      <h4 className="settings-section-title">{en ? 'Statistics' : 'Statistiques'}</h4>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.5, marginBottom: 12 }}>
        {en
          ? 'Erase writing sessions and daily word counts to start afresh. Your texts and goals are kept.'
   : 'Effacez les sessions d’écriture et les mots comptés chaque jour pour repartir de zéro. Vos textes et vos objectifs sont gardés.'}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" disabled={busy} onClick={() => { void reset(false); }}>
          {en ? 'Reset this project' : 'Remettre à zéro ce projet'}
 </button>
        <button type="button" disabled={busy} onClick={() => { void reset(true); }}>
          {en ? 'Reset all projects' : 'Remettre à zéro tous les projets'}
        </button>
      </div>
    </div>
  );
}
