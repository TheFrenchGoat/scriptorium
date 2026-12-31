// Notes secretes : posees sur la carte, jamais dans l image exportee.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { WbNote } from "../../../shared/wb-draw";
import type { WbPoint } from "../../../shared/wb-map";
import { Icon } from "../common/Icon";
import { SearchSelect, type SearchSelectOption } from "../common/SearchSelect";

type Say = (fr: string, en: string) => string;
type Patch = Partial<Pick<WbNote, "t" | "s" | "i">>;

// Champ enregistre apres une pause, en quittant le champ ou a la fermeture.
function useSaved(stored: string, write: (value: string) => void): { value: string; onChange: (value: string) => void; flush: () => void } {
  const [value, setValue] = useState(stored);
  const known = useRef(stored);
  const latest = useRef({ value, write });
  useLayoutEffect(() => { latest.current = { value, write }; });
  const flush = (): void => {
    const now = latest.current;
    if (now.value === known.current) return;
    known.current = now.value;
    now.write(now.value);
  };
  const flushRef = useRef(flush);
  useLayoutEffect(() => { flushRef.current = flush; });
  // Une annulation a change le texte : il est repris.
  useEffect(() => {
    if (stored === known.current) return;
    known.current = stored;
    setValue(stored);
  }, [stored]);
  useEffect(() => {
    if (value === known.current) return undefined;
    const timer = window.setTimeout(() => flushRef.current(), 1500);
    return () => window.clearTimeout(timer);
  }, [value]);
  useEffect(() => () => flushRef.current(), []);
  return { value, onChange: setValue, flush };
}

function NoteEditor({ note, options, say, onEdit, onOpenItem, onRemove, onClose }: { note: WbNote; options: SearchSelectOption[]; say: Say; onEdit: (patch: Patch) => void; onOpenItem: (id: string) => void; onRemove: () => void; onClose: () => void }): React.ReactElement {
  const title = useSaved(note.t ?? "", (t) => onEdit({ t }));
  const body = useSaved(note.s ?? "", (s) => onEdit({ s }));
  const linked = options.some((option) => option.value === note.i) ? note.i ?? "" : "";
  return (
    <div className={"wb-map-note-box" + (note.x > 0.6 ? " is-left" : "") + (note.y > 0.55 ? " is-up" : "")} role="dialog" aria-label={say("Note secr\u00e8te", "Secret note")}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
      <div className="wb-map-note-head">
        <input type="text" className="wb-map-name-input" data-note-title autoFocus maxLength={80} placeholder={say("Titre de la note", "Note title")} aria-label={say("Titre de la note", "Note title")} value={title.value} onChange={(event) => title.onChange(event.target.value)} onBlur={title.flush} />
        <button type="button" className="wb-map-icon-btn" data-note-close title={say("Fermer", "Close")} aria-label={say("Fermer", "Close")} onClick={onClose}><Icon name="close" size={14} /></button>
      </div>
      <textarea className="wb-map-name-input" data-note-text rows={6} maxLength={4000} placeholder={say("Un secret, un \u00e9v\u00e9nement, une id\u00e9e\u2026", "A secret, an event, an idea\u2026")} aria-label={say("Texte de la note", "Note text")} value={body.value} onChange={(event) => body.onChange(event.target.value)} onBlur={body.flush} />
      <SearchSelect id="wbMapNoteItem" ariaLabel={say("Fiche li\u00e9e", "Linked sheet")} value={linked} options={[{ value: "", label: say("Aucune fiche li\u00e9e", "No linked sheet") }, ...options]} onChange={(i) => onEdit({ i })} />
      <div className="wb-map-row">
 {linked && <button type="button" className="wb-map-btn" data-note-open-item onClick={() => onOpenItem(linked)}>{say("Ouvrir la fiche", "Open the sheet")}</button>}
 <button type="button" className="wb-map-btn" data-note-remove onClick={onRemove}>{say("Supprimer", "Delete")}</button>
      </div>
    </div>
  );
}

interface Props {
  notes: readonly WbNote[];
  open: string | null;
  setOpen: (id: string | null) => void;
  locate: (clientX: number, clientY: number) => WbPoint | null;
  onChange: (notes: WbNote[]) => void;
  options: SearchSelectOption[];
  onOpenItem: (id: string) => void;
  say: Say;
}

export function WbMapNotes({ notes, open, setOpen, locate, onChange, options, onOpenItem, say }: Props): React.ReactElement {
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; fromX: number; fromY: number; moved: boolean } | null>(null);
  const edit = (id: string, patch: Patch): void => onChange(notes.map((note) => {
    if (note.id !== id) return note;
    const next = { ...note, ...patch };
    for (const key of ["t", "s", "i"] as const) if (!next[key]) delete next[key];
    return next;
  }));
  return (
    <>
      {notes.map((note) => {
        const spot = drag?.id === note.id ? drag : note;
        const name = note.t || say("Note secr\u00e8te", "Secret note");
 return (
          <div key={note.id} className={"wb-map-pin wb-map-note-pin" + (open === note.id ? " is-open" : "")} data-note={note.id} style={{ left: String(spot.x * 100) + "%", top: String(spot.y * 100) + "%" }} onClick={(event) => event.stopPropagation()}>
            <button type="button" className="wb-map-note-dot" title={name} aria-label={name}
       onPointerDown={(event) => { if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); setDrag({ id: note.id, x: note.x, y: note.y, fromX: event.clientX, fromY: event.clientY, moved: false }); }}
       onPointerMove={(event) => {
         if (drag?.id !== note.id) return;
  const point = locate(event.clientX, event.clientY);
  if (point && (drag.moved || Math.abs(event.clientX - drag.fromX) + Math.abs(event.clientY - drag.fromY) > 4)) setDrag({ ...drag, ...point, moved: true });
       }}
       onPointerUp={() => {
  if (drag?.id !== note.id) return;
         if (drag.moved) onChange(notes.map((entry) => (entry.id === note.id ? { ...entry, x: Math.round(drag.x * 10000) / 10000, y: Math.round(drag.y * 10000) / 10000 } : entry)));
         else setOpen(open === note.id ? null : note.id);
  setDrag(null);
       }}
onPointerCancel={() => setDrag(null)}
       onKeyDown={(event) => { if (event.key === "Enter") setOpen(note.id); }}><Icon name="notes" size={14} /></button>
     {open === note.id && !drag?.moved && (
       <NoteEditor note={note} options={options} say={say} onEdit={(patch) => edit(note.id, patch)} onOpenItem={onOpenItem} onClose={() => setOpen(null)}
  onRemove={() => { setOpen(null); onChange(notes.filter((entry) => entry.id !== note.id)); }} />
            )}
          </div>
 );
      })}
    </>
  );
}
