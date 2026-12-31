// Calculs de rendu des cartes : cotes naturelles, pinceau doux et pose en semis.

// Nombre entre 0 et 1, toujours le meme pour les memes numeros.
export function wbNoise(a: number, b: number): number {
  let h = (Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Contour irregulier, en unites du dessin. Il ne depend que du trace : la cote
// garde donc sa forme quand on deplace le continent.
export function wbCoast(p: readonly number[], height: number, level: 1 | 2): string[] {
  const count = Math.floor(p.length / 2);
  const stride = Math.max(1, Math.ceil(count / (level === 2 ? 45 : 70)));
  const anchors: [number, number][] = [];
  for (let n = 0; n < count; n += stride) anchors.push([(p[n * 2] ?? 0) * 1000, (p[n * 2 + 1] ?? 0) * height]);
  const force = level === 2 ? 0.26 : 0.14;
  const out: string[] = [];
  const add = (x: number, y: number): void => { out.push(String(Math.round(x * 10) / 10) + "," + String(Math.round(y * 10) / 10)); };
  const split = (ax: number, ay: number, bx: number, by: number, part: number, node: number): void => {
    const length = Math.hypot(bx - ax, by - ay);
    if (length < 7 || node >= 64) return;
    const push = (wbNoise(part, node) - 0.5) * 2 * force;
    const x = (ax + bx) / 2 - (by - ay) * push;
    const y = (ay + by) / 2 + (bx - ax) * push;
    split(ax, ay, x, y, part, node * 2);
    add(x, y);
    split(x, y, bx, by, part, node * 2 + 1);
  };
  anchors.forEach(([x, y], n) => {
    const [bx, by] = anchors[(n + 1) % anchors.length] ?? [x, y];
    add(x, y);
    split(x, y, bx, by, n, 1);
  });
  return out;
}

// Traits superposes, du plus large au plus fin, qui donnent un bord fondu sans filtre.
export function wbRings(width: number, soft: number): { w: number; a: number }[] {
  if (soft <= 0) return [{ w: width, a: 1 }];
  const s = Math.min(1, soft / 100);
  const steps = 9;
  const rings: { w: number; a: number }[] = [];
  let before = 0;
  for (let n = 1; n <= steps; n += 1) {
    const t = n / steps;
    const cover = t * t * (3 - 2 * t);
    const from = width * (1 + 0.45 * s);
    const to = width * (1 - 0.85 * s);
    rings.push({ w: from + (to - from) * ((n - 1) / (steps - 1)), a: n === steps ? 1 : 1 - (1 - cover) / (1 - before) });
    before = cover;
  }
  return rings;
}

export interface WbSeed { x: number; y: number; w: number; v: number; m: boolean }
interface SowOptions { ratio: number; radius: number; gap: number; size: number; variants: number }

// Elements semes le long d un geste. Allonger le geste ne change pas ceux deja poses.
export function wbSow(path: readonly number[], { ratio, radius, gap, size, variants }: SowOptions): WbSeed[] {
  const startX = path[0] ?? 0;
  const startY = path[1] ?? 0;
  const key = Math.round(startX * 9973) + Math.round(startY * 7919) * 31;
  let count = 0;
  const random = (): number => { count += 1; return wbNoise(key, count); };
  const seeds: WbSeed[] = [];
  const near = Math.max(0.004, gap);
  const sow = (cx: number, cy: number): void => {
    for (let n = 0; n < 4; n += 1) {
      const angle = random() * Math.PI * 2;
      const far = Math.sqrt(random()) * radius;
      const scale = 0.8 + random() * 0.4;
      const v = Math.floor(random() * variants);
      const m = random() < 0.5;
      const x = cx + Math.cos(angle) * far;
      const y = cy + Math.sin(angle) * far * ratio;
      if (seeds.length >= 400 || x < 0 || x > 1 || y < 0 || y > 1) continue;
      if (seeds.some((seed) => Math.hypot(seed.x - x, (seed.y - y) / ratio) < near)) continue;
      seeds.push({ x: Math.round(x * 10000) / 10000, y: Math.round(y * 10000) / 10000, w: Math.round(size * scale * 10000) / 10000, v, m });
    }
  };
  sow(startX, startY);
  const step = Math.max(0.006, near * 0.5);
  let left = step;
  for (let n = 2; n + 1 < path.length; n += 2) {
    const ax = path[n - 2] ?? 0;
    const ay = path[n - 1] ?? 0;
    const bx = path[n] ?? 0;
    const by = path[n + 1] ?? 0;
    const length = Math.hypot(bx - ax, (by - ay) / ratio);
    let done = 0;
    while (length - done >= left) {
      done += left;
      left = step;
      sow(ax + ((bx - ax) * done) / length, ay + ((by - ay) * done) / length);
    }
    left -= length - done;
  }
  // Du haut vers le bas : ce qui est plus bas passe devant.
  return seeds.sort((a, b) => a.y - b.y);
}
