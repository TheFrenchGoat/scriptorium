// src/renderer/lib/go-to-mention.ts
// Ouvre un chapitre et selectionne la premiere mention d une fiche.
import type { EditorController } from "../components/editor/useEditorController";

export function goToMention(controller: EditorController, chapter: string, itemId: string): void {
  controller.openItem(chapter, "chapter");
  let tries = 0;
  const attempt = (): void => {
    tries += 1;
    const editor = document.getElementById("editor");
    const tab = document.querySelector('#tabs [role="tab"][aria-selected="true"]');
    const shown = !tab || (tab.textContent || "").includes(chapter);
    const target = editor && shown
      ? Array.from(editor.querySelectorAll<HTMLElement>(".wb-mention")).find((span) => span.dataset.wbKey === itemId)
      : undefined;
    if (editor && target) {
      editor.focus({ preventScroll: true });
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      target.scrollIntoView({ block: "center" });
      return;
    }
    if (tries < 40) window.setTimeout(attempt, 80);
  };
  window.setTimeout(attempt, 80);
}
