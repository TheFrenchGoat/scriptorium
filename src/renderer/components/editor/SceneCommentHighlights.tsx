// Surlignage des passages commentes d'un scenario (affichage seulement).
import React, { useEffect } from "react";
import { findSceneExcerpt } from "../../lib/scene-comments";

const NAME = "scriptorium-scene-comment";

export function SceneCommentHighlights({ screenplay, list }: { screenplay: boolean; list: { scene: string; excerpt: string }[] }): React.ReactElement {
  const key = JSON.stringify(list);
  useEffect(() => {
    if (screenplay) document.documentElement.dataset.screenplay = "1";
    else delete document.documentElement.dataset.screenplay;
    return () => { delete document.documentElement.dataset.screenplay; };
  }, [screenplay]);
  useEffect(() => {
    const registry = (CSS as unknown as { highlights?: { set(name: string, value: unknown): void; delete(name: string): void } }).highlights;
    const Ctor = (window as unknown as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
    if (!registry || !Ctor || list.length === 0) return undefined;
    let timer = 0;
    const apply = (): void => {
      const ranges = list.map((entry) => findSceneExcerpt(entry.scene, entry.excerpt)).filter((range): range is Range => range !== null);
      registry.set(NAME, new Ctor(...ranges));
    };
    const later = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(apply, 200);
    };
    const observer = new MutationObserver(later);
    const container = document.getElementById("editorContainer");
    if (container) observer.observe(container, { childList: true, subtree: true, characterData: true });
    later();
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      registry.delete(NAME);
    };
  }, [key]);
  return <style>{"::highlight(" + NAME + ") { background-color: rgba(250, 204, 21, 0.3); }"}</style>;
}
