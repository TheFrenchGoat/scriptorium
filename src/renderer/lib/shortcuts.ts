// Raccourcis clavier modifiables. Le choix est garde sur cet ordinateur.
export type ShortcutId = 'save' | 'bold' | 'italic' | 'underline' | 'left' | 'center' | 'right' | 'justify' | 'replace' | 'globalSearch' | 'comment' | 'focus' | 'dico';

export interface ShortcutDef { id: ShortcutId; fr: string; en: string; combo: string; key: string }

export const SHORTCUT_DEFS: readonly ShortcutDef[] = [
  { id: 'save', fr: 'Enregistrer', en: 'Save', combo: 'Ctrl+S', key: 's' },
  { id: 'bold', fr: 'Gras', en: 'Bold', combo: 'Ctrl+B', key: 'b' },
  { id: 'italic', fr: 'Italique', en: 'Italic', combo: 'Ctrl+I', key: 'i' },
  { id: 'underline', fr: 'Soulign\u00e9', en: 'Underline', combo: 'Ctrl+U', key: 'u' },
  { id: 'left', fr: 'Aligner \u00e0 gauche', en: 'Align left', combo: 'Ctrl+L', key: 'l' },
  { id: 'center', fr: 'Centrer', en: 'Center', combo: 'Ctrl+E', key: 'e' },
  { id: 'right', fr: 'Aligner \u00e0 droite', en: 'Align right', combo: 'Ctrl+R', key: 'r' },
  { id: 'justify', fr: 'Justifier', en: 'Justify', combo: 'Ctrl+J', key: 'j' },
  { id: 'replace', fr: 'Rechercher / Remplacer', en: 'Find / Replace', combo: 'Ctrl+F', key: 'f' },
  { id: 'globalSearch', fr: 'Recherche globale', en: 'Global search', combo: 'Ctrl+Shift+F', key: 'f' },
  { id: 'comment', fr: 'Ajouter un commentaire', en: 'Add a comment', combo: 'Ctrl+Alt+M', key: '' },
  { id: 'focus', fr: 'Mode concentration', en: 'Focus mode', combo: 'F11', key: '' },
  { id: 'dico', fr: 'Dictionnaire', en: 'Dictionary', combo: 'Ctrl+D', key: '' }
];

// Gardes pour le systeme : presse-papiers, annuler, retablir, zoom, rechargement, console.
const RESERVED = ['Ctrl+C', 'Ctrl+X', 'Ctrl+V', 'Ctrl+A', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+Shift+Z', 'Ctrl+Shift+V', 'Ctrl+Shift+I', 'Ctrl+0', 'Ctrl+W', 'F5', 'F12'];
const STORAGE = 'scriptorium.shortcuts';

export interface KeyLike { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; key: string; code: string }

export function comboFrom(event: KeyLike): string | null {
  const ctrl = event.ctrlKey || event.metaKey;
  const fn = /^F([1-9]|1[0-2])$/.test(event.key);
  if (!fn && !ctrl) return null;
  let base = '';
  if (fn) base = event.key;
  else if (/^[a-z]$/i.test(event.key)) base = event.key.toUpperCase();
  else if (!event.altKey && /^Digit[0-9]$/.test(event.code)) base = event.code.slice(5);
  else if (event.key.length !== 1 && /^Key[A-Z]$/.test(event.code)) base = event.code.slice(3);
  if (!base) return null;
  return (ctrl ? 'Ctrl+' : '') + (event.altKey ? 'Alt+' : '') + (event.shiftKey ? 'Shift+' : '') + base;
}

let custom: Partial<Record<ShortcutId, string>> | null = null;
let recording = false;

export function setShortcutRecording(value: boolean): void {
  recording = value;
}

function load(): Partial<Record<ShortcutId, string>> {
  if (custom) return custom;
  custom = {};
  try {
    const raw = JSON.parse(globalThis.localStorage.getItem(STORAGE) ?? '{}') as Record<string, unknown>;
    for (const def of SHORTCUT_DEFS) {
      const value = raw[def.id];
      if (typeof value === 'string' && value.length < 30 && !RESERVED.includes(value)) custom[def.id] = value;
    }
  } catch {
    // Reglage illisible : raccourcis d origine.
  }
  return custom;
}

function store(next: Partial<Record<ShortcutId, string>>): void {
  custom = next;
  try {
    globalThis.localStorage.setItem(STORAGE, JSON.stringify(next));
  } catch {
    // Stockage indisponible : le choix vaut pour cette session.
  }
}

export function shortcutCombo(id: ShortcutId): string {
  return load()[id] ?? SHORTCUT_DEFS.find((def) => def.id === id)?.combo ?? '';
}

export type ShortcutRefusal = { reason: 'reserved' } | { reason: 'used'; by: ShortcutDef };

export function setShortcut(id: ShortcutId, combo: string): ShortcutRefusal | null {
  if (RESERVED.includes(combo)) return { reason: 'reserved' };
  const other = SHORTCUT_DEFS.find((def) => def.id !== id && shortcutCombo(def.id) === combo);
  if (other) return { reason: 'used', by: other };
  store({ ...load(), [id]: combo });
  return null;
}

export function resetShortcuts(): void {
  store({});
}

export function shortcutAction(event: KeyLike): ShortcutId | null {
  const combo = recording ? null : comboFrom(event);
  if (!combo) return null;
  const found = SHORTCUT_DEFS.find((def) => shortcutCombo(def.id) === combo);
  if (found) return found.id;
  // Secours d origine si un autre logiciel capte Ctrl+Alt+M.
  return combo === 'Ctrl+Shift+M' && shortcutCombo('comment') === 'Ctrl+Alt+M' ? 'comment' : null;
}

// Ancienne combinaison liberee : elle ne doit plus rien faire.
export function shortcutFreed(event: KeyLike): boolean {
  const combo = recording ? null : comboFrom(event);
  if (!combo || shortcutAction(event)) return false;
  return SHORTCUT_DEFS.some((def) => def.combo === combo && shortcutCombo(def.id) !== combo);
}

// Lettre d origine de l action demandee, pour le gestionnaire de l editeur.
export function shortcutKey(event: KeyLike, action: ShortcutId | null): string {
  if (action) return SHORTCUT_DEFS.find((def) => def.id === action)?.key ?? '';
  const raw = event.key.toLowerCase();
  return SHORTCUT_DEFS.some((def) => def.key === raw) ? '' : raw;
}
