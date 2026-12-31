// Mot du texte a remplacer depuis le panneau Dictionnaire.

const ZONES = "#editor, [data-screenplay-element-id]";
const NAME = "scriptorium-dico-mot";

export interface DicoTarget { range: Range; word: string; }

export function cleanWord(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "")
    .replace(/^(l|d|j|n|s|t|m|c|qu|jusqu|lorsqu|puisqu)[\u0027\u2019]/i, "")
    .slice(0, 60);
}

const zoneOf = (node: Node): HTMLElement | null =>
  (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>(ZONES) ?? null;

/** Partie d'une plage, comptee en caracteres depuis son debut. */
function part(range: Range, from: number, to: number): Range | null {
  const root = range.commonAncestorContainer;
  const nodes: Text[] = [];
  if (root.nodeType === Node.TEXT_NODE) nodes.push(root as Text);
  else {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) if (range.intersectsNode(node)) nodes.push(node as Text);
  }
  const result = document.createRange();
  let at = 0;
  let started = false;
  for (const node of nodes) {
    const first = node === range.startContainer ? range.startOffset : 0;
    const last = node === range.endContainer ? range.endOffset : node.length;
    const length = last - first;
    if (!started && from < at + length) {
      result.setStart(node, first + from - at);
      started = true;
    }
    if (started && to <= at + length) {
      result.setEnd(node, first + to - at);
      return result;
    }
    at += length;
  }
  return null;
}

/**
 * Selection courante : le mot choisi dans le texte, null s'il n'y en a plus,
 * undefined si la selection est ailleurs (le mot deja retenu reste valable).
 */
export function readTarget(): DicoTarget | null | undefined {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  const zone = zoneOf(range.startContainer);
  if (!zone) return undefined;
  if (range.collapsed || zoneOf(range.endContainer) !== zone) return null;
  const text = range.toString();
  const word = cleanWord(text);
  // Un mot ou une courte expression, jamais une phrase entiere.
  if (!word || word.split(" ").length > 4 || text.trim().length > 60) return null;
  const at = text.indexOf(word);
  const exact = at < 0 ? null : part(range, at, at + word.length);
  return exact ? { range: exact, word } : null;
}

export function targetIsAlive(target: DicoTarget | null): target is DicoTarget {
  return target !== null && target.range.startContainer.isConnected && target.range.toString() === target.word;
}

/** Garde la majuscule du mot remplace. */
export function matchCase(model: string, word: string): string {
  if (model.length > 1 && model === model.toUpperCase() && model !== model.toLowerCase()) return word.toUpperCase();
  const first = model.charAt(0);
  if (first !== first.toLowerCase()) return word.charAt(0).toUpperCase() + word.slice(1);
  return word;
}

/** Remplace comme une frappe (annulable), puis selectionne le nouveau mot. */
export function replaceTarget(target: DicoTarget, word: string, commit: () => void): DicoTarget | null {
  const zone = zoneOf(target.range.startContainer);
  if (!zone) return null;
  commit();
  (zone.closest<HTMLElement>('[contenteditable="true"]') ?? zone).focus({ preventScroll: true });
  const selection = window.getSelection();
  if (!selection) return null;
  selection.removeAllRanges();
  selection.addRange(target.range.cloneRange());
  const text = matchCase(target.word, word);
  if (!document.execCommand("insertText", false, text)) return null;
  commit();
  const caret = window.getSelection()?.rangeCount ? window.getSelection()?.getRangeAt(0) : undefined;
  const node = caret?.startContainer;
  if (!caret || !node || node.nodeType !== Node.TEXT_NODE || caret.startOffset < text.length) return null;
  const range = document.createRange();
  range.setStart(node, caret.startOffset - text.length);
  range.setEnd(node, caret.startOffset);
  if (range.toString() !== text) return null;
  selection.removeAllRanges();
  selection.addRange(range);
  return { range, word: text };
}

/** Montre dans le texte le mot qui sera remplace, sans rien y ecrire. */
export function markTarget(target: DicoTarget | null): void {
  const registry = (CSS as unknown as { highlights?: { set(name: string, value: unknown): void; delete(name: string): void } }).highlights;
  const Ctor = (window as unknown as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
  if (!registry || !Ctor) return;
  if (target) registry.set(NAME, new Ctor(target.range));
  else registry.delete(NAME);
}

export const TARGET_STYLE = "html:not(.focus-mode) *::highlight(" + NAME + ") { background-color: rgba(251, 146, 60, 0.45); }";
