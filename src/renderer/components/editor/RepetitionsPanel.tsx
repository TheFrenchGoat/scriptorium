// Volet « Répétitions » : mots répétés trop près les uns des autres dans le
// chapitre ou la scène ouverte. Il surligne et déplace la sélection, il ne
// modifie jamais le texte.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { Icon } from '../common/Icon';
import { baseForms } from '../../lib/dico-data';
import { openDico } from '../../lib/dico-store';
import { getItemTerms } from '../../lib/mention-index';
import {
  findRepetitions, loadRepetitionPrefs, readTextBlocks, REPETITION_DISTANCES, saveRepetitionPrefs, spotRange,
  type RepetitionGroup, type TextBlock
} from '../../lib/repetitions';
import type { EditorController } from './useEditorController';
import './repetitions.css';

const ALL = 'scriptorium-repetition';
const CHOSEN = 'scriptorium-repetition-choisie';
const DELAY_MS = 350;
const MAX_ROWS = 200;

interface Props {
  controller: EditorController;
  /** Chapitre ou scène ouverte, sinon null. */
  docKey: string | null;
  scene: boolean;
  label?: string | null;
  onClose: () => void;
}

interface Result {
  groups: RepetitionGroup[];
  blocks: TextBlock[];
}

/** Zones de texte à lire : le chapitre, ou les éléments de la scène (sans les noms de personnages). */
function textRoots(docKey: string, scene: boolean): Element[] {
  if (!scene) {
    const editor = document.getElementById('editor');
    return editor ? [editor] : [];
  }
  const section = document.querySelector('[data-screenplay-scene-id="' + CSS.escape(docKey) + '"]');
  if (!section) return [];
  return Array.from(section.querySelectorAll('[data-screenplay-element-id]'))
    .filter((element) => element.closest('[data-screenplay-element-type]')?.getAttribute('data-screenplay-element-type') !== 'character');
}

