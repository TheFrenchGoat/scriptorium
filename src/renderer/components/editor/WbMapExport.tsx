// Export de la carte : taille et format de l image.
import React, { useEffect, useRef, useState } from "react";
import { WB_EXPORT_SIZES, wbExportSize, type WbExportFormat } from "../../lib/wb-map-export";

interface Props {
  ratio: number;
  // Vrai quand l image est prete.
  run: (side: number, format: WbExportFormat) => Promise<boolean>;
  say: (fr: string, en: string) => string;
}

export function WbMapExport({ ratio, run, say }: Props): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<number>(WB_EXPORT_SIZES[0].side);
  const [format, setFormat] = useState<WbExportFormat>("png");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event: PointerEvent): void => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent): void => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => { window.removeEventListener("pointerdown", outside, true); window.removeEventListener("keydown", escape, true); };
  }, [open]);
  const start = (): void => {
    setBusy(true);
    // Laisse le bouton changer d aspect avant le calcul.
    window.setTimeout(() => {
      // En cas d erreur aussi, le bouton redevient utilisable.
      run(side, format)
        .then((done) => { if (done) setOpen(false); })
        .catch((error: unknown) => { console.error("[export carte]", error); })
        .finally(() => { setBusy(false); });
    }, 30);
  };
  return (
    <div className="wb-map-export-box" ref={box}>
      <button type="button" className={"wb-map-btn wb-map-export" + (open ? " is-active" : "")} aria-expanded={open} onClick={() => setOpen(!open)}>{say("Exporter en image", "Export as image")}</button>
      {open && (
        <div className="wb-map-export-menu" role="dialog" aria-label={say("Exporter en image", "Export as image")}>
          <span className="wb-map-label">{say("Taille", "Size")}</span>
          {WB_EXPORT_SIZES.map((entry) => {
     const size = wbExportSize(ratio, entry.side);
     return (
       <button key={entry.side} type="button" data-export-size={entry.side} aria-pressed={side === entry.side} className={"wb-map-btn wb-map-export-size" + (side === entry.side ? " is-active" : "")} onClick={() => setSide(entry.side)}>
         <span>{say(entry.fr, entry.en)}</span>
         <small>{String(size.width) + " \u00d7 " + String(size.height)}</small>
       </button>
     );
          })}
          <span className="wb-map-label">{say("Format", "Format")}</span>
   <div className="wb-map-row">
     {(["png", "jpeg"] as const).map((entry) => (<button key={entry} type="button" data-export-format={entry} aria-pressed={format === entry} className={"wb-map-btn" + (format === entry ? " is-active" : "")} onClick={() => setFormat(entry)}>{entry === "png" ? say("PNG, le plus net", "PNG, sharpest") : say("JPEG, plus l\u00e9ger", "JPEG, lighter")}</button>))}
          </div>
   <button type="button" className="wb-map-btn is-active wb-map-export-go" data-export-go disabled={busy} onClick={start}>{busy ? say("Pr\u00e9paration\u2026", "Preparing\u2026") : say("Exporter", "Export")}</button>
 </div>
      )}
    </div>
  );
}
