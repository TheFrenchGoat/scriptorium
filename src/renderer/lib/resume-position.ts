// Reprendre au dernier endroit travaille (1.8): une position par chapitre.
const PREFIX = "scriptorium.resume.";

export function watchResumePosition(editor: HTMLElement, project: string, chapter: string): () => void {
  const key = PREFIX + JSON.stringify([project, chapter]);
  let stored: string | null = null;
  try { stored = window.localStorage.getItem(key); } catch { stored = null; }
  let timer = 0;

  const save = (): void => {
    const selection = window.getSelection();
    if (!editor.isConnected || !selection || !selection.anchorNode || !editor.contains(selection.anchorNode)) return;
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.setEnd(selection.anchorNode, selection.anchorOffset);
    try { window.localStorage.setItem(key, String(range.toString().length)); } catch { /* sans gravite */ }
  };

  const later = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(save, 300);
  };

  const restore = (): void => {
    let left = Number(stored);
    if (stored === null || !(left > 0)) return;
    const active = document.activeElement;
    if (active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName)) return;
    if (document.querySelector(".modal,.modal-overlay,.modal-backdrop")) return;
    const selection = window.getSelection();
    if (!selection) return;
    // Un passage deja selectionne (recherche, mention) reste prioritaire.
    if (!selection.isCollapsed && selection.anchorNode && editor.contains(selection.anchorNode)) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    let last: Text | null = null;
    while (node && left > node.length) {
      left -= node.length;
      last = node;
      node = walker.nextNode() as Text | null;
    }
    const target = node || last;
    if (!target) return;
    const range = document.createRange();
    range.setStart(target, node ? left : target.length);
    range.collapse(true);
    editor.focus({ preventScroll: true });
    selection.removeAllRanges();
    selection.addRange(range);
    const element = target.parentElement;
    if (element) element.scrollIntoView({ block: "center" });
    const container = editor.closest<HTMLElement>(".editor-scroll-container");
    const rect = range.getClientRects()[0];
    if (container && rect) {
      const box = container.getBoundingClientRect();
      container.scrollTop += rect.top - box.top - box.height / 2;
    }
  };

  const frame = window.requestAnimationFrame(restore);
  document.addEventListener("selectionchange", later);
  // Enregistre aussi juste avant un clic ailleurs (changement de chapitre).
  document.addEventListener("mousedown", save, true);
  window.addEventListener("beforeunload", save);
  return () => {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    document.removeEventListener("selectionchange", later);
    document.removeEventListener("mousedown", save, true);
    window.removeEventListener("beforeunload", save);
  };
}
