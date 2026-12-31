// src/renderer/components/common/Icon.tsx
// Icones de l interface (lot G2) : petits dessins SVG traces dans le code,
// sans bibliotheque. Le trait prend la couleur du texte (currentColor) : les
// icones suivent donc le theme. Elles sont decoratives (aria-hidden) : le
// bouton qui les contient garde son title ou son aria-label.

import React from 'react';

export type IconName =
  | 'undo'
  | 'redo'
  | 'minus'
  | 'plus'
  | 'close'
  | 'check'
  | 'chevronDown'
  | 'chevronUp'
  | 'chevronRight'
  | 'chevronLeft'
  | 'arrowLeft'
  | 'arrowRight'
  | 'pencil'
  | 'trash'
  | 'folder'
  | 'more'
  | 'warning'
  | 'play'
  | 'pause'
  | 'previous'
  | 'next'
  | 'swapVertical'
  | 'fitView'
  | 'externalLink'
  | 'search'
  | 'replace'
  | 'clapperboard'
  | 'book'
  | 'lock'
  | 'eye'
  | 'eyeOff'
  | 'layers'
  | 'mask'
  | 'grip'
  | 'unlock'
  | 'target'
  | 'importFile'
  | 'exportFile'
  | 'settings'
  | 'workshop'
  | 'cards'
  | 'relations'
  | 'timeline'
  | 'notes'
  | 'stats'
  | 'refresh'
  | "copy"
  | "wbFolder"
  | "filter"
  | "home"
  | 'stopwatch'
  | 'dictionary'
  | 'glasses';

