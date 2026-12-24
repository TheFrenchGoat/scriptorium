// Tri des projets sur l accueil. Les preferences restent sur cet ordinateur.
export type ProjectSortMode = "default" | "opened" | "name" | "words";

const SORT_KEY = "scriptorium.projects.sort";
const OPENED_KEY = "scriptorium.projects.opened";

export function sortProjectNames(
  names: readonly string[],
  mode: ProjectSortMode,
  opened: Readonly<Record<string, number>>,
  words: (name: string) => number
): string[] {
  const list = names.slice();
  if (mode === "name") return list.sort((a, b) => a.localeCompare(b, "fr", { numeric: true, sensitivity: "base" }));
  if (mode === "opened") return list.sort((a, b) => (opened[b] ?? 0) - (opened[a] ?? 0));
  if (mode === "words") {
    const counts = new Map(list.map((name) => [name, words(name)]));
    return list.sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
  }
  return list;
}

export function countNovelWords(chapters: Readonly<Record<string, unknown>> | undefined): number {
  let total = 0;
  for (const html of Object.values(chapters ?? {})) {
    total += String(html).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " ").split(/\s+/).filter(Boolean).length;
  }
  return total;
}

export function readProjectSort(): ProjectSortMode {
  try {
    const value = window.localStorage.getItem(SORT_KEY);
    return value === "opened" || value === "name" || value === "words" ? value : "default";
  } catch {
    return "default";
  }
}

export function saveProjectSort(mode: ProjectSortMode): void {
  try {
    window.localStorage.setItem(SORT_KEY, mode);
  } catch {
    // Le tri reste valable jusqu a la fermeture.
  }
}

export function readOpenedProjects(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(OPENED_KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeOpened(opened: Record<string, number>): void {
  try {
    window.localStorage.setItem(OPENED_KEY, JSON.stringify(opened));
  } catch {
    // Sans stockage, le tri par ouverture garde l ordre habituel.
  }
}

export function markProjectOpened(name: string): void {
  writeOpened({ ...readOpenedProjects(), [name]: Date.now() });
}

export function renameOpenedProject(oldName: string, newName: string): void {
  const opened = readOpenedProjects();
  const date = opened[oldName];
  if (date === undefined) return;
  delete opened[oldName];
  opened[newName] = date;
  writeOpened(opened);
}
