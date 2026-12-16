// src/renderer/components/common/SearchSelect.tsx
// Lot I5 : menu de choix avec recherche, aux couleurs du theme.
// Meme aspect que Select (bouton ui-select-btn), avec en plus :
// - une case de recherche en haut de la liste (accents et majuscules ignores) ;
// - des groupes (titres non selectionnables) ;
// - une icone ou une petite photo devant chaque choix.
// Clavier : la case de recherche recoit le focus ; fleches haut et bas pour
// se deplacer, Entree pour valider, Echap pour fermer la liste seulement,
// Tab pour sortir. La liste est rendue dans body (portail), en position fixe.

import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { createPortal } from "react-dom";
import { useExclusiveDropdown } from "../../lib/wb-workspace";
import { Icon } from "./Icon";
import { WbIconContent } from "./WbItemIcon";

export interface SearchSelectOption {
  value: string;
  label: string;
  // Emoji affiche avant le libelle.
  icon?: string;
  // Petite photo (URL de donnees) affichee a la place de l emoji.
  image?: string;
  // Titre du groupe ; les options d un meme groupe doivent se suivre.
  group?: string;
}

export interface SearchSelectProps {
  value: string;
  options: SearchSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  // Texte du bouton quand aucun choix ne correspond a la valeur.
  placeholder?: string;
  searchPlaceholder?: string;
  // Texte affiche quand la recherche ne trouve rien.
  emptyText?: string;
  disabled?: boolean;
  id?: string;
}

const PANEL_MAX_HEIGHT = 340;
const PANEL_MIN_WIDTH = 220;
const PANEL_GAP = 4;
const SCREEN_MARGIN = 8;
const ACCENTS = new RegExp("[" + String.fromCharCode(0x300) + "-" + String.fromCharCode(0x36f) + "]", "g");

function fold(text: string): string {
  return text.normalize("NFD").replace(ACCENTS, "").toLowerCase();
}

function OptionIcon({ icon, image }: { icon?: string; image?: string }): React.ReactElement | null {
  if (!icon && !image) return null;
  return (
    <span className="ui-select-icon">
      <WbIconContent icon={icon || ""} image={image} />
    </span>
  );
}

