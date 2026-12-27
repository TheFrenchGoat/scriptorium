// src/renderer/components/editor/DraftsPanel.tsx
// Volet « Brouillons » : versions gardées du chapitre (ou de la scène) ouvert,
// et réserve de fragments du projet. Rien ici n'est exporté ni compté.
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { Modal } from '../common/Modal';
import { Icon } from '../common/Icon';
import { screenplayHtmlToPlainText } from '../../lib/screenplay';
import { compareParagraphs, htmlToParagraphs } from '../../lib/version-diff';
import { richFromRange } from '../../lib/rich-selection';
import type { ChapterVersion, Fragment } from '../../../shared/types';
import type { EditorController } from './useEditorController';
import './drafts.css';

const TEXT_ZONES = '#editor, [data-screenplay-element-id]';

interface Props {
  controller: EditorController;
  chapterKey: string | null;
  label?: string | null;
  onClose: () => void;
}

const zoneOf = (node: Node | null): HTMLElement | null =>
  (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>(TEXT_ZONES) ?? null;

const paragraphsOf = (version: ChapterVersion): string[] =>
  version.elements
    ? version.elements.map((element) => screenplayHtmlToPlainText(element.html).trim()).filter(Boolean)
    : htmlToParagraphs(version.html ?? '');

const words = (version: ChapterVersion): number => paragraphsOf(version).join(' ').split(/\s+/).filter(Boolean).length;

export function DraftsPanel({ controller, chapterKey, label, onClose }: Props) {
  const { lang } = useI18n();
  const say = (fr: string, en: string): string => (lang === 'en' ? en : fr);
  const [tab, setTab] = useState<'versions' | 'reserve'>('versions');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [shown, setShown] = useState<{ version: ChapterVersion; compare: boolean } | null>(null);
  const [undo, setUndo] = useState<{ zone: HTMLElement; fragments: Fragment[] } | null>(null);
  // Dernier curseur (ou sélection) posé dans le texte : le volet ne le fait pas perdre.
  const lastRange = useRef<Range | null>(null);

  useEffect(() => {
    const remember = (): void => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      if (zoneOf(range.startContainer)) lastRange.current = range.cloneRange();
    };
    // Dès que l'auteur retape, l'annulation du volet n'a plus de sens.
    const typed = (event: KeyboardEvent): void => {
      if (event.isTrusted && event.key.length === 1 && zoneOf(event.target as Node)) setUndo(null);
    };
    remember();
    document.addEventListener('selectionchange', remember);
    document.addEventListener('keydown', typed, true);
    return () => {
      document.removeEventListener('selectionchange', remember);
      document.removeEventListener('keydown', typed, true);
    };
  }, []);

  useEffect(() => {
    setMessage('');
    setConfirm(null);
    setShown(null);
    setUndo(null);
    lastRange.current = null;
  }, [chapterKey]);

  const versions = chapterKey ? controller.getVersions(chapterKey) : [];
  const fragments = controller.data().fragments ?? [];
  const date = (ms: number): string => new Date(ms).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const nameOf = (version: ChapterVersion): string =>
    version.auto ? say('Avant restauration', 'Before restoring') : version.name || say('Version', 'Version');

  const keep = (): void => {
    if (!chapterKey) return;
    const done = controller.saveVersion(chapterKey, name);
    setMessage(done ? '' : say('Limite de 30 versions atteinte : supprimez-en une.', 'Limit of 30 versions reached: delete one.'));
    if (done) setName('');
  };

  const restore = (version: ChapterVersion): void => {
    if (!chapterKey) return;
    if (confirm !== 'r' + version.id) {
      setConfirm('r' + version.id);
      return;
    }
    setConfirm(null);
    const done = controller.restoreVersion(chapterKey, version.id, '');
    setMessage(done ? say('Version restaurée. Le texte d’avant est gardé en tête de liste.', 'Version restored. The previous text is kept at the top.') : '');
  };

  const remove = (id: string): void => {
    if (confirm !== id) {
      setConfirm(id);
      return;
    }
    setConfirm(null);
    if (tab === 'versions' && chapterKey) controller.deleteVersion(chapterKey, id);
    else controller.setFragments(fragments.filter((item) => item.id !== id));
  };

  const newId = (): string => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const patch = (id: string, next: Partial<Fragment>): void => {
    controller.setFragments((controller.data().fragments ?? []).map((item) => (item.id === id ? { ...item, ...next } : item)));
  };

  // La modification passe par le navigateur : le texte la suit comme une frappe.
  const editText = (range: Range, command: 'delete' | 'insertText' | 'insertHTML', value?: string): HTMLElement | null => {
    const zone = zoneOf(range.startContainer);
    if (!zone || !zone.isConnected) return null;
    controller.commitTyping();
    (zone.closest<HTMLElement>('[contenteditable="true"]') ?? zone).focus({ preventScroll: true });
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    if (!document.execCommand(command, false, value)) return null;
    controller.commitTyping();
    return zone;
  };

  const toReserve = (): void => {
    const range = lastRange.current;
    const selection = range && !range.collapsed ? range.toString() : '';
    if (!range || !selection.trim() || zoneOf(range.startContainer) !== zoneOf(range.endContainer)) {
      setMessage(say('Sélectionnez d’abord un passage dans le texte.', 'Select a passage in the text first.'));
      return;
    }
    // Les paragraphes sélectionnés restent séparés, la mise en forme est gardée.
    const rich = richFromRange(range, zoneOf(range.startContainer) as HTMLElement);
    const holder = document.createElement('div');
    holder.innerHTML = rich;
    const blocks = holder.querySelector('p, div') ? htmlToParagraphs(rich).join('\n') : selection;
    const before = controller.data().fragments ?? [];
    const zone = editText(range, 'delete');
    if (!zone) return;
    lastRange.current = null;
    controller.setFragments([{ id: newId(), title: '', text: blocks, html: rich }, ...before]);
    setUndo({ zone, fragments: before });
    setMessage(say('Passage mis en réserve.', 'Passage moved to the reserve.'));
  };

  const insert = (fragment: Fragment): void => {
    const range = lastRange.current;
    const before = controller.data().fragments ?? [];
    const zone = range ? editText(range.cloneRange(), fragment.html ? 'insertHTML' : 'insertText', fragment.html ?? fragment.text) : null;
    if (!zone) {
      setMessage(say('Cliquez d’abord dans le texte, à l’endroit voulu.', 'Click in the text first, where you want it.'));
      return;
    }
    controller.setFragments(before.filter((item) => item.id !== fragment.id));
    setUndo({ zone, fragments: before });
    setMessage(say('Fragment inséré.', 'Fragment inserted.'));
  };

  const cancelLast = (): void => {
    if (!undo || !undo.zone.isConnected) return;
    const target = undo.zone.closest<HTMLElement>('[contenteditable="true"]') ?? undo.zone;
    target.focus({ preventScroll: true });
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true }));
    controller.setFragments(undo.fragments);
    setUndo(null);
    setMessage('');
  };

  const current = (): string[] => {
    if (!chapterKey) return [];
    const scene = controller.data().screenplay?.scenes.find((item) => item.id === chapterKey);
    if (scene) return paragraphsOf({ id: '', name: '', created: 0, elements: scene.elements });
    const editor = document.getElementById('editor');
    return htmlToParagraphs(editor?.innerHTML ?? controller.data().chapters[chapterKey] ?? '');
  };

  return (
    <aside className="notes-panel drafts-panel" aria-label={say('Brouillons', 'Drafts')}>
      <div className="notes-panel-head">
        <span className="notes-panel-title">{say('Brouillons', 'Drafts')}</span>
        <button type="button" className="notes-panel-close" title={say('Fermer', 'Close')} aria-label={say('Fermer', 'Close')} onClick={onClose}>
   <Icon name="close" size={14} />
        </button>
      </div>
      <div className="drafts-tabs" role="tablist">
        {(['versions', 'reserve'] as const).map((id) => (
   <button key={id} type="button" role="tab" aria-selected={tab === id} className={'drafts-tab' + (tab === id ? ' active' : '')} onClick={() => { setTab(id); setMessage(''); setConfirm(null); }}>
   {id === 'versions' ? say('Versions', 'Versions') : say('Réserve', 'Reserve') + ' (' + fragments.length + ')'}
   </button>
        ))}
      </div>
      <div className="notes-panel-body">
        {message && <p className="notes-comment-msg">{message}</p>}
 {tab === 'versions' && !chapterKey && <p className="notes-panel-hint">{say('Ouvrez un chapitre ou une scène.', 'Open a chapter or a scene.')}</p>}
        {tab === 'versions' && chapterKey && (
          <>
   <div className="notes-panel-chapter">{label ?? chapterKey}</div>
   <input className="drafts-input drafts-name" value={name} maxLength={100} placeholder={say('Nom (facultatif)', 'Name (optional)')} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { event.stopPropagation(); if (event.key === 'Enter') keep(); }} />
   <button type="button" className="drafts-keep" onClick={keep}>{say('Garder une version', 'Keep a version')}</button>
   {versions.length === 0 && <p className="notes-panel-hint">{say('Aucune version. Gardez-en une avant de réécrire.', 'No version yet. Keep one before rewriting.')}</p>}
   {versions.map((version) => (
     <div key={version.id} className="drafts-item drafts-version">
<strong>{nameOf(version)}</strong>
       <span className="notes-panel-hint">{date(version.created) + ' · ' + words(version) + say(' mots', ' words')}</span>
       <div className="drafts-actions">
         <button type="button" onClick={() => setShown({ version, compare: false })}>{say('Lire', 'Read')}</button>
         <button type="button" onClick={() => setShown({ version, compare: true })}>{say('Comparer', 'Compare')}</button>
         <button type="button" className="drafts-restore" onClick={() => restore(version)}>{confirm === 'r' + version.id ? say('Confirmer ?', 'Confirm?') : say('Restaurer', 'Restore')}</button>
         <button type="button" title={say('Supprimer', 'Delete')} aria-label={say('Supprimer', 'Delete')} onClick={() => remove(version.id)}>{confirm === version.id ? say('Supprimer ?', 'Delete?') : <Icon name="trash" size={12} />}</button>
       </div>
     </div>
   ))}
   </>
 )}
        {tab === 'reserve' && (
          <>
   <button type="button" className="drafts-take" onMouseDown={(event) => event.preventDefault()} onClick={toReserve}>{say('Mettre la sélection en réserve', 'Move selection to reserve')}</button>
   <button type="button" className="drafts-new" onClick={() => controller.setFragments([{ id: newId(), title: '', text: '' }, ...fragments])}>
     <Icon name="plus" size={12} /> {say('Nouveau fragment', 'New fragment')}
   </button>
   {undo && <button type="button" className="drafts-undo" onClick={cancelLast}>{say('Annuler', 'Undo')}</button>}
   <p className="notes-panel-hint">{say('Texte simple, ni exporté ni compté.', 'Plain text, neither exported nor counted.')}</p>
   {fragments.map((fragment) => (
     <div key={fragment.id} className="drafts-item drafts-fragment">
       <input className="drafts-input" defaultValue={fragment.title} maxLength={200} placeholder={say('Titre (facultatif)', 'Title (optional)')} onBlur={(event) => { if (event.target.value !== fragment.title) patch(fragment.id, { title: event.target.value }); }} onKeyDown={(event) => event.stopPropagation()} />
<textarea className="drafts-input drafts-text" key={fragment.id + fragment.text.length} defaultValue={fragment.text} placeholder={say('Texte', 'Text')} onBlur={(event) => { if (event.target.value !== fragment.text) patch(fragment.id, { text: event.target.value, html: undefined }); }} onKeyDown={(event) => event.stopPropagation()} />
       <div className="drafts-actions">
  <button type="button" className="drafts-insert" disabled={!fragment.text} onMouseDown={(event) => event.preventDefault()} onClick={() => insert(fragment)}>{say('Insérer ici', 'Insert here')}</button>
         <button type="button" title={say('Supprimer', 'Delete')} aria-label={say('Supprimer', 'Delete')} onClick={() => remove(fragment.id)}>{confirm === fragment.id ? say('Supprimer ?', 'Delete?') : <Icon name="trash" size={12} />}</button>
</div>
     </div>
   ))}
          </>
        )}
      </div>
      {shown && (
        <Modal open title={nameOf(shown.version) + ' · ' + date(shown.version.created)} width="min(760px, 95vw)" onCancel={() => setShown(null)} footer={<button type="button" onClick={() => setShown(null)}>{say('Fermer', 'Close')}</button>}>
   {shown.compare && <p className="notes-panel-hint">{say('Vert : ajouté depuis cette version. Rouge : retiré depuis.', 'Green: added since this version. Red: removed since.')}</p>}
          <div className="drafts-reader">
   {shown.compare
     ? compareParagraphs(paragraphsOf(shown.version), current()).map((line, index) => <p key={index} className={'drafts-' + line.kind}>{line.text}</p>)
     : paragraphsOf(shown.version).map((text, index) => <p key={index}>{text}</p>)}
   </div>
        </Modal>
      )}
    </aside>
  );
}
