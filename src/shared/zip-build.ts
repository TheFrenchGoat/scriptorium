// src/shared/zip-build.ts
// Lot T4 (conversion Tauri) : ecriture d archives ZIP sans Node.js
// (Uint8Array et DataView). Utilisable par la partie principale Electron
// (compression zlib fournie) comme par l interface (deflateRawWeb, qui
// utilise la compression du navigateur).
//
// Les formats OpenDocument et ePub exigent que le fichier mimetype soit le
// premier de l archive et ne soit pas compresse : l ordre des fichiers et le
// mode de stockage demandes sont respectes.
//
// Limites : pas de ZIP64 (moins de 4 Go et de 65 535 fichiers).

export interface ZipBuildEntry {
  // Chemin dans l archive, avec des barres obliques (ex. META-INF/manifest.xml).
  name: string;
  data: Uint8Array | string;
  // true : stocke sans compression (obligatoire pour mimetype).
  store?: boolean;
}

export interface ZipBuildOptions {
  // Compression deflate brute (sans en-tete zlib).
  deflateRaw: (data: Uint8Array) => Promise<Uint8Array>;
  // Calcul plus rapide du CRC-32 (facultatif) ; sinon, calcul par table.
  crc32?: (data: Uint8Array) => number;
  date?: Date;
  messages: { tooManyFiles: string; tooLarge: string };
}

const CRC_TABLE: number[] = buildCrcTable();

function buildCrcTable(): number[] {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table.push(c >>> 0);
  }
  return table;
}

// CRC-32 calcule par table (meme resultat que zlib).
export function crc32Table(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = (CRC_TABLE[(crc ^ (data[i] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Compression deflate brute du navigateur (aussi disponible dans Node).
export async function deflateRawWeb(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(new ArrayBuffer(data.length));
  copy.set(data);
  const stream = new CompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const results = await Promise.all([
    new Response(stream.readable).arrayBuffer(),
    writer.write(copy),
    writer.close()
  ]);
  return new Uint8Array(results[0]);
}

// Assemble plusieurs morceaux d octets en un seul.
export function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const chunk of chunks) total += chunk.length;
  const out = new Uint8Array(total);
  let position = 0;
  for (const chunk of chunks) {
    out.set(chunk, position);
    position += chunk.length;
  }
  return out;
}

function isPlainAscii(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) return false;
  }
  return true;
}

function toDosDateTime(date: Date): { time: number; day: number } {
  const year = Math.min(2107, Math.max(1980, date.getFullYear()));
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  };
}

// Construit une archive ZIP en memoire, fichiers dans l ordre donne.
export async function buildZipBytes(entries: readonly ZipBuildEntry[], options: ZipBuildOptions): Promise<Uint8Array> {
  if (entries.length > 0xffff) {
    throw new Error(options.messages.tooManyFiles);
  }

  const dos = toDosDateTime(options.date ?? new Date());
  const crcOf = options.crc32 ?? crc32Table;
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw: Uint8Array = typeof entry.data === "string" ? encoder.encode(entry.data) : entry.data;
    const store = entry.store === true;
    const body: Uint8Array = store ? raw : await options.deflateRaw(raw);
    const method = store ? 0 : 8;
    // Bit 11 : nom encode en UTF-8 (seulement s il contient autre chose que de l ASCII).
    const flags = isPlainAscii(entry.name) ? 0 : 0x0800;
    const crc = crcOf(raw);

    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, method, true);
    lv.setUint16(10, dos.time, true);
    lv.setUint16(12, dos.day, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, body.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);

    parts.push(local, name, body);

    const central = new Uint8Array(46);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, dos.time, true);
    cv.setUint16(14, dos.day, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, body.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);

    directory.push(central, name);

    offset += local.length + name.length + body.length;

    if (offset > 0xffffffff) {
      throw new Error(options.messages.tooLarge);
    }
  }

  const directoryBytes = concatBytes(directory);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, directoryBytes.length, true);
  ev.setUint32(16, offset, true);

  return concatBytes(parts.concat([directoryBytes, end]));
}
