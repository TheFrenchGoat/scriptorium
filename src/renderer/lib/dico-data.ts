// Dictionnaire hors ligne : lecture des fichiers de public/dico et recherches.
export interface DicoGroup { link?: string; title?: string; words?: string[]; lines?: string[]; }

type Defs = Record<string, [string, string[]][]>;
type Lists = Record<string, string[]>;
type Son = [string, string, string, number];

const cache = new Map<string, Promise<unknown>>();

async function read(name: string): Promise<unknown> {
  const response = await fetch("./dico/" + name + ".json.gz");
  if (!response.ok) throw new Error("Fichier absent : " + name);
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text()) as unknown;
  }
  return JSON.parse(new TextDecoder().decode(buffer)) as unknown;
}

function load<T>(name: string): Promise<T> {
  let found = cache.get(name);
  if (!found) {
    found = read(name);
    cache.set(name, found);
    found.catch(() => cache.delete(name));
  }
  return found as Promise<T>;
}

const VOWELS = "aieEoOuy29@\u00a7\u00a51\u00b0";
const SEMI = "jw8";

const norm = (w: string): string => w.toLowerCase().replace(/\u2019/g, "\u0027").trim();
const fold = (w: string): string => w.replace(/\u0153/g, "oe").replace(/\u00e6/g, "ae");
const pretty = (w: string): string => w.replace(/oeu/g, "\u0153u").replace(/^oeil/, "\u0153il");

function own<T>(object: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(object, key) ? object[key] : undefined;
}

interface Sounds { words: Map<string, Son>; lemmas: Map<string, number>; list: Son[]; }
let soundIndex: Sounds | null = null;

async function sounds(): Promise<Sounds> {
  if (soundIndex) return soundIndex;
  const list = await load<Son[]>("sons");
  const words = new Map<string, Son>();
  const lemmas = new Map<string, number>();
  for (const son of list) {
    words.set(son[0], son);
    lemmas.set(son[2], (lemmas.get(son[2]) ?? 0) + son[3]);
  }
  soundIndex = { words, lemmas, list: [...list].sort((a, b) => b[3] - a[3]) };
  return soundIndex;
}

/** Forme de base d'un mot (regardait -> regarder), ou une chaine vide. */
export async function baseForms(): Promise<(word: string) => string> {
  const { words } = await sounds();
  return (word) => pretty(words.get(fold(norm(word)))?.[2] ?? "");
}

// Le mot tel quel, puis sa forme de base (vagues -> vague).
async function lookup<T>(table: Record<string, T>, word: string): Promise<{ head: string; value: T } | null> {
  const w = norm(word);
  const lemma = (await sounds()).words.get(fold(w))?.[2];
  const keys = [w, pretty(w), fold(w)];
  if (lemma) keys.push(lemma, pretty(lemma));
  for (const key of keys) {
    const value = own(table, key);
    if (value !== undefined) return { head: key, value };
  }
  return null;
}

const POS: Record<string, string> = { noun: "Nom", verb: "Verbe", adj: "Adjectif", adv: "Adverbe", name: "Nom propre", pron: "Pronom", prep: "Pr\u00e9position", conj: "Conjonction", intj: "Interjection" };

export async function definitions(word: string): Promise<DicoGroup[]> {
  const found = await lookup(await load<Defs>("definitions"), word);
  if (!found) return word.trim().includes(" ") ? byDefinition(word) : [];
  return found.value.map(([pos, glosses]) => ({ title: found.head + " \u00b7 " + (POS[pos] ?? pos), lines: glosses }));
}

export interface SynonymTools {
  /** Synonymes connus d'un mot. */
  of: (word: string) => readonly string[];
  /** Frequence du mot dans les livres. */
  frequency: (word: string) => number;
  /** Vrai pour une forme derivee (foies, crayeuse), faux pour un mot de base. */
  derived: (word: string) => boolean;
}

/**
 * Separe les synonymes proches des mots plus eloignes. Un vrai synonyme partage
 * une grande part de ses propres synonymes avec le mot cherche. Aucun mot n'est perdu.
 */
export function rankSynonyms(word: string, list: readonly string[], tools: SynonymTools): { near: string[]; far: string[] } {
  const mine = new Set([word, ...list]);
  const scored = [...new Set(list)].map((item) => {
    const others = new Set([item, ...tools.of(item)]);
    let shared = 0;
    others.forEach((other) => { if (mine.has(other)) shared += 1; });
    const usual = Math.min(1, Math.log10(1 + tools.frequency(item)) / 1.3);
    return { item, score: (shared / Math.sqrt(others.size * mine.size)) * (tools.derived(item) ? 0.6 : 1) * (0.6 + 0.4 * usual) };
  }).sort((a, b) => b.score - a.score);
  // Liste courte : rien a separer. Sinon, au moins huit mots proches.
  const limit = (scored[0]?.score ?? 0) * 0.4;
  let count = scored.length;
  if (count > 12) {
    count = 8;
    while (count < scored.length && scored[count].score >= limit) count += 1;
  }
  return { near: scored.slice(0, count).map((entry) => entry.item), far: scored.slice(count).map((entry) => entry.item) };
}

