// tests/e2e/zip-partage.spec.ts
// Lot T4 (conversion Tauri) : archives ZIP et images des exports ecrites sans
// Node.js (src/shared). Fonctions pures : l application n est pas lancee.
// - meme archive, octet pour octet, que la version precedente (zlib) ;
// - archive lisible avec la compression du navigateur (CompressionStream) ;
// - images data URL decodees comme avant, entrees invalides refusees.

import { expect, test } from "@playwright/test";
import zlib from "node:zlib";
import { buildZip, type ZipEntry } from "../../src/main/zip-writer";
import { decodeImageDataUrl } from "../../src/main/export-images";
import { buildZipBytes, crc32Table, deflateRawWeb, type ZipBuildEntry } from "../../src/shared/zip-build";
import { decodeImageDataUrlBytes } from "../../src/shared/image-data-url";

const DATE = new Date(2026, 11, 21, 10, 30, 0);
const MESSAGES = { tooManyFiles: "trop de fichiers", tooLarge: "archive trop grande" };
const MIMETYPE = "application/vnd.oasis.opendocument.text";
const ACCENTED = "images/caf" + String.fromCharCode(233) + ".bin";

function nodeDeflate(data: Uint8Array): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    zlib.deflateRaw(data, { level: 9 }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

function sampleBinary(): Uint8Array {
  const data = new Uint8Array(3000);
  for (let i = 0; i < data.length; i++) data[i] = (i * 7 + 3) % 251;
  return data;
}

function sampleEntries(): ZipBuildEntry[] {
  return [
    { name: "mimetype", data: MIMETYPE, store: true },
    { name: "content.xml", data: "<office>" + "Bonjour le monde. ".repeat(200) + "</office>" },
    { name: ACCENTED, data: sampleBinary() }
  ];
}

interface ReadEntry {
  method: number;
  flags: number;
  content: Uint8Array;
}

// Lit une archive (repertoire central), decompresse et verifie chaque CRC.
function readZip(data: Uint8Array): Map<string, ReadEntry> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = -1;
  for (let i = data.length - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("fin d archive introuvable");
  const count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const entries = new Map<string, ReadEntry>();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error("repertoire invalide");
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const crc = view.getUint32(offset + 16, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const local = view.getUint32(offset + 42, true);
    const name = decoder.decode(data.subarray(offset + 46, offset + 46 + nameLength));
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const body = data.subarray(start, start + size);
    const content = method === 8 ? new Uint8Array(zlib.inflateRawSync(body)) : body;
    if ((zlib.crc32(content) >>> 0) !== crc) throw new Error("CRC faux : " + name);
    entries.set(name, { method, flags, content });
    offset += 46 + nameLength;
  }
  return entries;
}

test("ZIP partage : meme archive que la version precedente, lisible avec la compression du navigateur", async () => {
  const entries = sampleEntries();
  const mainEntries: ZipEntry[] = entries.map((entry) => ({
    name: entry.name,
    data: typeof entry.data === "string" ? entry.data : Buffer.from(entry.data),
    store: entry.store
  }));
  const viaMain = await buildZip(mainEntries, DATE);
  const viaShared = await buildZipBytes(entries, { deflateRaw: nodeDeflate, date: DATE, messages: MESSAGES });
  expect(Buffer.from(viaShared).equals(viaMain), "meme archive octet pour octet").toBe(true);

  const binary = sampleBinary();
  expect(crc32Table(binary)).toBe(zlib.crc32(binary) >>> 0);

  const viaWeb = await buildZipBytes(entries, { deflateRaw: deflateRawWeb, date: DATE, messages: MESSAGES });
  const read = readZip(viaWeb);
  expect(Array.from(read.keys())).toEqual(entries.map((entry) => entry.name));
  expect(new TextDecoder().decode(viaWeb.subarray(30, 38)), "mimetype en premier").toBe("mimetype");
  const mimetype = read.get("mimetype");
  expect(mimetype?.method).toBe(0);
  expect(new TextDecoder().decode(mimetype?.content)).toBe(MIMETYPE);
  const content = read.get("content.xml");
  expect(content?.method).toBe(8);
  expect(new TextDecoder().decode(content?.content)).toBe(entries[1]?.data);
  const image = read.get(ACCENTED);
  expect(image?.flags, "nom en UTF-8").toBe(0x0800);
  expect(Buffer.from(image?.content ?? new Uint8Array(0)).equals(Buffer.from(binary))).toBe(true);

  const many: ZipBuildEntry[] = [];
  for (let i = 0; i < 65536; i++) many.push({ name: "a", data: "", store: true });
  await expect(buildZipBytes(many, { deflateRaw: nodeDeflate, messages: MESSAGES })).rejects.toThrow("trop de fichiers");
});

test("Images des exports : data URL decodees comme avant, entrees invalides refusees", () => {
  const bytes = Buffer.from(sampleBinary());
  for (const kind of ["png", "jpeg"]) {
    const url = "data:image/" + kind + ";base64," + bytes.toString("base64");
    const shared = decodeImageDataUrlBytes(url);
    expect(shared).not.toBeNull();
    expect(Buffer.from(shared?.data ?? new Uint8Array(0)).equals(bytes)).toBe(true);
    expect(shared?.extension).toBe(kind === "png" ? "png" : "jpg");
    const viaMain = decodeImageDataUrl(url);
    expect(viaMain?.data.equals(bytes)).toBe(true);
    expect(viaMain?.mediaType).toBe("image/" + kind);
  }
  const invalid = [
    "data:image/gif;base64,AAAA",
    "data:image/png;base64,",
    "data:image/png;base64,====",
    "data:image/png;base64,AB@D",
    "data:image/png;base64,AA=A",
    "image/png;base64,AAAA"
  ];
  for (const url of invalid) {
    expect(decodeImageDataUrlBytes(url), url).toBeNull();
    expect(decodeImageDataUrl(url), url).toBeNull();
  }
});
