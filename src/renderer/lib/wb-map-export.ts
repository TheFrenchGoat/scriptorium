// Export d une carte en image PNG : fond, dessin et lieux.
export interface WbExportPin { x: number; y: number; name: string; color: string }

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image illisible"));
    image.src = src;
  });
}

export async function exportWbMap(stage: HTMLElement, name: string, pins: readonly WbExportPin[]): Promise<void> {
  const source = stage.querySelector("img");
  if (!source || !source.naturalWidth || !source.naturalHeight) throw new Error("carte absente");
  const width = Math.max(1600, Math.min(2400, source.naturalWidth));
  const height = Math.max(1, Math.round((width * source.naturalHeight) / source.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas indisponible");
  context.drawImage(source, 0, 0, width, height);
  // Le dessin seulement : la couche des aides (selection, quadrillage) est laissee.
  for (const layer of Array.from(stage.querySelectorAll("svg.wb-draw-art"))) {
    const copy = layer.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("width", String(width));
    copy.setAttribute("height", String(height));
    copy.style.fontFamily = "Roboto, 'Segoe UI', Arial, sans-serif";
    const xml = new XMLSerializer().serializeToString(copy);
    context.drawImage(await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)), 0, 0, width, height);
  }
  const unit = width / 1000;
  context.font = "bold " + String(Math.round(15 * unit)) + "px sans-serif";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  for (const pin of pins) {
    const x = pin.x * width;
    const y = pin.y * height;
    context.beginPath();
    context.arc(x, y, 7 * unit, 0, Math.PI * 2);
    context.fillStyle = pin.color;
    context.fill();
    context.lineWidth = 2 * unit;
    context.strokeStyle = "#ffffff";
    context.stroke();
    context.lineWidth = 4 * unit;
    context.strokeText(pin.name, x + 11 * unit, y);
    context.fillStyle = "#2b2118";
    context.fillText(pin.name, x + 11 * unit, y);
  }
  const link = document.createElement("a");
  link.download = (name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "carte") + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