function highlighter(): ((name: string, ranges: Range[]) => void) | null {
  const registry = (CSS as unknown as { highlights?: { set(name: string, value: unknown): void; delete(name: string): void } }).highlights;
  const Ctor = (window as unknown as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
  if (!registry || !Ctor) return null;
  return (name, ranges) => {
    if (ranges.length === 0) registry.delete(name);
    else registry.set(name, new Ctor(...ranges));
  };
}

export function RepetitionsPanel({ controller, docKey, scene, label, onClose }: Props) {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const project = controller.projectName;
  const [prefs, setPrefs] = useState(loadRepetitionPrefs);
  const [groups, setGroups] = useState<RepetitionGroup[]>([]);
  const [chosen, setChosen] = useState<{ key: string; index: number } | null>(null);
  const [baseOf, setBaseOf] = useState<((word: string) => string) | undefined>(undefined);
  const chosenKey = useRef<string | null>(null);
  chosenKey.current = chosen?.key ?? null;

  // Le dictionnaire regroupe « regarde » et « regardait ». Sans lui, seuls les
  // pluriels simples sont regroupés.
  useEffect(() => {
    let live = true;
    baseForms().then((find) => { if (live) setBaseOf(() => find); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const ignored = useMemo(() => prefs.ignored[project] ?? [], [prefs, project]);

  const compute = useCallback((): Result => {
    if (!docKey) return { groups: [], blocks: [] };
    const data = controller.data();
    const names = Object.values(data.world ?? {}).flatMap((item) => getItemTerms(item));
    if (scene) {
      document.querySelectorAll('[data-screenplay-element-type="character"]').forEach((element) => {
        // « MARIE (V.O.) » : seul le nom compte.
        names.push((element.textContent ?? '').split('(')[0]);
      });
    }
    const blocks = readTextBlocks(textRoots(docKey, scene));
    const found = findRepetitions(blocks.map((block) => block.text), {
      distance: prefs.distance, names, ignored: new Set(ignored), baseOf
    });
    return { groups: found, blocks };
  }, [controller, docKey, scene, prefs.distance, ignored, baseOf]);

  const paint = useCallback((result: Result, key: string | null): void => {
    const draw = highlighter();
    if (!draw) return;
    const rangesOf = (list: RepetitionGroup[]): Range[] =>
      list.flatMap((group) => group.spots).map((spot) => spotRange(result.blocks, spot)).filter((range): range is Range => range !== null);
    draw(ALL, rangesOf(result.groups.filter((group) => group.key !== key)));
    draw(CHOSEN, rangesOf(result.groups.filter((group) => group.key === key)));
  }, []);

  const refresh = useCallback((): Result => {
    const result = compute();
    setGroups(result.groups);
    paint(result, chosenKey.current);
    return result;
  }, [compute, paint]);

  // Le calcul suit la frappe, après une courte pause.
  useEffect(() => {
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, DELAY_MS);
    });
    const container = document.getElementById('editorContainer');
    if (container) observer.observe(container, { childList: true, subtree: true, characterData: true });
    refresh();
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [refresh]);

  useEffect(() => { setChosen(null); }, [docKey]);
  useEffect(() => { refresh(); }, [chosen?.key]);

  useEffect(() => () => {
    const draw = highlighter();
    draw?.(ALL, []);
    draw?.(CHOSEN, []);
  }, []);

  // Sélectionne une occurrence : il suffit ensuite de taper pour la remplacer.
  const go = (key: string, wanted: number): void => {
    const result = refresh();
    const group = result.groups.find((item) => item.key === key);
    if (!group) {
      setChosen(null);
      return;
    }
    const index = (wanted + group.spots.length) % group.spots.length;
    setChosen({ key, index });
    const range = spotRange(result.blocks, group.spots[index]);
    const container = document.getElementById('editorContainer');
    if (!range || !container) return;
    const holder = range.startContainer.parentElement?.closest<HTMLElement>('[contenteditable="true"]');
    holder?.focus({ preventScroll: true });
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    const box = range.getBoundingClientRect();
    const view = container.getBoundingClientRect();
    container.scrollTop += box.top - view.top - view.height / 2;
  };

  const update = (next: typeof prefs): void => {
    setPrefs(next);
    saveRepetitionPrefs(next);
  };
  const setIgnored = (words: string[]): void => {
    const all = { ...prefs.ignored };
    if (words.length > 0) all[project] = words;
    else delete all[project];
    setChosen(null);
    update({ ...prefs, ignored: all });
  };

  const keepFocus = (event: React.MouseEvent): void => { event.preventDefault(); };

  return (
    <aside className="notes-panel repetitions-panel" aria-label={say('Répétitions', 'Repetitions')}>
      <style>{'html:not(.focus-mode) *::highlight(' + ALL + ') { background-color: rgba(56, 189, 248, 0.28); } html:not(.focus-mode) *::highlight(' + CHOSEN + ') { background-color: rgba(251, 146, 60, 0.6); }'}</style>
      <div className="notes-panel-head">
        <span className="notes-panel-title">{say('Répétitions', 'Repetitions')}</span>
        <button type="button" className="notes-panel-close" title={say('Fermer', 'Close')} aria-label={say('Fermer', 'Close')} onClick={onClose}>
   <Icon name="close" size={14} />
        </button>
      </div>
      <div className="notes-panel-body">
        {!docKey && <p className="notes-panel-hint">{say('Ouvrez un chapitre ou une scène.', 'Open a chapter or a scene.')}</p>}
        {docKey && (
          <>
     <div className="notes-panel-chapter">{label ?? docKey}</div>
     <p className="notes-panel-hint" id="repetitionsDistance">{say('Écart maximal entre deux mots identiques', 'Maximum gap between two identical words')}</p>
     <div className="repetitions-distances" role="group" aria-labelledby="repetitionsDistance">
       {REPETITION_DISTANCES.map((distance) => (
         <button key={distance} type="button" className={prefs.distance === distance ? 'active' : ''} aria-pressed={prefs.distance === distance}
    title={distance + say(' mots', ' words')} onMouseDown={keepFocus} onClick={() => { update({ ...prefs, distance }); }}>
    {distance}
  </button>
       ))}
     </div>
            <p className="notes-panel-hint repetitions-summary" role="status">
       {groups.length === 0
         ? say('Aucune répétition à cet écart.', 'No repetition within this gap.')
         : groups.length + (groups.length > 1 ? say(' mots répétés', ' repeated words') : say(' mot répété', ' repeated word'))}
     </p>
     {groups.slice(0, MAX_ROWS).map((group) => {
       const active = chosen?.key === group.key;
       const index = active ? Math.min(chosen.index, group.spots.length - 1) : 0;
       return (
  <div key={group.key} className={'repetitions-item' + (active ? ' active' : '')}>
    <button type="button" className="repetitions-word" aria-expanded={active} onMouseDown={keepFocus} onClick={() => { go(group.key, active ? index + 1 : 0); }}>
      <span>{group.label}</span>
      <span className="repetitions-count">{active ? (index + 1) + ' / ' + group.spots.length : group.spots.length}</span>
    </button>
    {active && (
      <div className="repetitions-actions">
 <button type="button" className="repetitions-prev" onMouseDown={keepFocus} onClick={() => { go(group.key, index - 1); }}>{say('Précédent', 'Previous')}</button>
 <button type="button" className="repetitions-next" onMouseDown={keepFocus} onClick={() => { go(group.key, index + 1); }}>{say('Suivant', 'Next')}</button>
 <button type="button" className="repetitions-synonyms" onMouseDown={keepFocus} onClick={() => { openDico(group.label); }}>{say('Synonymes', 'Synonyms (FR)')}</button>
        <button type="button" className="repetitions-ignore" onMouseDown={keepFocus} onClick={() => { setIgnored([...ignored, group.key]); }}>{say('Ignorer', 'Ignore')}</button>
      </div>
    )}
  </div>
       );
     })}
     {ignored.length > 0 && (
       <button type="button" className="repetitions-restore" onMouseDown={keepFocus} onClick={() => { setIgnored([]); }}>
  {say('Réafficher les mots ignorés', 'Show ignored words again') + ' (' + ignored.length + ')'}
       </button>
     )}
     <p className="notes-panel-hint">{say('Les petits mots et les noms de vos fiches ne sont pas comptés.', 'Small words and the names of your sheets are not counted.')}</p>
   </>
        )}
      </div>
    </aside>
  );
}
