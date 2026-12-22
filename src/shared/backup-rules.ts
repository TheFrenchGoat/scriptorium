// src/shared/backup-rules.ts
// Lot T6 : regles des sauvegardes, copiees de src/main/backup-files.ts.

import type { BackupKind } from "./types";

export const MAX_BACKUPS_PER_PROJECT = 10;
export const MAX_PRE_CONVERSION_BACKUPS = 3;

/** Durée (en heures) pendant laquelle on garde une sauvegarde par heure. */
export const KEEP_HOURLY_HOURS = 24;
/** Durée (en jours) pendant laquelle on garde une sauvegarde par jour. */
export const KEEP_DAILY_DAYS = 14;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Suffixe des sauvegardes faites avant la conversion du World Building. */
export const PRE_CONVERSION_SUFFIX = '-avant-conversion.json';

/** Suffixe des versions nommées créées par l'auteur. */
export const NAMED_SUFFIX = '-version.json';

/** Longueur maximale du nom d'une version. */
export const VERSION_LABEL_MAX = 80;

/** Suffixe des fichiers temporaires (jamais listés ni restaurés). */
export const TEMP_SUFFIX = '.tmp';

/** Caractères interdits dans un nom de dossier (la barre oblique inverse est le code 92). */
const FORBIDDEN_FILENAME_CHARS = '/' + String.fromCharCode(92) + ':*?"<>|';

/**
 * Nom de dossier valide pour un projet : les caractères interdits deviennent
 * des soulignés ; les points et espaces finaux sont retirés (Windows les
 * ignore), ce qui empêche aussi les noms "." et ".." de désigner un
 * dossier parent.
 */
export function sanitizeForFilesystem(name: string): string {
  let result = '';

  for (const char of String(name)) {
    const code = char.charCodeAt(0);
    result += code < 32 || FORBIDDEN_FILENAME_CHARS.includes(char) ? '_' : char;
  }

  result = result.trim();

  while (result.endsWith('.')) {
    result = result.slice(0, -1).trimEnd();
  }

  return result || 'projet';
}



/** Partie horodatée d'un nom de sauvegarde : 2026-10-22T14-30-05-123Z. */
export function backupTimestamp(date: Date): string {
  return date.toISOString().replace(/:/g, '-').replace(/\./g, '-');
}

/** Format des noms : 2026-10-22T14-30-05-123Z.json (ou -avant-conversion.json, -version.json). */
const BACKUP_NAME_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z(-avant-conversion|-version)?\.json$/;

/** Date d'une sauvegarde d'après son nom, ou null si le nom n'a pas le format attendu. */
export function backupTime(fileName: string): number | null {
  const match = BACKUP_NAME_PATTERN.exec(fileName);
  if (!match) return null;
  const time = Date.parse(
    match[1] + 'T' + match[2] + ':' + match[3] + ':' + match[4] + '.' + match[5] + 'Z'
  );
  return Number.isNaN(time) ? null : time;
}

/** Type d'une sauvegarde d'après son nom. */
export function backupKind(fileName: string): BackupKind {
  if (fileName.endsWith(NAMED_SUFFIX)) return 'named';
  if (fileName.endsWith(PRE_CONVERSION_SUFFIX)) return 'pre-conversion';
  return 'auto';
}

/** Caractères de contrôle et caractères invisibles (espaces sans largeur, etc.). */
function isInvisibleChar(code: number): boolean {
  return (
    code < 32 ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x2028 && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x2064) ||
    code === 0xfeff
  );
}

/**
 * Nom d'une version : espaces regroupés, caractères invisibles retirés,
 * au plus VERSION_LABEL_MAX caractères. Renvoie '' si rien ne reste.
 */
export function sanitizeVersionLabel(label: unknown): string {
  const text = typeof label === 'string' ? label : '';
  let cleaned = '';

  for (const char of text.replace(/\s+/g, ' ')) {
    if (!isInvisibleChar(char.charCodeAt(0))) cleaned += char;
  }

  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  return Array.from(cleaned).slice(0, VERSION_LABEL_MAX).join('').trim();
}

/**
 * Sauvegardes automatiques à supprimer. On garde :
 * - les MAX_BACKUPS_PER_PROJECT plus récentes ;
 * - la plus récente de chaque heure sur les KEEP_HOURLY_HOURS dernières heures ;
 * - la plus récente de chaque jour sur les KEEP_DAILY_DAYS derniers jours.
 * Les versions nommées et les sauvegardes avant conversion ne sont jamais
 * sélectionnées, ni un fichier dont le nom n'a pas le format attendu.
 */
export function selectRegularBackupsToRemove(files: string[], now: number): string[] {
  const dated = files
    .filter((fileName) => backupKind(fileName) === 'auto')
    .map((fileName) => ({ fileName, time: backupTime(fileName) }))
    .filter((entry): entry is { fileName: string; time: number } => entry.time !== null)
    .sort((a, b) => b.time - a.time);

  const keep = new Set<string>();
  const seenHours = new Set<string>();
  const seenDays = new Set<string>();

  // Du plus récent au plus ancien : la première sauvegarde rencontrée pour
  // une heure (ou un jour) est donc la plus récente de cette heure (ou ce jour).
  dated.forEach((entry, index) => {
    if (index < MAX_BACKUPS_PER_PROJECT) keep.add(entry.fileName);

    // Jour et heure locaux : "hier" et "14 h" au sens de l'utilisateur.
    const date = new Date(entry.time);
    const dayKey = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
    const hourKey = dayKey + ' ' + date.getHours();
    const age = now - entry.time;

    if (age < KEEP_HOURLY_HOURS * HOUR_MS && !seenHours.has(hourKey)) {
      seenHours.add(hourKey);
      keep.add(entry.fileName);
    }

    if (age < KEEP_DAILY_DAYS * DAY_MS && !seenDays.has(dayKey)) {
      seenDays.add(dayKey);
      keep.add(entry.fileName);
    }
  });

  return dated.filter((entry) => !keep.has(entry.fileName)).map((entry) => entry.fileName);
}

// Vrai si le nom ne contient aucun chemin.
export function isSafeBackupFileName(fileName: unknown): fileName is string {
  if (typeof fileName !== "string") return false;
  const separators = ["/", String.fromCharCode(92), ":"];
  return fileName.length > ".json".length && fileName.endsWith(".json") && !fileName.startsWith(".") && !separators.some((part) => fileName.includes(part));
}