export async function synonyms(word: string): Promise<DicoGroup[]> {
  const data = await load<{ syn: Lists; ant: Lists }>("synonymes");
  const groups: DicoGroup[] = [];
  const syn = await lookup(data.syn, word);
  const ant = await lookup(data.ant, word);
  const index = await sounds();
  const { near, far } = rankSynonyms(syn?.head ?? "", syn?.value ?? [], {
    of: (item) => own(data.syn, item) ?? [],
    frequency: (item) => index.lemmas.get(fold(item)) ?? 0,
    derived: (item) => {
      const son = index.words.get(fold(item));
      return son !== undefined && son[2] !== son[0];
    }
  });
  if (syn) groups.push({ title: "Synonymes de " + syn.head, words: near });
  if (ant) groups.push({ title: "Antonymes de " + ant.head, words: ant.value });
  if (far.length > 0) groups.push({ title: "Plus \u00e9loign\u00e9s, rares ou familiers", words: far });
  return groups;
}

// ---------------------------------------------------------------------------
// Orthographe : accents oublies et petites fautes
// ---------------------------------------------------------------------------

const plain = (w: string): string => fold(norm(w)).normalize("NFD").replace(/\p{M}/gu, "");

interface Spelling { known: Set<string>; byPlain: Map<string, string[]>; }
let spellingIndex: Spelling | null = null;

async function spelling(): Promise<Spelling> {
  if (spellingIndex) return spellingIndex;
  const { list } = await sounds();
  const { syn } = await load<{ syn: Lists }>("synonymes");
  const known = new Set<string>();
  const byPlain = new Map<string, string[]>();
  // Les mots courants d'abord : la liste est deja rangee par frequence.
  for (const raw of [...list.map((son) => son[0]), ...Object.keys(syn)]) {
    const word = fold(raw);
    if (known.has(word) || word.includes(" ")) continue;
    known.add(word);
    const key = plain(word);
    const same = byPlain.get(key);
    if (same) same.push(word);
    else byPlain.set(key, [word]);
  }
  spellingIndex = { known, byPlain };
  return spellingIndex;
}

/** Nombre de fautes entre deux mots (lettre en trop, oubliee, changee ou inversee), arrete a max + 1. */
export function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      let cost = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2] + 1);
      row.push(cost);
      best = Math.min(best, cost);
    }
    if (best > max) return max + 1;
    before = previous;
    previous = row;
  }
  return Math.min(previous[b.length], max + 1);
}

export interface SpellingHelp {
  /** Meme mot avec ses accents, si la saisie n'existe pas. */
  fixed: string | null;
  /** Autres mots proposes. */
  others: string[];
}

export async function spellingHelp(input: string): Promise<SpellingHelp> {
  const word = fold(norm(input));
  if (!word || word.includes(" ")) return { fixed: null, others: [] };
  const { words, lemmas } = await sounds();
  const { known, byPlain } = await spelling();
  const base = (w: string): string => words.get(w)?.[2] ?? w;
  const key = plain(word);
  const same = (byPlain.get(key) ?? []).filter((w) => w !== word);
  if (known.has(word)) {
    // Mot existant : seulement ses voisins par l'accent (cote : cote, cote).
    return { fixed: null, others: same.filter((w) => base(w) === w && base(word) !== w).slice(0, 5).map(pretty) };
  }
  if (same.length > 0) return { fixed: pretty(same[0]), others: same.slice(1, 5).map(pretty) };
  if (key.length < 3) return { fixed: null, others: [] };
  const max = key.length < 5 ? 1 : 2;
  const found = new Map<string, { gap: number; frequency: number }>();
  for (const [other, forms] of byPlain) {
    const gap = typos(key, other, max);
    if (gap > max) continue;
    for (const form of forms) {
      const lemma = base(form);
      const old = found.get(lemma);
      if (!old || gap < old.gap) found.set(lemma, { gap, frequency: lemmas.get(lemma) ?? 0 });
    }
  }
  // Une faute de moins compte plus que la frequence.
  const others = [...found].sort((a, b) => a[1].gap - b[1].gap || b[1].frequency - a[1].frequency).slice(0, 6);
  return { fixed: null, others: others.map(([w]) => pretty(w)) };
}

/** Remet les accents oublies dans une recherche de plusieurs mots. */
export async function restoreAccents(text: string): Promise<string> {
  const parts = await Promise.all(text.split(/\s+/).map(async (part) => (await spellingHelp(part)).fixed ?? part));
  return parts.join(" ");
}

