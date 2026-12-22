// src/renderer/tauri-imports.ts
// Lot T7b : imports sous Tauri, avec le meme code partage que la version
// Electron. Seul un fichier choisi dans la fenetre Ouvrir peut etre lu.
import { importDocxBytes } from "../shared/docx-importer";
import { importOdtBytes } from "../shared/odt-importer";
import { importTextBytes } from "../shared/text-importer";
import { importFountainBytes } from "../shared/fountain-importer";
import { sanitizeProjectData } from "../shared/sanitize";
import { mainMessage } from "../shared/main-texts";
import type { ImportedProject, ImportOptions, ProjectData, ScriptoriumApi } from "../shared/types";

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

function splitName(filePath: string): { name: string; extension: string } {
  const slash = Math.max(filePath.lastIndexOf("/"), filePath.lastIndexOf(String.fromCharCode(92)));
  const base = filePath.slice(slash + 1);
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return { name: base.trim(), extension: "" };
  return { name: base.slice(0, dot).trim(), extension: base.slice(dot).toLowerCase() };
}

// Projet Scriptorium, ou ancien fichier JSON contenant seulement les donnees.
function readProject(bytes: Uint8Array, fallback: string): ImportedProject {
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { projectName?: unknown; projectData?: unknown };
  if (parsed && typeof parsed === "object" && parsed.projectData) {
    const given = typeof parsed.projectName === "string" ? parsed.projectName.trim() : "";
    return { projectName: given || fallback, projectData: sanitizeProjectData(parsed.projectData) };
  }
  return { projectName: fallback, projectData: sanitizeProjectData(parsed) };
}

export function createImportApi(invoke: Invoke): Partial<ScriptoriumApi> {
  return {
    importProject: async (filePath: string, options?: ImportOptions): Promise<ImportedProject> => {
      const { name, extension } = splitName(filePath);
      const known = [".odt", ".docx", ".txt", ".md", ".markdown", ".fountain", ".scriptorium", ".json"];
      if (!known.includes(extension)) {
        throw new Error(mainMessage("fileUnsupportedFormat", { extension: extension || mainMessage("fileNoExtension") }));
      }
      const bytes = new Uint8Array((await invoke("import_read", { path: filePath })) as ArrayBuffer);
      if (extension === ".scriptorium" || extension === ".json") return readProject(bytes, name);
      if (extension === ".fountain") {
        const script = await importFountainBytes(bytes, filePath);
        return {
          projectName: script.projectName || name,
          projectData: sanitizeProjectData(script.projectData as unknown as ProjectData),
          format: "fountain"
        };
      }
      if (extension === ".odt" || extension === ".docx") {
        const word = extension === ".docx";
        const imported = word ? await importDocxBytes(bytes, filePath) : await importOdtBytes(bytes, filePath);
        return {
          projectName: imported.projectName || name,
          projectData: sanitizeProjectData(imported.projectData),
          format: word ? "docx" : "odt"
        };
      }
      const rejoin = options && typeof options.rejoinLines === "boolean" ? options.rejoinLines : undefined;
      const text = await importTextBytes(bytes, filePath, rejoin);
      return {
        projectName: text.projectName || name,
        projectData: sanitizeProjectData(text.projectData),
        format: text.format,
        rejoinSuggested: text.rejoinSuggested,
        rejoinLines: text.rejoinLines
      };
    }
  };
}
