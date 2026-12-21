// src/shared/zip-read.ts
// Lecture d une archive ZIP a partir de ses octets, sans Node.js (lot T4b).
//
// Les documents Word (.docx) et LibreOffice (.odt) sont des archives ZIP. Ce
// lecteur remplace adm-zip pour les imports : il fonctionne dans le programme
// principal (Electron) comme dans l interface (Tauri). La decompression passe
// par DecompressionStream (deflate-raw), presente dans Node.js et WebView2.
//
// Pris en charge : fichiers stockes ou compresses (deflate), descripteurs de
// donnees, noms UTF-8. Refuses : archives chiffrees et ZIP64 (inutiles pour
// des documents). Chaque fichier lu est controle (taille et CRC-32).

export type InflateRaw = (data: Uint8Array) => Promise<Uint8Array>;

export interface ZipArchive {
  // Noms des fichiers de l archive, dans l ordre du repertoire central.
  names: string[];
  has(name: string): boolean;
  read(name: string): Promise<Uint8Array>;
}

interface ZipEntryInfo {
  flags: number;
  method: number;
  crc: number;
  compressedSize: number;
  size: number;
  localOffset: number;
}

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const END_RECORD_SIZE = 22;
const CENTRAL_HEADER_SIZE = 46;
const LOCAL_HEADER_SIZE = 30;
const MAX_COMMENT_SIZE = 65535;
const ZIP64_MARK = 0xffffffff;

function u16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) + (bytes[offset + 1] ?? 0) * 256;
}

function u32(bytes: Uint8Array, offset: number): number {
  return u16(bytes, offset) + u16(bytes, offset + 2) * 65536;
}

let crcTable: number[] | null = null;

function getCrcTable(): number[] {
  if (crcTable) {
    return crcTable;
  }

  const table: number[] = [];

  for (let n = 0; n < 256; n++) {
    let c = n;

    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }

    table.push(c >>> 0);
  }

  crcTable = table;
  return table;
}

// Somme de controle CRC-32 (celle des archives ZIP).
export function zipCrc32(data: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;

  for (let index = 0; index < data.length; index++) {
    crc = (table[(crc ^ (data[index] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

// Decompression deflate brute avec les outils du navigateur (et de Node.js).
export async function inflateRawWeb(data: Uint8Array): Promise<Uint8Array> {
  const input = new Uint8Array(data.length);
  input.set(data);

  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const writing = writer.write(input).then(() => writer.close());
  void writing.catch(() => undefined);

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const part = await reader.read();

    if (part.done) {
      break;
    }

    chunks.push(part.value);
    total += part.value.length;
  }

  await writing;

  const output = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

function findEndRecord(bytes: Uint8Array): number {
  const last = bytes.length - END_RECORD_SIZE;
  const first = Math.max(0, last - MAX_COMMENT_SIZE);

  for (let offset = last; offset >= first; offset--) {
    if (u32(bytes, offset) === END_SIGNATURE) {
      return offset;
    }
  }

  throw new Error('ZIP : fin d archive introuvable.');
}

// Lit le repertoire de l archive. Les fichiers sont decompresses a la demande
// par read(). Une archive illisible leve une erreur tout de suite.
export function readZipArchive(bytes: Uint8Array, inflateRaw: InflateRaw = inflateRawWeb): ZipArchive {
  const end = findEndRecord(bytes);
  const count = u16(bytes, end + 10);
  const directorySize = u32(bytes, end + 12);
  const directoryOffset = u32(bytes, end + 16);

  if (count === 0xffff || directorySize === ZIP64_MARK || directoryOffset === ZIP64_MARK) {
    throw new Error('ZIP : format ZIP64 non pris en charge.');
  }

  if (directoryOffset + directorySize > end) {
    throw new Error('ZIP : repertoire central invalide.');
  }

  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, ZipEntryInfo>();
  const names: string[] = [];
  let offset = directoryOffset;

  for (let index = 0; index < count; index++) {
    if (offset + CENTRAL_HEADER_SIZE > end || u32(bytes, offset) !== CENTRAL_SIGNATURE) {
      throw new Error('ZIP : repertoire central invalide.');
    }

    const nameLength = u16(bytes, offset + 28);
    const extraLength = u16(bytes, offset + 30);
    const commentLength = u16(bytes, offset + 32);
    const nameEnd = offset + CENTRAL_HEADER_SIZE + nameLength;

    if (nameEnd > end) {
      throw new Error('ZIP : repertoire central invalide.');
    }

    const name = decoder.decode(bytes.subarray(offset + CENTRAL_HEADER_SIZE, nameEnd));
    const info: ZipEntryInfo = {
      flags: u16(bytes, offset + 8),
      method: u16(bytes, offset + 10),
      crc: u32(bytes, offset + 16),
      compressedSize: u32(bytes, offset + 20),
      size: u32(bytes, offset + 24),
      localOffset: u32(bytes, offset + 42)
    };

    if (info.compressedSize === ZIP64_MARK || info.size === ZIP64_MARK || info.localOffset === ZIP64_MARK) {
      throw new Error('ZIP : format ZIP64 non pris en charge.');
    }

    if (!entries.has(name)) {
      entries.set(name, info);
      names.push(name);
    }

    offset = nameEnd + extraLength + commentLength;
  }

  const read = async (name: string): Promise<Uint8Array> => {
    const info = entries.get(name);

    if (!info) {
      throw new Error('ZIP : fichier absent de l archive.');
    }

    if ((info.flags & 1) !== 0) {
      throw new Error('ZIP : fichier chiffre.');
    }

    const local = info.localOffset;

    if (local + LOCAL_HEADER_SIZE > bytes.length || u32(bytes, local) !== LOCAL_SIGNATURE) {
      throw new Error('ZIP : en-tete local invalide.');
    }

    const start = local + LOCAL_HEADER_SIZE + u16(bytes, local + 26) + u16(bytes, local + 28);
    const stop = start + info.compressedSize;

    if (stop > bytes.length) {
      throw new Error('ZIP : donnees tronquees.');
    }

    const data = bytes.subarray(start, stop);
    let output: Uint8Array;

    if (info.size === 0 && info.compressedSize === 0) {
      output = new Uint8Array(0);
    } else if (info.method === 0) {
      output = data.slice();
    } else if (info.method === 8) {
      output = await inflateRaw(data);
    } else {
      throw new Error('ZIP : methode de compression non prise en charge.');
    }

    if (output.length !== info.size) {
      throw new Error('ZIP : taille incorrecte.');
    }

    if (zipCrc32(output) !== info.crc) {
      throw new Error('ZIP : fichier abime (CRC).');
    }

    return output;
  };

  return {
    names,
    has: (name: string): boolean => entries.has(name),
    read
  };
}
