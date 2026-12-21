// src/shared/image-data-url.ts
// Lot T4 (conversion Tauri) : images du document d export (portraits de la
// bible) lues dans les data URL, sans Node.js. Seuls JPEG et PNG en base64
// sont acceptes ; tout le reste est refuse (null).

export interface DecodedImageBytes {
  data: Uint8Array;
  extension: "jpg" | "png";
  mediaType: "image/jpeg" | "image/png";
}

const JPEG_PREFIX = "data:image/jpeg;base64,";
const PNG_PREFIX = "data:image/png;base64,";

// Lettres, chiffres, + et /, puis au plus deux signes = a la fin.
function isBase64Body(text: string): boolean {
  if (text.length === 0) return false;
  let padding = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 61) {
      padding += 1;
      if (padding > 2) return false;
      continue;
    }
    if (padding > 0) return false;
    const ok =
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      (code >= 48 && code <= 57) ||
      code === 43 ||
      code === 47;
    if (!ok) return false;
  }
  return padding < text.length;
}

export function decodeImageDataUrlBytes(dataUrl: string): DecodedImageBytes | null {
  let png = false;
  let body = "";
  if (dataUrl.startsWith(PNG_PREFIX)) {
    png = true;
    body = dataUrl.slice(PNG_PREFIX.length);
  } else if (dataUrl.startsWith(JPEG_PREFIX)) {
    body = dataUrl.slice(JPEG_PREFIX.length);
  } else {
    return null;
  }
  if (!isBase64Body(body)) return null;

  let binary = "";
  try {
    binary = atob(body);
  } catch {
    // Longueur impossible pour du base64 : image refusee.
    return null;
  }
  if (binary.length === 0) return null;

  const data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);

  return png
    ? { data, extension: "png", mediaType: "image/png" }
    : { data, extension: "jpg", mediaType: "image/jpeg" };
}