// Traces sur une grille de 24 x 24.
const ICON_PATHS: Record<IconName, string> = {
  glasses: 'M3 15A4 4 0 1 0 11 15A4 4 0 1 0 3 15ZM13 15A4 4 0 1 0 21 15A4 4 0 1 0 13 15ZM11 14.2C11.6 13.6 12.4 13.6 13 14.2M3.2 14L5.5 6H7.5M20.8 14L18.5 6H16.5',
  stopwatch: 'M12 6A8 8 0 1 0 12 22A8 8 0 1 0 12 6ZM12 14V10M9.5 2H14.5M12 2V6M18.5 7.5L20 6',
  dictionary: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19V21H6.5A1.5 1.5 0 0 1 5 19.5ZM5 19.5A1.5 1.5 0 0 1 6.5 18H19M9 14L12 7L15 14M10.1 11.5H13.9',
  home: "M4 11L12 4L20 11M6 9.5V20H18V9.5M10 20V14H14V20",
  filter: "M4 5H20L14 12.5V19L10 17V12.5Z",
  wbFolder: "M3 6.5A1.5 1.5 0 0 1 4.5 5H9L11 7.5H19.5A1.5 1.5 0 0 1 21 9V17.5A1.5 1.5 0 0 1 19.5 19H4.5A1.5 1.5 0 0 1 3 17.5Z",
  copy: 'M9 9H19A1 1 0 0 1 20 10V20A1 1 0 0 1 19 21H9A1 1 0 0 1 8 20V10A1 1 0 0 1 9 9ZM5 15H4.5A1.5 1.5 0 0 1 3 13.5V4.5A1.5 1.5 0 0 1 4.5 3H13.5A1.5 1.5 0 0 1 15 4.5V5',
  undo: 'M9 14L4 9L9 4M4 9H14.5A5.5 5.5 0 0 1 14.5 20H11',
  redo: 'M15 14L20 9L15 4M20 9H9.5A5.5 5.5 0 0 0 9.5 20H13',
  minus: 'M5 12H19',
  plus: 'M12 5V19M5 12H19',
  close: 'M6 6L18 18M18 6L6 18',
  check: 'M5 12.5L10 17.5L19 7',
  chevronDown: 'M6 9L12 15L18 9',
  chevronUp: 'M6 15L12 9L18 15',
  chevronRight: 'M9 6L15 12L9 18',
  chevronLeft: 'M15 6L9 12L15 18',
  arrowLeft: 'M19 12H5M11 6L5 12L11 18',
  arrowRight: 'M5 12H19M13 6L19 12L13 18',
  pencil: 'M4 20H8L19 9L15 5L4 16ZM13 7L17 11',
  trash: 'M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16',
  folder: 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9.5L11.5 7.5H19.5A1.5 1.5 0 0 1 21 9V17.5A1.5 1.5 0 0 1 19.5 19H4.5A1.5 1.5 0 0 1 3 17.5Z',
  more: 'M11 5A1 1 0 1 0 13 5A1 1 0 1 0 11 5ZM11 12A1 1 0 1 0 13 12A1 1 0 1 0 11 12ZM11 19A1 1 0 1 0 13 19A1 1 0 1 0 11 19Z',
  warning: 'M12 3L22 20H2ZM12 9V13.5M12 17H12.01',
  play: 'M7 4.5V19.5L19 12Z',
  pause: 'M8 5V19M16 5V19',
  previous: 'M6 5V19M19 5.5L9 12L19 18.5Z',
  next: 'M18 5V19M5 5.5L15 12L5 18.5Z',
  swapVertical: 'M7 20V4M3 8L7 4L11 8M17 4V20M13 16L17 20L21 16',
  fitView: 'M14 4H20V10M20 4L13 11M10 20H4V14M4 20L11 13',
  externalLink: 'M14 4H20V10M20 4L11 13M18 14V19A1 1 0 0 1 17 20H5A1 1 0 0 1 4 19V7A1 1 0 0 1 5 6H10',
  search: 'M10.5 4A6.5 6.5 0 1 0 10.5 17A6.5 6.5 0 1 0 10.5 4ZM15.5 15.5L20 20',
  replace: 'M4 8H18M14 4L18 8L14 12M20 16H6M10 12L6 16L10 20',
  clapperboard: 'M4 11H20V19A1 1 0 0 1 19 20H5A1 1 0 0 1 4 19ZM4 11L3.3 7.5L18.8 4.5L19.5 8ZM8 6.6L9.5 9.9M13 5.6L14.5 9',
  book: 'M12 7V20M12 7C10 5.5 7 5 3 5V18C7 18 10 18.5 12 20C14 18.5 17 18 21 18V5C17 5 14 5.5 12 7Z',
  lock: 'M6 11H18V20H6ZM8 11V8A4 4 0 0 1 16 8V11',
  eye: 'M2 12C4.5 7 8 5 12 5C16 5 19.5 7 22 12C19.5 17 16 19 12 19C8 19 4.5 17 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12Z',
  mask: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 3V21M12 8H20M12 12H21M12 16H20',
  layers: 'M12 3L21 8L12 13L3 8ZM3 12L12 17L21 12M3 16L12 21L21 16',
  grip: 'M9 6H9.01M15 6H15.01M9 12H9.01M15 12H15.01M9 18H9.01M15 18H15.01',
  eyeOff: 'M2 12C4.5 7 8 5 12 5C16 5 19.5 7 22 12C19.5 17 16 19 12 19C8 19 4.5 17 2 12ZM4 4L20 20',
  unlock: 'M6 11H18V20H6ZM8 11V8A4 4 0 0 1 15.5 6',
  target: 'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12ZM7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12ZM11 12A1 1 0 1 0 13 12A1 1 0 1 0 11 12Z',
  importFile: 'M12 3V15M7 10L12 15L17 10M4 15V19A1 1 0 0 0 5 20H19A1 1 0 0 0 20 19V15',
  exportFile: 'M12 15V3M7 8L12 3L17 8M4 15V19A1 1 0 0 0 5 20H19A1 1 0 0 0 20 19V15',
  settings: 'M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7ZM12 10A2 2 0 1 0 12 14A2 2 0 1 0 12 10ZM12 3.5V7M12 17V20.5M3.5 12H7M17 12H20.5M6 6L8.5 8.5M15.5 15.5L18 18M6 18L8.5 15.5M15.5 8.5L18 6',
  workshop: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  cards: 'M7 8H19A1 1 0 0 1 20 9V19A1 1 0 0 1 19 20H7A1 1 0 0 1 6 19V9A1 1 0 0 1 7 8ZM4 16V5A1 1 0 0 1 5 4H16',
  relations: 'M4 6A2 2 0 1 0 8 6A2 2 0 1 0 4 6ZM16 6A2 2 0 1 0 20 6A2 2 0 1 0 16 6ZM10 18A2 2 0 1 0 14 18A2 2 0 1 0 10 18ZM8 6H16M6.9 7.8L11.1 16.2M17.1 7.8L12.9 16.2',
  timeline: 'M3 12H21M7 8V16M12 10V14M17 8V16',
  notes: 'M6 3H14L19 8V20A1 1 0 0 1 18 21H6A1 1 0 0 1 5 20V4A1 1 0 0 1 6 3ZM14 3V8H19M8.5 12.5H15.5M8.5 16.5H15.5',
  stats: 'M4 20H20M7 20V12M12 20V5M17 20V9',
  refresh: 'M21 12A9 9 0 1 1 12 3C14.52 3 16.93 4 18.74 5.74L21 8M21 3V8H16'
};

export interface IconProps {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 17 }: IconProps): React.ReactElement {
  return (
    <svg
      className="ui-icon"
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
