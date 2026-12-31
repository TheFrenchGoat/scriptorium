// Detecteur de repetitions : calcul pur, sans affichage. Le texte n'est
// jamais modifie, on ne fait que reperer des positions.

/** Une occurrence : numero du paragraphe et position dans son texte. */
export interface RepetitionSpot {
  block: number;
  start: number;
  end: number;
}

export interface RepetitionGroup {
  /** Forme de base commune (regarde, regardait : regarder). */
  key: string;
  /** Forme la plus frequente dans le texte, affichee dans la liste. */
  label: string;
  spots: RepetitionSpot[];
}

export interface RepetitionOptions {
  /** Nombre maximal de mots entre deux occurrences. */
  distance: number;
  /** Noms des fiches et des personnages. */
  names?: readonly string[];
  /** Formes de base que l'auteur ne veut pas voir. */
  ignored?: ReadonlySet<string>;
  /** Forme de base d'un mot (dictionnaire), ou une chaine vide. */
  baseOf?: (word: string) => string;
}

export const REPETITION_DISTANCES = [25, 50, 100, 200] as const;

// Petits mots qui se repetent forcement (francais, anglais).
const SMALL = new Set((
  'les des une aux avec pour dans sur sous par que qui quoi dont est son ses sa elle elles lui leur leurs ils nous vous mon mes ton tes notre nos votre vos '
  + 'mais donc car pas plus ne non oui ici cela ceci celui celle ceux celles cet cette ces comme quand puis entre vers chez sans sauf lors lorsque lorsqu puisque puisqu '
  + 'quoique quoiqu jusque jusqu quel quelle quels quelles tout tous toute toutes aucun aucune chaque quelque quelques qu si même mêmes aussi très moi toi soi eux '
  + 'être avoir ai as avons avez ont suis es sommes êtes sont était étais étaient étions étiez avait avais avaient avions aviez été étant ayant '
  + 'fut fus furent fût eut eus eurent eût sera serai seras serons serez seront serait serais seraient aura aurai auras aurons aurez auront aurait aurais auraient '
  + 'soit sois soient soyons soyez ait aie aies aient ayons ayez aujourd hui parce tandis afin ainsi tel telle tels telles autre autres '
  + 'the and for are was were been being has have had having not but you your yours she her hers him his they them their theirs its our ours who whom whose '
  + 'which what that this these those there here with from into onto upon than then when where while will would shall should can could may might must '
  + 'don didn doesn isn wasn weren aren hasn haven hadn won wouldn couldn shouldn ain does did all any each some such too very out off over about'
).split(' '));

// Mots en -s ou -x dont la forme sans cette lettre est un autre mot.
const KEEP_END = new Set('fils cours fois mois sens pois bois bas gras gros pris mis dos gens temps voix choix prix paix croix deux'.split(' '));

const WORD = /[\p{L}\p{M}]+/gu;

/** Forme commune d'un mot : dictionnaire si possible, sinon le singulier. */
export function repetitionKey(word: string, baseOf?: (word: string) => string): string {
  const lower = word.normalize('NFC').toLowerCase();
  const base = baseOf ? baseOf(lower) : '';
  if (base) return base;
  if (lower.length < 4 || KEEP_END.has(lower)) return lower;
  if (lower.endsWith('eaux')) return lower.slice(0, -1);
  if (lower.length > 5 && lower.endsWith('aux')) return lower.slice(0, -3) + 'al';
  if (lower.endsWith('ss')) return lower;
  return /[sx]$/.test(lower) ? lower.slice(0, -1) : lower;
}

/** Mots des noms : un nom seul est toujours ecarte, un nom compose seulement avec sa majuscule. */
function nameWords(names: readonly string[]): { always: Set<string>; capital: Set<string> } {
  const always = new Set<string>();
  const capital = new Set<string>();
  for (const name of names) {
    const parts = name.normalize('NFC').toLowerCase().match(WORD) ?? [];
    if (parts.length === 1) always.add(parts[0]);
    else parts.forEach((part) => capital.add(part));
  }
  return { always, capital };
}

