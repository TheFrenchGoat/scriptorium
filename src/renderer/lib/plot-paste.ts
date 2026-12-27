// Lecture d'un tableau copié depuis un tableur (colonnes séparées par des
// tabulations, cases à plusieurs lignes entre guillemets).
export function parseTable(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i < source.length; i += 1) {
    const char = source.charAt(i);
    if (quoted) {
      if (char === '"' && source.charAt(i + 1) === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === '\t') {
      row.push(cell.trim());
      cell = '';
    } else if (char === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  row.push(cell.trim());
  rows.push(row);
  return rows;
}

export type TableField = 'number' | 'when' | 'title' | 'summary' | 'column';

export interface TableColumn {
  index: number;
  header: string;
  field: TableField;
}

export interface TableRead {
  columns: TableColumn[];
  /** Lignes non vides, sous les titres de colonnes. */
  lines: string[][];
}

const KNOWN: [TableField, RegExp][] = [
  ['number', /^(n|n°|nº|#|no|num[ée]ro|chapitre|sc[èe]ne|chapter|scene)$/i],
  ['when', /^(temps|quand|date|moment|when|time)$/i],
  ['title', /^(titre|title)$/i],
  ['summary', /^(intrigue|r[ée]sum[ée].*|summary)$/i]
];

/** La première ligne donne les titres ; renvoie null s'il n'y a rien à reprendre. */
export function readPastedTable(text: string): TableRead | null {
  const rows = parseTable(text).filter((row) => row.some((cell) => cell !== ''));
  const header = rows[0];
  if (!header || rows.length < 2) return null;
  const used = new Set<TableField>();
  const columns: TableColumn[] = [];
  header.forEach((name, index) => {
    if (!name) return;
    let field: TableField = KNOWN.find(([, pattern]) => pattern.test(name))?.[0] ?? 'column';
    if (field !== 'column' && used.has(field)) field = 'column';
    used.add(field);
    columns.push({ index, header: name, field });
  });
  // Les lignes ne contenant qu'un numéro sont des lignes vides du tableau.
  const useful = columns.filter((column) => column.field !== 'number');
  const lines = rows.slice(1).filter((row) => useful.some((column) => row[column.index]));
  return useful.length > 0 && lines.length > 0 ? { columns, lines } : null;
}
