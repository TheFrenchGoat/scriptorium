// Les scenes acceptent les notes et reglages des chapitres, ranges par identifiant.
interface SceneLike { id?: unknown; workingTitle?: unknown; elements?: unknown }

function sceneList(data: unknown): SceneLike[] {
  const scenes = (data as { screenplay?: { scenes?: unknown } } | null | undefined)?.screenplay?.scenes;
  return Array.isArray(scenes) ? (scenes as SceneLike[]).filter((scene) => Boolean(scene) && typeof scene === 'object') : [];
}

export function withSceneKeys(data: unknown, chapters: Record<string, string>): Record<string, string> {
  const keys: Record<string, string> = { ...chapters };
  for (const scene of sceneList(data)) {
    if (typeof scene.id === 'string' && scene.id !== '__proto__') keys[scene.id] = '';
  }
  return keys;
}

export function hasEntry(data: unknown, name: string): boolean {
  const chapters = (data as { chapters?: Record<string, string> } | null | undefined)?.chapters ?? {};
  return Object.prototype.hasOwnProperty.call(withSceneKeys(data, chapters), name);
}

export function sceneWordCounts(scenes: readonly { id: string; elements: readonly { html: string }[] }[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const scene of scenes) {
    const text = scene.elements.map((element) => element.html).join(' ').replace(/<br[^>]*>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/g, ' ');
    counts[scene.id] = text.split(/\s+/).filter(Boolean).length;
  }
  return counts;
}

export function sceneLabel(data: unknown, id: string | null): string | undefined {
  const scenes = sceneList(data);
  const index = scenes.findIndex((scene) => scene.id === id);
  if (index < 0) return undefined;
  const settings = (data as { screenplay?: { settings?: { conventionLanguage?: string } } }).screenplay?.settings;
  const word = settings?.conventionLanguage === 'en' ? 'Scene ' : 'Sc\u00e8ne ';
  const title = String(scenes[index]?.workingTitle ?? '').trim();
  return word + String(index + 1) + (title ? ' - ' + title : '');
}
