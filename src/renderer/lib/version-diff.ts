// Comparaison de deux textes paragraphe par paragraphe.
export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

export function htmlToParagraphs(html: string): string[] {
  const body = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, '\n'), 'text/html').body;
  const blocks = Array.from(body.childNodes).map((node) => (node.textContent ?? '').replace(/\u200b/g, '').trim());
  return blocks.filter(Boolean);
}

/** Plus longue suite commune ; « before » est la version, « after » le texte actuel. */
export function compareParagraphs(before: readonly string[], after: readonly string[]): DiffLine[] {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end += 1;
  const a = before.slice(start, before.length - end);
  const b = after.slice(start, after.length - end);
  const line = (kind: DiffLine['kind']) => (text: string): DiffLine => ({ kind, text });
  let middle: DiffLine[] = [];

  // Au-delà, le calcul serait trop lourd : tout est montré retiré puis ajouté.
  if (a.length * b.length > 4_000_000) middle = [...a.map(line('removed')), ...b.map(line('added'))];
  else {
    const width = b.length + 1;
    const table = new Uint32Array((a.length + 1) * width);
    for (let i = a.length - 1; i >= 0; i -= 1) {
      for (let j = b.length - 1; j >= 0; j -= 1) {
 table[i * width + j] = a[i] === b[j] ? table[(i + 1) * width + j + 1]! + 1 : Math.max(table[(i + 1) * width + j]!, table[i * width + j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        middle.push({ kind: 'same', text: a[i]! });
 i += 1;
        j += 1;
      } else if (i < a.length && (j >= b.length || table[(i + 1) * width + j]! >= table[i * width + j + 1]!)) {
 middle.push({ kind: 'removed', text: a[i]! });
 i += 1;
      } else {
        middle.push({ kind: 'added', text: b[j]! });
        j += 1;
      }
    }
  }
  return [...before.slice(0, start).map(line('same')), ...middle, ...before.slice(before.length - end).map(line('same'))];
}
