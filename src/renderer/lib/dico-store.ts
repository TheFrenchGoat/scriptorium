// Etat du panneau Dictionnaire : ouvert ou non, et mot demande.
import { useSyncExternalStore } from "react";
import { shortcutAction } from "./shortcuts";

export interface DicoState { open: boolean; word: string; n: number; }

let state: DicoState = { open: false, word: "", n: 0 };
const listeners = new Set<() => void>();

function update(next: DicoState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

export function cleanWord(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "")
    .replace(/^(l|d|j|n|s|t|m|c|qu|jusqu|lorsqu|puisqu)[\u0027\u2019]/i, "")
    .slice(0, 60);
}

export function openDico(word: string): void {
  update({ open: true, word, n: state.n + 1 });
}

export function closeDico(): void {
  update({ open: false, word: "", n: state.n });
}

export function toggleDico(): void {
  if (state.open) closeDico();
  else openDico(cleanWord(window.getSelection()?.toString() ?? ""));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useDico(): DicoState {
  return useSyncExternalStore(subscribe, () => state);
}

// Clic droit : le mot selectionne, sinon le mot sous la souris.
let point = { x: 0, y: 0 };
document.addEventListener("contextmenu", (event) => {
  point = { x: event.clientX, y: event.clientY };
}, true);

function wordAtPoint(): string {
  const range = document.caretRangeFromPoint(point.x, point.y);
  const node = range?.startContainer;
  if (!range || !node || node.nodeType !== Node.TEXT_NODE) return "";
  const text = node.textContent ?? "";
  const letter = /[\p{L}\p{M}\u0027\u2019-]/u;
  let start = range.startOffset;
  let end = range.startOffset;
  while (start > 0 && letter.test(text.charAt(start - 1))) start -= 1;
  while (end < text.length && letter.test(text.charAt(end))) end += 1;
  return text.slice(start, end);
}

(window as unknown as { __scriptoriumDico: () => void }).__scriptoriumDico = () => {
  const selected = window.getSelection()?.toString().trim() ?? "";
  openDico(cleanWord(selected || wordAtPoint()));
};

// Raccourci clavier (modifiable) : dans un projet ouvert, hors concentration.
document.addEventListener("keydown", (event) => {
  if (event.repeat || shortcutAction(event) !== "dico") return;
  if (!document.body.classList.contains("editor-page")) return;
  if (document.documentElement.classList.contains("focus-mode")) return;
  event.preventDefault();
  event.stopPropagation();
  toggleDico();
}, true);
