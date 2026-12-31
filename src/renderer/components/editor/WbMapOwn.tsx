// Images de l auteur, posees sur la carte comme des tampons.
import React, { useRef } from "react";
import type { WbOwnStamp } from "../../../shared/wb-draw";
import { Icon } from "../common/Icon";

interface Props {
  own: readonly WbOwnStamp[];
  active: string | null;
  onPick: (id: string) => void;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  say: (fr: string, en: string) => string;
}

export function WbMapOwn({ own, active, onPick, onAdd, onRemove, say }: Props): React.ReactElement {
  const input = useRef<HTMLInputElement | null>(null);
  return (
    <>
      {own.length > 0 && (
        <div className="wb-map-tiles">
          {own.map((image) => (
     <div key={image.id} className="wb-map-own" data-own={image.id}>
       <button type="button" aria-pressed={active === image.id} title={image.n} className={"wb-map-btn wb-map-tile" + (active === image.id ? " is-active" : "")} onClick={() => onPick(image.id)}>
         <img className="wb-map-thumb" src={image.d} alt="" draggable={false} />
         <span>{image.n}</span>
       </button>
       <button type="button" className="wb-map-own-remove" data-own-remove title={say("Retirer cette image", "Remove this image")} aria-label={say("Retirer cette image", "Remove this image")} onClick={() => onRemove(image.id)}><Icon name="close" size={11} /></button>
     </div>
          ))}
        </div>
      )}
      <div className="wb-map-row">
        <button type="button" className="wb-map-btn" data-own-add onClick={() => input.current?.click()}>{say("Ajouter des images", "Add images")}</button>
      </div>
      <input ref={input} type="file" multiple data-own-file accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" style={{ display: "none" }} onChange={(event) => { onAdd(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
    </>
  );
}