/** Mots repetes a moins de `distance` mots, du plus frequent au moins frequent. */
export function findRepetitions(blocks: readonly string[], options: RepetitionOptions): RepetitionGroup[] {
  const names = nameWords(options.names ?? []);
  const keys = new Map<string, string>();
  const all = new Map<string, { at: number; spot: RepetitionSpot; form: string }[]>();
  let position = 0;
  blocks.forEach((text, block) => {
    for (const match of text.matchAll(WORD)) {
      position += 1;
      const word = match[0];
      const form = word.normalize('NFC').toLowerCase();
      if (form.length < 3 || SMALL.has(form) || names.always.has(form)) continue;
      if (names.capital.has(form) && word.charAt(0) !== form.charAt(0)) continue;
      let key = keys.get(form);
      if (key === undefined) {
        key = repetitionKey(form, options.baseOf);
        keys.set(form, key);
      }
      if (options.ignored?.has(key)) continue;
      const list = all.get(key) ?? [];
      list.push({ at: position, spot: { block, start: match.index, end: match.index + word.length }, form });
      all.set(key, list);
    }
  });

  const groups: (RepetitionGroup & { first: number })[] = [];
  for (const [key, list] of all) {
    const near = list.filter((item, i) =>
      (i > 0 && item.at - list[i - 1].at <= options.distance)
      || (i + 1 < list.length && list[i + 1].at - item.at <= options.distance));
    if (near.length < 2) continue;
    const forms = new Map<string, number>();
    near.forEach((item) => forms.set(item.form, (forms.get(item.form) ?? 0) + 1));
    const label = [...forms].reduce((best, item) => (item[1] > best[1] ? item : best))[0];
    groups.push({ key, label, spots: near.map((item) => item.spot), first: near[0].at });
  }
  groups.sort((a, b) => b.spots.length - a.spots.length || a.first - b.first);
  return groups.map(({ key, label, spots }) => ({ key, label, spots }));
}

// ---------------------------------------------------------------------------
// Texte affiche : paragraphes et retour vers une position a l'ecran
// ---------------------------------------------------------------------------

export interface TextBlock {
  text: string;
  nodes: { node: Text; at: number }[];
}

const BLOCK_TAGS = new Set(['P', 'DIV', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'TR', 'TD']);

/** Decoupe une zone de texte en paragraphes, sans rien y changer. */
export function readTextBlocks(roots: readonly Element[]): TextBlock[] {
  const blocks: TextBlock[] = [];
  let current: TextBlock = { text: '', nodes: [] };
  const close = (): void => {
    if (current.nodes.length > 0) blocks.push(current);
    current = { text: '', nodes: [] };
  };
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node as Text;
      if (text.length === 0) return;
      current.nodes.push({ node: text, at: current.text.length });
      current.text += text.data;
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.tagName === 'BR') {
      close();
      return;
    }
    const block = BLOCK_TAGS.has(node.tagName);
    if (block) close();
    node.childNodes.forEach(walk);
    if (block) close();
  };
  for (const root of roots) {
    walk(root);
    close();
  }
  return blocks;
}

export function spotRange(blocks: readonly TextBlock[], spot: RepetitionSpot): Range | null {
  const nodes = blocks[spot.block]?.nodes;
  if (!nodes) return null;
  const first = nodes.find((item) => spot.start < item.at + item.node.length);
  const last = nodes.find((item) => spot.end <= item.at + item.node.length);
  if (!first || !last) return null;
  const range = document.createRange();
  range.setStart(first.node, spot.start - first.at);
  range.setEnd(last.node, spot.end - last.at);
  return range;
}

// ---------------------------------------------------------------------------
// Reglages gardes sur cet ordinateur
// ---------------------------------------------------------------------------

const PREFS_KEY = 'scriptorium.repetitions';

export interface RepetitionPrefs {
  distance: number;
  /** Mots ignores, par projet. */
  ignored: Record<string, string[]>;
}

export function loadRepetitionPrefs(): RepetitionPrefs {
  const prefs: RepetitionPrefs = { distance: 50, ignored: {} };
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<RepetitionPrefs> | null;
    if (raw && (REPETITION_DISTANCES as readonly number[]).includes(raw.distance as number)) prefs.distance = raw.distance as number;
    for (const [project, words] of Object.entries(raw?.ignored ?? {})) {
      if (Array.isArray(words)) prefs.ignored[project] = words.filter((word) => typeof word === 'string');
    }
  } catch {
    // Reglage illisible : valeurs de depart.
  }
  return prefs;
}

export function saveRepetitionPrefs(prefs: RepetitionPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Stockage plein ou refuse : le reglage vaut pour cette fois.
  }
}
