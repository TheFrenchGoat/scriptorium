// src/renderer/components/common/PopMenu.tsx
// Bouton « ... » qui ouvre un petit menu d'actions, a utiliser partout ou il
// faudrait sinon aligner plusieurs icones. Meme aspect que le clic droit de
// l'atelier. Clavier : fleches, Entree, Echap.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useExclusiveDropdown } from "../../lib/wb-workspace";
import { Icon, type IconName } from "./Icon";

export interface PopMenuEntry {
  label: string;
  action: () => void;
  icon?: IconName;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

interface PopMenuProps {
  label: string;
  entries: PopMenuEntry[];
  className?: string;
  id?: string;
  size?: number;
}

const GAP = 4;
const MARGIN = 8;

export function PopMenu({ label, entries, className, id, size = 14 }: PopMenuProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<React.CSSProperties>({ visibility: "hidden" });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useExclusiveDropdown(open, () => setOpen(false));

  // Sous le bouton, aligne a droite ; au-dessus s'il manque de place.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const button = buttonRef.current;
    if (!open || !menu || !button) return;
    const anchor = button.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    const below = anchor.bottom + GAP + box.height <= window.innerHeight - MARGIN;
    const top = below ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - GAP - box.height);
    const left = Math.min(Math.max(MARGIN, anchor.right - box.width), window.innerWidth - box.width - MARGIN);
    setPlace({ top, left });
    menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent): void => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    const onScroll = (): void => setOpen(false);
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    if (buttons.length === 0) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(at + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length].focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        className={"ui-popmenu-btn" + (open ? " is-open" : "") + (className ? " " + className : "")}
        title={label}
        aria-label={label}
        aria-haspopup="menu"
 aria-expanded={open}
        onClick={(event) => {
   event.stopPropagation();
   setPlace({ visibility: "hidden" });
   setOpen(!open);
        }}
      >
        <Icon name="more" size={size} />
      </button>
      {open && createPortal(
        <div ref={menuRef} className="wb-explorer-menu ui-popmenu" role="menu" aria-label={label} style={place} onKeyDown={onKeyDown}>
   {entries.map((entry) => (
     <button
key={entry.label}
       type="button"
       role="menuitem"
       disabled={entry.disabled}
       className={(entry.danger ? "is-danger" : "") + (entry.className ? " " + entry.className : "")}
       onClick={(event) => {
  event.stopPropagation();
  setOpen(false);
         entry.action();
       }}
     >
{entry.icon && <Icon name={entry.icon} size={14} />}
       <span>{entry.label}</span>
     </button>
   ))}
        </div>,
        document.body
      )}
    </>
  );
}
