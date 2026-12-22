// src/shared/unique-id.ts
// Lot T4d: identifiant unique (UUID version 4) sans module Node.js.
// Node.js, Electron et WebView2 (Tauri) fournissent crypto.randomUUID ;
// sinon, il est fabrique a partir de crypto.getRandomValues.

const HEX_DIGITS = "0123456789abcdef";

function uuidFromRandomBytes(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = ((bytes[6] ?? 0) & 15) | 64;
  bytes[8] = ((bytes[8] ?? 0) & 63) | 128;
  let result = "";
  for (let index = 0; index < 16; index++) {
    if (index === 4 || index === 6 || index === 8 || index === 10) {
      result += "-";
    }
    const value = bytes[index] ?? 0;
    result += HEX_DIGITS.charAt(value >> 4) + HEX_DIGITS.charAt(value & 15);
  }
  return result;
}

export function randomUUID(): string {
  const api = globalThis.crypto;
  if (typeof api.randomUUID === "function") {
    return api.randomUUID();
  }
  return uuidFromRandomBytes();
}
