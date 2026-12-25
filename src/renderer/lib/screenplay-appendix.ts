// Export d un scenario : scenes choisies et bible de l univers.
import { getLanguage, t } from "../i18n";
import { normalizeExportSettings } from "../../shared/export-settings";
import type { ScreenplayExportDocument, ScreenplayExportScene } from "../../shared/screenplay-export";
import type { ProjectData } from "../../shared/types";
import { buildBibleChapters, createBibleSource } from "./export/build-bible";
import type { WbRegistry } from "./wb-registry";

type ScreenplayDocument = NonNullable<ProjectData["screenplay"]>;

export interface ScreenplayAppendix {
  title: string;
  /** Une ligne vide separe deux fiches. */
  lines: string[];
}

export function chooseScreenplayExport(
  projectData: ProjectData,
  complete: ScreenplayDocument,
  registry: WbRegistry
): { screenplay: ScreenplayDocument; appendix: ScreenplayAppendix[] } {
  const settings = normalizeExportSettings(projectData.exportSettings);
  const excluded = new Set(settings.content.excludedChapters);
  const scenes = settings.bible.mode === "only" ? [] : complete.scenes.filter((scene) => !excluded.has(scene.id));
  const chapters =
    settings.bible.mode === "none"
      ? []
      : buildBibleChapters(
          projectData,
          { ...settings.bible, mode: "appendix", portraits: false },
          createBibleSource(registry, t, getLanguage())
        );
  const appendix = chapters.map((chapter) => ({
    title: chapter.title,
    lines: chapter.blocks.map((block) => {
      if (block.kind !== "paragraph") return "";
      const text = block.runs.map((run) => run.text).join("");
      const first = block.runs[0];
      // Le nom d une fiche (seul texte en gras) passe en majuscules.
      return block.runs.length === 1 && first?.bold && !first.italic ? text.toLocaleUpperCase() : text;
    })
  }));
  return { screenplay: { ...complete, scenes }, appendix };
}

export function appendixText(body: string, appendix: ScreenplayAppendix[], markdown: boolean): string {
  const parts = appendix.map((entry) =>
    [markdown ? "## " + entry.title : entry.title.toLocaleUpperCase(), ...entry.lines].join(markdown ? "\n\n" : "\n")
  );
  return [body, ...parts].filter(Boolean).join("\n\n\n");
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function appendixHtml(html: string, appendix: ScreenplayAppendix[]): string {
  if (appendix.length === 0) return html;
  const sections = appendix
    .map((entry) => {
      const lines = entry.lines
        .map((line) => "<p style=\"margin:0 0 4pt;white-space:pre-wrap\">" + (line ? escapeHtml(line) : "&nbsp;") + "</p>")
        .join("");
      return "<h2 style=\"font-size:12pt;text-transform:uppercase;margin:24pt 0 12pt;break-after:avoid\">" + escapeHtml(entry.title) + "</h2>" + lines;
    })
    .join("");
  const bible = "<section style=\"break-before:page\">" + sections + "</section>";
  return html.replace("</body>", () => bible + "</body>");
}

export function appendixDocument(doc: ScreenplayExportDocument, appendix: ScreenplayAppendix[]): ScreenplayExportDocument {
  const pages: ScreenplayExportScene[] = appendix.map((entry, index) => ({
    appendix: index === 0 ? "first" : "next",
    number: index + 1,
    heading: entry.title.toLocaleUpperCase(doc.language),
    elements: entry.lines
      .join("\n")
      .split(/\n{2,}/)
      .filter((text) => text.trim() !== "")
      .map((text) => ({ type: "action", text }))
  }));
  return { ...doc, scenes: [...doc.scenes, ...pages] };
}