// Mots parasites des champs lexicaux.
const NOISE = new Set("non pas nom fran\u00e7ais son ses leur avant voir entrer produire partir terme mot forme sorte mani\u00e8re fa\u00e7on usage utiliser chose certain deux quatorze z\u00e9ro g\u00e9n\u00e9ralement particulier ancien commun nombreux d\u00e9signer putain merde con d\u00e9couvrir sortir revenir venir".split(" "));

export async function field(word: string): Promise<DicoGroup[]> {
  const found = await lookup(await load<Lists>("champs"), word);
  if (!found) return [];
  return [{ title: "Champ lexical de " + found.head, words: found.value.filter((w) => !NOISE.has(w)) }];
}

function rhymeKey(p: string): string {
  let i = p.length - 1;
  while (i >= 0 && !VOWELS.includes(p.charAt(i))) i -= 1;
  if (i < 0) return p;
  if (i > 0 && SEMI.includes(p.charAt(i - 1))) i -= 1;
  return p.slice(i);
}

function common(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n += 1;
  return n;
}

export async function rhymes(word: string): Promise<DicoGroup[]> {
  const index = await sounds();
  const son = index.words.get(fold(norm(word)));
  if (!son) return [];
  const key = rhymeKey(son[1]);
  const rich: string[] = [];
  const enough: string[] = [];
  const poor: string[] = [];
  for (const other of index.list) {
    if (other[2] === son[2] || other[3] < 1 || rhymeKey(other[1]) !== key) continue;
    const n = common(son[1], other[1]);
    const target = n >= 3 ? rich : n === 2 ? enough : poor;
    if (target.length < 30) target.push(pretty(other[0]));
  }
  return [
    { title: "Rimes riches", words: rich },
    { title: "Rimes suffisantes", words: enough },
    { title: "Rimes pauvres", words: poor }
  ].filter((group) => group.words.length > 0);
}

function onset(p: string): string {
  let i = 0;
  while (i < p.length && !VOWELS.includes(p.charAt(i))) i += 1;
  if (i === 0) return p.charAt(0);
  return p.slice(0, i).replace(/(.)[jw8]+$/, "$1");
}

export async function alliterations(word: string): Promise<DicoGroup[]> {
  const index = await sounds();
  const son = index.words.get(fold(norm(word)));
  if (!son) return [];
  const start = onset(son[1]);
  const words: string[] = [];
  for (const other of index.list) {
    if (words.length >= 60) break;
    if (other[2] !== son[2] && other[0] === other[2] && other[0].length > 2 && onset(other[1]) === start) words.push(pretty(other[0]));
  }
  return [{ title: "M\u00eame son de d\u00e9part", words }];
}

const SKIP = new Set("les des une aux avec pour dans sur par qui que quoi est son ses elle lui leur quand comme quelque chose qu on".split(" "));

// Recherche dans les definitions : mots dont une definition contient la saisie.
export async function byDefinition(query: string): Promise<DicoGroup[]> {
  const wanted = norm(query)
    .split(/[^\p{L}-]+/u)
    .filter((t) => t.length > 2 && !SKIP.has(t))
    .map((t) => (t.length > 4 ? t.replace(/[sx]$/, "") : t));
  if (wanted.length === 0) return [];
  const defs = await load<Defs>("definitions");
  const index = await sounds();
  // Laisse le temps d'afficher le message de recherche.
  await new Promise((resolve) => setTimeout(resolve, 30));
  const little = "(?:(?:de|du|des|d|la|le|les|l|\u00e0|au|un|une|en) ){0,2}";
  const phrase = new RegExp(" " + wanted.join("\\p{L}* " + little), "u");
  const hits: { word: string; pos: string; gloss: string; score: number; freq: number }[] = [];
  for (const head of Object.keys(defs)) {
    if (wanted.includes(head)) continue;
    let best: { pos: string; gloss: string; score: number } | null = null;
    for (const [pos, glosses] of own(defs, head) ?? []) {
      for (let rank = 0; rank < glosses.length; rank += 1) {
        const gloss = glosses[rank] ?? "";
        const lower = gloss.toLowerCase();
        if (!wanted.every((t) => lower.includes(t))) continue;
        const text = " " + lower.replace(/[^\p{L}-]+/gu, " ") + " ";
        if (!wanted.every((t) => text.includes(" " + t))) continue;
        const score = (phrase.test(text) ? 2 : 0) + (rank === 0 ? 1 : 0);
        if (!best || score > best.score) best = { pos, gloss, score };
      }
    }
    if (best) hits.push({ word: head, ...best, freq: index.lemmas.get(fold(head)) ?? 0 });
  }
  hits.sort((a, b) => b.score - a.score || b.freq - a.freq);
  return hits.slice(0, 60).map((h) => ({ title: h.word + " \u00b7 " + (POS[h.pos] ?? h.pos), link: h.word, lines: [h.gloss] }));
}
