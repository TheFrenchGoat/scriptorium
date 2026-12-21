// src/main/export-images.ts
// Images du document d export (portraits de la bible) : lecture des data URL.
// Lot T4 : le decodage est dans src/shared/image-data-url.ts (utilisable aussi
// par l interface) ; ici, les octets sont rendus sous forme de Buffer.

import { decodeImageDataUrlBytes } from "../shared/image-data-url";

export interface DecodedExportImage {
  data: Buffer;
  extension: "jpg" | "png";
  mediaType: "image/jpeg" | "image/png";
}

// JPEG ou PNG en base64 -> octets ; tout le reste est refuse (null).
export function decodeImageDataUrl(dataUrl: string): DecodedExportImage | null {
  const decoded = decodeImageDataUrlBytes(dataUrl);
  if (decoded === null) return null;
  return {
    data: Buffer.from(decoded.data.buffer, decoded.data.byteOffset, decoded.data.byteLength),
    extension: decoded.extension,
    mediaType: decoded.mediaType
  };
}
