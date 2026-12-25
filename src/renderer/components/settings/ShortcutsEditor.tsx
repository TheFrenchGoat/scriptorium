// Liste des raccourcis modifiables : cliquer, puis taper la nouvelle combinaison.
import { useEffect, useState, type ReactElement } from 'react';
import { useI18n } from '../../i18n';
import { SHORTCUT_DEFS, comboFrom, resetShortcuts, setShortcut, setShortcutRecording, shortcutCombo, type ShortcutId } from '../../lib/shortcuts';

export function ShortcutsEditor(): ReactElement {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [waiting, setWaiting] = useState<ShortcutId | null>(null);
  const [message, setMessage] = useState('');
  const [, setVersion] = useState(0);
  const shown = (combo: string): string => (lang === 'en' ? combo : combo.replace('Shift', 'Maj'));

  useEffect(() => {
    if (!waiting) return undefined;
    setShortcutRecording(true);
    const onKey = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') { setWaiting(null); setMessage(''); return; }
      if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].includes(event.key)) return;
      const combo = ['-', '=', '+'].includes(event.key) ? null : comboFrom(event);
      if (!combo) {
        setMessage(say('Utilisez Ctrl avec une lettre ou un chiffre, ou une touche F1 \u00e0 F11.', 'Use Ctrl with a letter or a digit, or a key from F1 to F11.'));
        return;
      }
      const refusal = setShortcut(waiting, combo);
      if (refusal?.reason === 'reserved') {
        setMessage(shown(combo) + say(' est r\u00e9serv\u00e9 par le syst\u00e8me.', ' is reserved by the system.'));
      } else if (refusal?.reason === 'used') {
        setMessage(shown(combo) + say(' est d\u00e9j\u00e0 pris par : ', ' is already used by: ') + say(refusal.by.fr, refusal.by.en));
      } else {
        setMessage('');
        setWaiting(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      setShortcutRecording(false);
    };
  }, [waiting, lang]);

  return (
    <>
      <p className="backup-section-hint">{say('Cliquez sur un raccourci, puis tapez la nouvelle combinaison (\u00c9chap pour annuler).', 'Click a shortcut, then type the new combination (Esc to cancel).')}</p>
      <ul className="shortcut-list shortcut-editable">
        {SHORTCUT_DEFS.map((def) => (
          <li key={def.id}>
            <span>{say(def.fr, def.en)}</span>
            <button type="button" data-shortcut={def.id} aria-pressed={waiting === def.id} onClick={() => { setMessage(''); setWaiting(waiting === def.id ? null : def.id); }}>
              <kbd>{waiting === def.id ? say('Tapez\u2026', 'Type\u2026') : shown(shortcutCombo(def.id))}</kbd>
            </button>
          </li>
        ))}
      </ul>
      {message && <p role="alert">{message}</p>}
      <button type="button" data-shortcut-reset onClick={() => { resetShortcuts(); setWaiting(null); setMessage(''); setVersion((value) => value + 1); }}>{say('R\u00e9tablir les raccourcis d\u2019origine', 'Restore default shortcuts')}</button>
      <p className="backup-section-hint" style={{ marginTop: 18 }}>{say('Raccourcis fixes :', 'Fixed shortcuts:')}</p>
    </>
  );
}
