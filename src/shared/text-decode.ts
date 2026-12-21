// src/shared/text-decode.ts
// Decodage d un fichier texte a partir de ses octets, sans Buffer (lot T4b) :
// utilisable par le programme principal (Electron) et par l interface (Tauri).
//
// Encodage : UTF-8 avec BOM, UTF-16 LE ou BE avec BOM, UTF-8 sans BOM s il est
// valide, sinon Windows-1252. Resultat identique a l ancienne lecture avec
// Buffer (verifie par tests/e2e/lecture-partagee.spec.ts).

// Caracteres 0x80 a 0x9F de Windows-1252.
const WINDOWS_1252_HIGH = [
  0x20ac, 0x0081, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021,
  0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x008d, 0x017d, 0x008f,
  0x0090, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x009d, 0x017e, 0x0178
];

// Caracteres convertis par paquets (limite des arguments de fromCharCode).
const CHUNK_SIZE = 8192;

function decodeWindows1252(bytes: Uint8Array): string {
  const parts: string[] = [];
  let codes: number[] = [];

  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index] ?? 0;
    codes.push(byte >= 0x80 && byte <= 0x9f ? WINDOWS_1252_HIGH[byte - 0x80] ?? byte : byte);

    if (codes.length >= CHUNK_SIZE) {
      parts.push(String.fromCharCode(...codes));
      codes = [];
    }
  }

  parts.push(String.fromCharCode(...codes));
  return parts.join('');
}

// UTF-16 : deux octets par unite, octet final isole ignore, demi-caracteres
// isoles gardes tels quels (comme Buffer).
function decodeUtf16(bytes: Uint8Array, start: number, littleEndian: boolean): string {
  const parts: string[] = [];
  let codes: number[] = [];

  for (let index = start; index + 1 < bytes.length; index += 2) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1] ?? 0;
    codes.push(littleEndian ? first + second * 256 : first * 256 + second);

    if (codes.length >= CHUNK_SIZE) {
      parts.push(String.fromCharCode(...codes));
      codes = [];
    }
  }

  parts.push(String.fromCharCode(...codes));
  return parts.join('');
}

// Texte UTF-8 tel quel (BOM garde, sequences invalides remplacees), comme
// Buffer.toString('utf-8') : sert aux fichiers XML des archives.
export function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
}

// UTF-8 (avec ou sans BOM), UTF-16 (avec BOM), sinon Windows-1252.
export function decodeTextBytes(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return decodeUtf8(bytes.subarray(3));
  }

  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return decodeUtf16(bytes, 2, true);
  }

  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return decodeUtf16(bytes, 2, false);
  }

  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return decodeWindows1252(bytes);
  }
}
