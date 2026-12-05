// src/renderer/components/editor/modals/GlobalSearchModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import { Modal } from '../../common/Modal';
import { debounce } from '../../../lib/dom';
import { runGlobalSearch, selectFirstMatchIn, splitSnippet, type SearchResult } from '../../../lib/search';
import type { EditorController } from '../useEditorController';

// Ouverture d'un resultat (lot R3) : essais et delai pour selectionner le passage.
const REVEAL_TRIES = 20;
const REVEAL_DELAY = 80;

export interface GlobalSearchModalProps {
  open: boolean;
  controller: EditorController;
  onClose: () => void;
}

export function GlobalSearchModal({ open, controller, onClose }: GlobalSearchModalProps): React.ReactElement {
  const { t } = useI18n();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const runSearch = useRef(
    debounce((value: string) => {
      setResults(value.trim() ? runGlobalSearch(controller.data(), value) : []);
    }, 250)
  ).current;

  useEffect(() => {
    if (open) {
      setTerm('');
      setResults(null);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const onOpenResult = (result: SearchResult) => {
    const searched = term;
    controller.openItem(result.name, result.type);
    onClose();
    if (result.type !== 'chapter' || !searched.trim()) return;
    // Lot R3 : le passage trouve est selectionne dans le chapitre, avec la
    // meme regle que la liste (apostrophes et espaces equivalentes).
    // Remplace window.find, deprecie et sans cette tolerance.
    let tries = 0;
    const attempt = () => {
      tries += 1;
      const editorEl = document.getElementById('editor');
      const tab = document.querySelector('#tabs [role="tab"][aria-selected="true"]');
      const shown = !tab || (tab.textContent || '').includes(result.name);
      let done = false;
      if (editorEl && editorEl.isConnected && (shown || tries >= REVEAL_TRIES)) {
        try {
          done = selectFirstMatchIn(editorEl, searched);
        } catch {
          done = false;
        }
      }
      if (!done && tries < REVEAL_TRIES) window.setTimeout(attempt, REVEAL_DELAY);
    };
    window.setTimeout(attempt, REVEAL_DELAY);
  };

  const iconFor = (result: SearchResult): string => {
    if (result.type === 'chapter') return '';
    const wbEntry = controller.data().world[result.name];
    if (wbEntry) return wbEntry.icon || controller.registry.categoryFor(wbEntry.wbType).icon || '📝';
    return '📝';
  };

  /**
   * Libellé visible d'un résultat. Pour une fiche World Building (format 2),
   * result.name contient l'identifiant stable de la fiche : on affiche donc
   * son nom actuel à la place.
   */
  const labelFor = (result: SearchResult): string => {
    if (result.type === 'chapter') return result.name;
    const wbEntry = controller.data().world[result.name];
    return wbEntry?.name || result.name;
  };

  return (
    <Modal
      open={open}
      title={t('globalSearchModalTitle')}
      width={620}
      onCancel={onClose}
      footer={<button onClick={onClose}>{t('close')}</button>}
    >
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        placeholder={t('globalSearchPlaceholder')}
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          runSearch(e.target.value);
        }}
      />
      <ul
        className="item-list"
        style={{
          maxHeight: 360,
          margin: '15px 0 20px',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          listStyle: 'none'
        }}
      >
        {results === null ? (
          <li style={{ padding: 15, color: 'var(--text-muted)' }}>{t('globalSearchHint')}</li>
        ) : results.length === 0 ? (
          <li style={{ padding: 15, color: 'var(--text-muted)' }}>{t('globalSearchNoResults')}</li>
        ) : (
          results.map((result) => (
            <li
              key={`${result.type}:${result.name}`}
              className="search-result"
              onClick={() => onOpenResult(result)}
            >
              <div className="search-result-header">
                <span className="search-result-name">
                  {iconFor(result) ? iconFor(result) + ' ' : ''}{labelFor(result)}
                </span>
                <span className="search-result-count">{t('occurrences', { count: result.count })}</span>
              </div>
              {result.snippets.map((snippet, i) => (
                <div className="search-result-snippet" key={i}>
                  {splitSnippet(snippet, term).map((part, j) =>
                    part.match ? <mark key={j}>{part.text}</mark> : <React.Fragment key={j}>{part.text}</React.Fragment>
                  )}
                </div>
              ))}
            </li>
          ))
        )}
      </ul>
    </Modal>
  );
}
