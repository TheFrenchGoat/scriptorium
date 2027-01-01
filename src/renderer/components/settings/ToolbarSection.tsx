// src/renderer/components/settings/ToolbarSection.tsx
// Parametres, onglet « Barre d'outils » : afficher, masquer et deplacer les blocs.
// Chaque choix s'applique tout de suite a la barre.
import { useState, type ReactElement } from 'react';
import { useI18n } from '../../i18n';
import {
  moveToolbarItem,
  SIMPLE_HIDDEN,
  toolbarHidden,
  toolbarOrder,
  type ToolbarItem,
  type ToolbarItemId,
  type ToolbarZone
} from '../../lib/toolbar-layout';
import type { EditorPrefs } from '../../../shared/types';
import { Icon } from '../common/Icon';
import './toolbar-section.css';

interface ToolbarSectionProps {
  prefs: EditorPrefs;
  onChange: (patch: Partial<EditorPrefs>) => void;
}

/** Bloc sous la souris, dans la meme zone. */
function itemUnder(x: number, y: number, zone: ToolbarZone): ToolbarItemId | null {
  const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('.toolbar-choice-zone[data-zone="' + zone + '"] li');
  return (row?.dataset.item as ToolbarItemId | undefined) ?? null;
}

export function ToolbarSection({ prefs, onChange }: ToolbarSectionProps): ReactElement {
  const { lang } = useI18n();
  const en = lang === 'en';
  const hidden = toolbarHidden(prefs.toolbarHidden);
  const savedOrder = toolbarOrder(prefs.toolbarOrder);

  // Glisser a la poignee : un trait montre la place, l'ordre change au lacher.
  const [drag, setDrag] = useState<{ id: ToolbarItemId; over: ToolbarItemId | null } | null>(null);
  const place = (id: ToolbarItemId): number => savedOrder.findIndex((item) => item.id === id);

  const saveOrder = (next: ToolbarItem[]): void => onChange({ toolbarOrder: next.map((item) => item.id) });

  const toggle = (id: ToolbarItemId): void => {
    const next = new Set(hidden);
    if (!next.delete(id)) next.add(id);
    onChange({ toolbarHidden: [...next] });
  };

  const mark = (id: ToolbarItemId): string | undefined => {
    if (!drag) return undefined;
    if (drag.id === id) return 'is-dragging';
    if (drag.over !== id) return undefined;
    return place(drag.id) > place(id) ? 'is-above' : 'is-below';
  };

  const zone = (name: ToolbarZone, title: string): ReactElement => {
    const items = savedOrder.filter((item) => item.zone === name);
    return (
      <div className="toolbar-choice-zone" data-zone={name}>
        <h5>{title}</h5>
 <ul>
   {items.map((item, index) => {
     const label = en ? item.en : item.fr;
     const step = (delta: number): void => saveOrder(moveToolbarItem(savedOrder, item.id, items[index + delta].id));
     return (
<li
  key={item.id}
         data-item={item.id}
                className={mark(item.id)}
       >
         <span
    className="toolbar-choice-grip"
    title={en ? 'Drag to move' : 'Glisser pour déplacer'}
    onPointerDown={(event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({ id: item.id, over: null });
    }}
    onPointerMove={(event) => {
      if (drag) setDrag({ id: drag.id, over: itemUnder(event.clientX, event.clientY, name) });
           }}
           onPointerUp={(event) => {
      if (!drag) return;
      const over = itemUnder(event.clientX, event.clientY, name);
      setDrag(null);
      if (over && over !== drag.id) saveOrder(moveToolbarItem(savedOrder, drag.id, over));
           }}
    onPointerCancel={() => setDrag(null)}
         >
           <Icon name="grip" size={14} />
  </span>
  <label>
    <input type="checkbox" checked={!hidden.has(item.id)} onChange={() => toggle(item.id)} />
           <span>
      {label}
      {item.only && (
        <small>{item.only === 'novel' ? (en ? 'novels' : 'romans') : (en ? 'screenplays' : 'scénarios')}</small>
      )}
           </span>
  </label>
  <button type="button" disabled={index === 0} onClick={() => step(-1)}
    title={en ? 'Move towards the left of the bar' : 'Vers la gauche de la barre'}
    aria-label={(en ? 'Move left: ' : 'Vers la gauche : ') + label}>
    <Icon name="chevronUp" size={14} />
         </button>
         <button type="button" disabled={index === items.length - 1} onClick={() => step(1)}
           title={en ? 'Move towards the right of the bar' : 'Vers la droite de la barre'}
           aria-label={(en ? 'Move right: ' : 'Vers la droite : ') + label}>
    <Icon name="chevronDown" size={14} />
  </button>
       </li>
     );
   })}
        </ul>
      </div>
    );
  };

  const isSimple = hidden.size === SIMPLE_HIDDEN.length && SIMPLE_HIDDEN.every((id) => hidden.has(id));
  const untouched = hidden.size === 0 && savedOrder.every((item, index) => item === toolbarOrder(undefined)[index]);

  return (
    <div className="settings-section toolbar-choice">
      <h4 className="settings-section-title">{en ? 'Toolbar' : 'Barre d’outils'}</h4>
      <p className="toolbar-choice-hint">
        {en
   ? 'Untick a button to hide it, and move it with the handle or the arrows. Keyboard shortcuts keep working for hidden buttons.'
          : 'Décochez un bouton pour le masquer, et déplacez-le avec la poignée ou les flèches. Les raccourcis clavier des boutons masqués continuent de marcher.'}
      </p>

      <div className="toolbar-choice-presets">
 <button type="button" className={hidden.size === 0 ? 'settings-choice-btn active' : 'settings-choice-btn'}
   onClick={() => onChange({ toolbarHidden: [] })}>
          {en ? 'Full bar' : 'Barre complète'}
        </button>
 <button type="button" className={isSimple ? 'settings-choice-btn active' : 'settings-choice-btn'}
   onClick={() => onChange({ toolbarHidden: [...SIMPLE_HIDDEN] })}>
          {en ? 'Simple bar' : 'Barre simple'}
        </button>
 <button type="button" className="settings-choice-btn" disabled={untouched}
   onClick={() => onChange({ toolbarHidden: [], toolbarOrder: [] })}>
   {en ? 'Back to default' : 'Rétablir l’origine'}
        </button>
      </div>

      <div className="toolbar-choice-zones">
 {zone('left', en ? 'On the left: text' : 'À gauche : le texte')}
        {zone('right', en ? 'On the right: tools' : 'À droite : les outils')}
      </div>
    </div>
  );
}
