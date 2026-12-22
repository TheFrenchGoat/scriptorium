// src/shared/fountain-importer.ts
// Lot T4e : code sans Node.js, commun a Electron et a Tauri.
// Import d'un scénario Fountain (.fountain) : lecture du fichier (encodage
// détecté comme pour les textes), puis analyse par src/shared/fountain.ts.
// Le projet obtenu est complété par sanitizeProjectData (réglages par
// défaut, identifiants uniques).

import { randomUUID } from './unique-id';
import { parseFountain } from './fountain';
import { decodeTextFile } from './text-importer';
import { projectNameFromFilePath } from './import-html';
import { mainMessage } from './main-texts';

/** Taille maximale acceptée (50 Mo). */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** Longueur maximale du nom de projet tiré du titre. */
const NAME_MAX_LENGTH = 120;

export interface FountainImportResult {
  projectName: string;
  /** Données brutes, à passer à sanitizeProjectData. */
  projectData: Record<string, unknown>;
}

// Importe un scenario Fountain deja lu en memoire (octets du fichier).
// fileName sert seulement au nom de projet par defaut.
export async function importFountainBytes(bytes: Uint8Array, fileName: string): Promise<FountainImportResult> {
  if (bytes.length > MAX_FILE_BYTES) {
    throw new Error(mainMessage('importFileTooLarge'));
  }

  const parsed = parseFountain(decodeTextFile(bytes), () => randomUUID());

  const titlePage = parsed.titlePage ?? {
    enabled: false,
    title: '',
    authors: '',
    contact: '',
    version: '',
    date: '',
    sourceNote: ''
  };

  const name = parsed.title.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX_LENGTH);

  return {
    projectName: name || projectNameFromFilePath(fileName),
    projectData: {
      projectType: 'screenplay',
      chapters: {},
      screenplay: {
        version: 1,
        settings: { conventionLanguage: parsed.language },
        titlePage,
        scenes: parsed.scenes
      }
    }
  };
}
