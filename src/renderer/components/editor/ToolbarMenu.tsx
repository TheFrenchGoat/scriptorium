// Clic droit sur la barre d'outils : masquer le bouton vise, ou ouvrir la personnalisation.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../i18n';
import { TOOLBAR_ITEMS, type ToolbarItemId } from '../../lib/toolbar-layout';
import { Icon } from '../common/Icon';

export interface ToolbarMenuPlace {
  x: number;
  y: number;
  item: ToolbarItemId | null;
}

interface ToolbarMenuProps {
  place: ToolbarMenuPlace;
  onHide: (id: ToolbarItemId) => void;
  onCustomize: () => void;
  onClose: () => void;
}

export function ToolbarMenu({ place, onHide, onCustomize, onClose }: ToolbarMenuProps): React.ReactElement {
  const { lang } = useI18n();
  const en = lang === 'en';
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [left, setLeft] = useState(place.x);
  const item = TOOLBAR_ITEMS.find((entry) => entry.id === place.item);

  useLayoutEffect(() => {
    const width = menuRef.current?.getBoundingClientRect().width ?? 0;
    setLeft(Math.max(8, Math.min(place.x, window.innerWidth - width - 8)));
  }, [place]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);

  const choose = (action: () => void): void => {
    onClose();
    action();
  };

  return createPortal(
    <>
      <div className="toolbar-menu-screen" onMouseDown={(event) => { event.preventDefault(); onClose(); }}
        onContextMenu={(event) => { event.preventDefault(); onClose(); }} />
      <div ref={menuRef} className="wb-explorer-menu ui-popmenu toolbar-menu" role="menu" style={{ left, top: place.y }}
        onMouseDown={(event) => event.preventDefault()} onContextMenu={(event) => event.preventDefault()}>
        {item && (
   <button type="button" role="menuitem" onClick={() => choose(() => onHide(item.id))}>
     <Icon name="eyeOff" size={14} />
     <span>{(en ? 'Hide: ' : 'Masquer : ') + (en ? item.en : item.fr)}</span>
   </button>
 )}
        <button type="button" role="menuitem" onClick={() => choose(onCustomize)}>
          <Icon name="settings" size={14} />
          <span>{en ? 'Customize the toolbar…' : 'Personnaliser la barre d’outils…'}</span>
        </button>
      </div>
    </>,
    document.body
  );
}