export function SearchSelect({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled = false,
  id
}: SearchSelectProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [panelStyle, setPanelStyle] = useState<CSSProperties | null>(null);
  // Lot W6 : la liste suit le bouton quand la page defile.
  const [layoutTick, setLayoutTick] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  // Un seul menu ouvert a la fois dans toute l application.
  useExclusiveDropdown(open, () => setOpen(false));

  const selected = options.find((option) => option.value === value);
  const needle = fold(query.trim());
  const visible = needle ? options.filter((option) => fold(option.label).includes(needle)) : options;
  const active = visible.length === 0 ? -1 : Math.min(highlight, visible.length - 1);
  const panelShown = open && panelStyle !== null;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  // Position de la liste, calculee d apres le bouton.
  useLayoutEffect(() => {
    if (!open) {
      setPanelStyle(null);
      return;
    }
    const place = (): void => {
      const button = buttonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - PANEL_GAP - SCREEN_MARGIN;
      const spaceAbove = rect.top - PANEL_GAP - SCREEN_MARGIN;
      const wanted = Math.min(PANEL_MAX_HEIGHT, options.length * 34 + 60);
      const openAbove = spaceBelow < wanted && spaceAbove > spaceBelow;
      const room = openAbove ? spaceAbove : spaceBelow;
      const width = Math.max(rect.width, PANEL_MIN_WIDTH);
      const left = Math.max(SCREEN_MARGIN, Math.min(rect.left, window.innerWidth - width - SCREEN_MARGIN));
      const style: CSSProperties = {
        left,
        width,
        maxHeight: Math.max(120, Math.min(PANEL_MAX_HEIGHT, room))
      };
      if (openAbove) {
        style.bottom = window.innerHeight - rect.top + PANEL_GAP;
      } else {
        style.top = rect.bottom + PANEL_GAP;
      }
      setPanelStyle(style);
    };
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
    };
  }, [open, options.length, layoutTick]);

  // La case de recherche recoit le focus des que la liste est affichee.
  useEffect(() => {
    if (panelShown) inputRef.current?.focus({ preventScroll: true });
  }, [panelShown]);

  // Fermeture : clic en dehors, ou defilement de la page.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      setQuery("");
    };
    const onScroll = (event: Event): void => {
      const target = event.target;
      if (target instanceof Node && panelRef.current?.contains(target)) return;
      // Lot W6 : la liste suit le bouton ; elle ne se ferme que s il sort de l ecran.
      const button = buttonRef.current;
      const rect = button ? button.getBoundingClientRect() : null;
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setOpen(false);
        setQuery("");
        return;
      }
      setLayoutTick((tick) => tick + 1);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  // L option en surbrillance reste visible dans la liste.
  useEffect(() => {
    if (!open || active < 0) return;
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-index]") ?? []);
    const element = items.find((item) => item.dataset.index === String(active));
    element?.scrollIntoView({ block: "nearest" });
  }, [open, active, panelStyle]);

  function openList(): void {
    if (disabled || options.length === 0) return;
    const index = options.findIndex((option) => option.value === value);
    setQuery("");
    setHighlight(index >= 0 ? index : 0);
    setOpen(true);
  }

  function close(focusButton: boolean): void {
    setOpen(false);
    setQuery("");
    if (focusButton) buttonRef.current?.focus({ preventScroll: true });
  }

  function choose(index: number): void {
    const option = visible[index];
    if (!option) return;
    if (option.value !== value) onChange(option.value);
    close(true);
  }

  function handleButtonKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) openList();
    }
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>): void {
    const count = visible.length;
    if (event.key === "Escape") {
      // La fiche, la fenetre ou l atelier ne se ferment pas en meme temps.
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (count === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((Math.max(0, active) + step + count) % count);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      choose(active);
      return;
    }
    if (event.key === "Tab") {
      close(false);
    }
  }

  return (
    <div ref={rootRef} className={"ui-select ui-select-block ui-search-select" + (open ? " open" : "")}>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        className="ui-select-btn"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (open) {
            close(false);
          } else {
            openList();
          }
        }}
        onKeyDown={handleButtonKeyDown}
      >
        {selected ? <OptionIcon icon={selected.icon} image={selected.image} /> : null}
        <span className={"ui-select-label" + (selected ? "" : " ui-ss-placeholder")}>
          {selected ? selected.label : placeholder || String.fromCharCode(160)}
        </span>
        <span className="ui-select-chevron" aria-hidden="true"><Icon name="chevronDown" size={12} /></span>
      </button>

      {open &&
        panelStyle &&
        createPortal(
          <div ref={panelRef} className="ui-select-list ui-ss-panel" style={panelStyle}>
            <input
              ref={inputRef}
              type="text"
              className="ui-ss-input"
              value={query}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder || ariaLabel}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setQuery(event.target.value);
                setHighlight(0);
              }}
              onKeyDown={handleInputKeyDown}
            />
            <ul ref={listRef} className="ui-ss-list" role="listbox" aria-label={ariaLabel}>
              {visible.length === 0 && (
                <li className="ui-ss-empty" role="presentation">{emptyText || ""}</li>
              )}
              {visible.map((option, index) => {
                const previous = index > 0 ? visible[index - 1] : undefined;
                const showGroup = Boolean(option.group) && (!previous || previous.group !== option.group);
                const isSelected = option.value === value;
                const optionClass =
                  "ui-select-option" + (isSelected ? " selected" : "") + (index === active ? " highlighted" : "");
                return (
                  <React.Fragment key={option.value}>
                    {showGroup && (
                      <li className="ui-ss-group" role="presentation">{option.group}</li>
                    )}
                    <li
                      className={optionClass}
                      role="option"
                      aria-selected={isSelected}
                      data-index={index}
                      onMouseEnter={() => setHighlight(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(index)}
                    >
                      <span className="ui-select-check" aria-hidden="true">
                        {isSelected ? <Icon name="check" size={12} /> : null}
                      </span>
                      <OptionIcon icon={option.icon} image={option.image} />
                      <span className="ui-select-label">{option.label}</span>
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
}
