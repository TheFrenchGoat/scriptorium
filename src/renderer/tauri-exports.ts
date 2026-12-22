// src/renderer/tauri-exports.ts
// Lot T7a : fenetres de fichiers et exports sous Tauri. Le contenu est produit
// par le code partage, puis Rust l ecrit dans le fichier choisi.
import { buildExportDocxBytes } from "../shared/export-docx";
import { buildExportOdtBytes } from "../shared/export-odt";
import { buildExportEpubBytes, normalizeEpubExportOptions, type EpubCover } from "../shared/export-epub";
import { buildScreenplayDocxBytes, buildScreenplayOdtBytes } from "../shared/export-screenplay";
import { normalizeScreenplayExportDocument } from "../shared/screenplay-export";
import { normalizeExportSettings } from "../shared/export-settings";
import { sanitizeProjectData } from "../shared/sanitize";
import { mainMessage } from "../shared/main-texts";
import type { ExportBlock, ExportDocument } from "../shared/export-document";
import type { ScriptoriumApi } from "../shared/types";

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

const IMAGE_MAX_LENGTH = 4000000;

function clampCm(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 5;
  return Math.min(Math.max(value, 0.5), 15);
}

// Memes controles que la version Electron (ipc/files.ts).
function cleanBlocks(blocks: ExportBlock[]): ExportBlock[] {
  const result: ExportBlock[] = [];
  for (const block of Array.isArray(blocks) ? blocks : []) {
    if (typeof block !== "object" || block === null) continue;
    if (block.kind !== "image") {
      result.push(block);
      continue;
    }
    const url: unknown = block.dataUrl;
    if (typeof url !== "string" || url.length > IMAGE_MAX_LENGTH) continue;
    if (!url.startsWith("data:image/jpeg;base64,") && !url.startsWith("data:image/png;base64,")) continue;
    result.push({ kind: "image", dataUrl: url, widthCm: clampCm(block.widthCm), heightCm: clampCm(block.heightCm) });
  }
  return result;
}

function cleanDocument(doc: ExportDocument): ExportDocument {
  if (!doc || !Array.isArray(doc.chapters)) throw new Error(mainMessage("fileExportDocumentInvalid"));
  return {
    ...doc,
    layout: normalizeExportSettings({ layout: doc.layout }).layout,
    chapters: doc.chapters.map((chapter) => ({ ...chapter, blocks: cleanBlocks(chapter.blocks) }))
  };
}

export function createExportApi(invoke: Invoke): Partial<ScriptoriumApi> {
  const write = async (path: string, data: Uint8Array): Promise<void> => {
    await invoke("export_write", { path, data: Array.from(data) });
  };
  const writeText = (path: string, text: string): Promise<void> => write(path, new TextEncoder().encode(text));
  const readCover = async (path: string): Promise<EpubCover | null> => {
    if (!path) return null;
    const data = new Uint8Array((await invoke("read_cover", { path })) as ArrayBuffer);
    if (data.length === 0) return null;
    return data[0] === 0x89
      ? { href: "images/cover.png", data, mediaType: "image/png" }
      : { href: "images/cover.jpg", data, mediaType: "image/jpeg" };
  };

  return {
    showSaveDialog: async (options) => {
      const filePath = (await invoke("pick_save", { options })) as string | null;
      return filePath ? { canceled: false, filePath } : { canceled: true };
    },
    showOpenDialog: async (options) => {
      const filePath = (await invoke("pick_open", { options })) as string | null;
      return filePath ? { canceled: false, filePaths: [filePath] } : { canceled: true, filePaths: [] };
    },
    exportPdf: async (filePath, htmlContent) => {
      await invoke("export_pdf", { path: filePath, html: htmlContent });
      return true;
    },
    exportTxt: async (filePath, text) => {
      await writeText(filePath, text);
      return true;
    },
    exportDocumentDocx: async (filePath, doc) => write(filePath, await buildExportDocxBytes(cleanDocument(doc))),
    exportDocumentOdt: async (filePath, doc) => write(filePath, await buildExportOdtBytes(cleanDocument(doc))),
    exportDocumentEpub: async (filePath, doc, options) => {
      const clean = normalizeEpubExportOptions(options);
      const cover = await readCover(clean.coverPath);
      await write(filePath, await buildExportEpubBytes(cleanDocument(doc), clean, cover));
      return { coverMissing: clean.coverPath !== "" && cover === null };
    },
    exportScreenplayDocx: async (filePath, doc) =>
      write(filePath, await buildScreenplayDocxBytes(normalizeScreenplayExportDocument(doc))),
    exportScreenplayOdt: async (filePath, doc) =>
      write(filePath, await buildScreenplayOdtBytes(normalizeScreenplayExportDocument(doc))),
    exportProject: async (filePath, projectName, projectData) => {
      const content = { schemaVersion: 1, projectName, projectData: sanitizeProjectData(projectData) };
      await writeText(filePath, JSON.stringify(content, null, 2));
      return true;
    },
    pickEpubCover: async (title) => {
      const options = { title: title.slice(0, 200), filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png"] }] };
      return (await invoke("pick_open", { options })) as string | null;
    },
    readEpubCover: async (filePath) => {
      const cover = await readCover(filePath);
      if (!cover) return null;
      let binary = "";
      for (let i = 0; i < cover.data.length; i += 32768) {
        binary += String.fromCharCode(...cover.data.subarray(i, i + 32768));
      }
      return "data:" + cover.mediaType + ";base64," + btoa(binary);
    }
  };
}
