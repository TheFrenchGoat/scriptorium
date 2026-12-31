// Image de l auteur : 512 px au plus, transparence gardee.
export async function fileToStampImage(file: File): Promise<{ d: string; r: number }> {
  const d = await fileToMapImage(file, 512, 0.9);
  const image = new Image();
  image.src = d;
  await image.decode();
  return { d, r: image.naturalWidth / Math.max(1, image.naturalHeight) };
}

// Reduit l image d une carte a 2000 px au plus, pour garder des sauvegardes legeres.
export function fileToMapImage(file: File, limit = 2000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 40 * 1024 * 1024) {
      reject(new Error("fichier trop lourd"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("lecture impossible"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("image illisible"));
      img.onload = () => {
        const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("canvas indisponible"));
          return;
        }
        context.imageSmoothingQuality = "high";
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
