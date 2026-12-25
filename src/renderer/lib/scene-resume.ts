// Scenario : une position d'ecriture retenue par scene.
const PREFIX = 'scriptorium.resume.scene.';

export function watchSceneResume(sceneId: string | null): () => void {
  if (!sceneId) return () => undefined;
  const key = PREFIX + sceneId;
  const sceneSelector = '[data-screenplay-scene-id="' + CSS.escape(sceneId) + '"]';
  let stored: { element?: string; offset?: number } | null = null;
  try { stored = JSON.parse(window.localStorage.getItem(key) ?? 'null'); } catch { stored = null; }

  const save = (): void => {
    const selection = window.getSelection();
    const node = selection?.anchorNode;
    if (!selection || !node) return;
    const element = (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>('[data-screenplay-element-id]');
    if (!element || !element.closest(sceneSelector)) return;
    const range = document.createRange();
    range.selectNodeContents(element);
    range.setEnd(node, selection.anchorOffset);
    try {
      window.localStorage.setItem(key, JSON.stringify({ element: element.dataset.screenplayElementId, offset: range.toString().length }));
    } catch { /* sans gravite */ }
  };

  const restore = (): void => {
    const scene = document.querySelector<HTMLElement>(sceneSelector);
    // Un clic direct dans la scene garde le curseur ou il est.
    if (!scene || !stored?.element || scene.contains(document.activeElement)) return;
    if (document.querySelector('.modal,.modal-overlay,.modal-backdrop')) return;
    const active = document.activeElement;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
    const element = scene.querySelector<HTMLElement>('[data-screenplay-element-id="' + CSS.escape(stored.element) + '"]');
    const selection = window.getSelection();
    if (!element || !selection) return;
    let left = Number(stored.offset) || 0;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    while (node && left > node.length) {
      left -= node.length;
      node = walker.nextNode() as Text | null;
    }
    element.focus({ preventScroll: true });
    const range = document.createRange();
    if (node) range.setStart(node, left);
    else range.selectNodeContents(element);
    range.collapse(Boolean(node));
    selection.removeAllRanges();
    selection.addRange(range);
    element.scrollIntoView({ block: 'center' });
  };

  const timer = window.setTimeout(restore, 350);
  document.addEventListener('selectionchange', save);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('selectionchange', save);
  };
}
