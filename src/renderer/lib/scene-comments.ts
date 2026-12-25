// Commentaires des scenes : le passage est retrouve par son texte, sans rien ecrire dans le scenario.
import { collapseExcerpt, type CommentCapture } from "./comments";

const ELEMENT = "[data-screenplay-element-id]";

function matches(scene: Element, needle: string): Range[] {
  const found: Range[] = [];
  if (!needle) return found;
  scene.querySelectorAll(ELEMENT).forEach((element) => {
    let flat = "";
    const map: { node: Text; offset: number }[] = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    while (node) {
      for (let i = 0; i < node.data.length; i += 1) {
        const space = /\s/.test(node.data.charAt(i));
        if (space && flat.endsWith(" ")) continue;
        flat += space ? " " : node.data.charAt(i);
        map.push({ node, offset: i });
      }
      node = walker.nextNode() as Text | null;
    }
    for (let at = flat.indexOf(needle); at >= 0; at = flat.indexOf(needle, at + 1)) {
      const first = map[at];
      const last = map[at + needle.length - 1];
      if (!first || !last) continue;
      const range = document.createRange();
      range.setStart(first.node, first.offset);
      range.setEnd(last.node, last.offset + 1);
      found.push(range);
    }
  });
  return found;
}

function sceneNode(id: string): Element | null {
  return document.querySelector("[data-screenplay-scene-id=\"" + CSS.escape(id) + "\"]");
}

// Le survol interroge les memes passages a chaque mouvement de souris : ils ne
// sont recherches qu'une fois, jusqu'a la prochaine modification de la scene.
const found = new WeakMap<Element, { ranges: Map<string, Range | null>; watch: MutationObserver }>();

function cacheOf(scene: Element): Map<string, Range | null> {
  let entry = found.get(scene);
  if (!entry) {
    const ranges = new Map<string, Range | null>();
    const watch = new MutationObserver(() => ranges.clear());
    watch.observe(scene, { childList: true, subtree: true, characterData: true });
    entry = { ranges, watch };
    found.set(scene, entry);
  }
  // Modification pas encore signalee : on ne sert pas un resultat perime.
  if (entry.watch.takeRecords().length > 0) entry.ranges.clear();
  return entry.ranges;
}

export function findSceneExcerpt(sceneId: string, excerpt: string): Range | null {
  const scene = sceneNode(sceneId);
  if (!scene) return null;
  const cache = cacheOf(scene);
  let range = cache.get(excerpt);
  if (range === undefined) {
    range = matches(scene, excerpt)[0] ?? matches(scene, excerpt.replace(/\u2026$/, "").trim())[0] ?? null;
    cache.set(excerpt, range);
  }
  // Copie : la selection peut modifier la plage qu'on lui donne.
  return range ? range.cloneRange() : null;
}

/** Passages encore presents dans la scene : identifiant -> texte. */
export function readSceneAnchors(sceneId: string, comments: readonly { id: string; excerpt: string }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const comment of comments) {
    if (findSceneExcerpt(sceneId, comment.excerpt)) map.set(comment.id, comment.excerpt);
  }
  return map;
}

export function captureSceneSelection(): CommentCapture {
  const empty: CommentCapture = { range: null, excerpt: "", error: "noSelection" };
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return empty;
  const range = selection.getRangeAt(0);
  const owner = (node: Node): Element | null => (node instanceof Element ? node : node.parentElement)?.closest(ELEMENT) ?? null;
  const element = owner(range.startContainer);
  const scene = element?.closest(".screenplay-scene.active");
  if (range.collapsed || !scene || owner(range.endContainer) !== element) return empty;
  const excerpt = collapseExcerpt(range.toString(), 300);
  if (!excerpt) return empty;
  if (matches(scene, excerpt.replace(/\u2026$/, "").trim()).length > 1) return { range: null, excerpt: "", error: "repeated" };
  return { range: range.cloneRange(), excerpt, error: "none" };
}

export function selectSceneComment(sceneId: string, excerpt: string): void {
  const range = findSceneExcerpt(sceneId, excerpt);
  const selection = window.getSelection();
  if (!range || !selection) return;
  const element = range.startContainer.parentElement;
  element?.scrollIntoView({ block: "center", behavior: "smooth" });
  element?.closest<HTMLElement>(ELEMENT)?.focus({ preventScroll: true });
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Dans un scenario, les textes repris du roman parlent de scene. */
export function sceneWords(text: string): string {
  if (document.documentElement.dataset.screenplay !== "1") return text;
  return text
    .replace(/du chapitre/g, "de la sc\u00e8ne")
    .replace(/un chapitre/g, "une sc\u00e8ne")
    .replace(/le chapitre/g, "la sc\u00e8ne")
    .replace(/Chapter/g, "Scene")
    .replace(/chapter/g, "scene");
}
