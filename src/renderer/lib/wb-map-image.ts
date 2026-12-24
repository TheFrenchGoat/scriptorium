// Reduit l image d une carte a 2000 px au plus, pour garder des sauvegardes legeres.
export function fileToMapImage(file: File): Promise<string> {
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
        const scale = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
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
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
