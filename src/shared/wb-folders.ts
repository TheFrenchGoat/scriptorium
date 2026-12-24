// Arborescence des dossiers de fiches (1.8).
export function wbFolderPath<T extends { id: string; parentId: string | null }>(folders: readonly T[], id: string | null): T[] {
  const path: T[] = [];
  let current = folders.find((folder) => folder.id === id);
  while (current && !path.includes(current)) {
    path.unshift(current);
    const parent: string | null = current.parentId;
    current = folders.find((folder) => folder.id === parent);
  }
  return path;
}
