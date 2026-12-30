// Navigation sur la carte : zoom vers la souris et deplacement en la faisant glisser.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const MIN = 25;
const MAX = 600;

interface Options {
  scrollRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  // Change quand la carte affichee change.
  mapKey: string;
  // Vrai si aucun outil n est en main : le clic gauche deplace alors la carte.
  idle: boolean;
}

export function useWbMapNav({ scrollRef, stageRef, mapKey, idle }: Options) {
  const [zoom, setZoom] = useState(100);
  const target = useRef(100);
  const anchor = useRef<{ fx: number; fy: number; x: number; y: number } | null>(null);
  const idleRef = useRef(idle);
  useLayoutEffect(() => { idleRef.current = idle; });

  // Garde sous la souris (ou au centre) le meme point de la carte.
  const zoomTo = (value: number, x?: number, y?: number): void => {
    const next = Math.min(MAX, Math.max(MIN, Math.round(value)));
    if (next === target.current) return;
    const box = scrollRef.current?.getBoundingClientRect();
    const stage = stageRef.current?.getBoundingClientRect();
    if (box && stage && stage.width > 0 && stage.height > 0) {
      const px = x ?? box.left + box.width / 2;
      const py = y ?? box.top + box.height / 2;
      anchor.current = { fx: (px - stage.left) / stage.width, fy: (py - stage.top) / stage.height, x: px, y: py };
    }
    target.current = next;
    setZoom(next);
  };
  const zoomRef = useRef(zoomTo);
  useLayoutEffect(() => { zoomRef.current = zoomTo; });

  useLayoutEffect(() => {
    const at = anchor.current;
    const box = scrollRef.current;
    const stage = stageRef.current?.getBoundingClientRect();
    anchor.current = null;
    if (!at || !box || !stage) return;
    box.scrollLeft += stage.left + at.fx * stage.width - at.x;
    box.scrollTop += stage.top + at.fy * stage.height - at.y;
  }, [zoom, scrollRef, stageRef]);

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    let space = false;
    let pan: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null;
    let swallow = false;

    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      const step = Math.max(10, target.current * 0.1);
      zoomRef.current(target.current + (event.deltaY < 0 ? step : -step), event.clientX, event.clientY);
    };
    const onDown = (event: PointerEvent): void => {
      swallow = false;
      const element = event.target as Element;
      const edge = box.getBoundingClientRect();
      // Les barres de defilement gardent leur role.
      if (event.clientX - edge.left >= box.clientWidth || event.clientY - edge.top >= box.clientHeight) return;
      const forced = event.button === 1 || (event.button === 0 && space);
      const free = event.button === 0 && idleRef.current && !element.closest(".wb-map-pin");
      if (!forced && !free) return;
      if (forced) {
        event.preventDefault();
        event.stopPropagation();
      }
      pan = { id: event.pointerId, x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
    };
    const onMove = (event: PointerEvent): void => {
      if (!pan || pan.id !== event.pointerId) return;
      const dx = event.clientX - pan.x;
      const dy = event.clientY - pan.y;
      if (!pan.moved) {
 if (Math.abs(dx) + Math.abs(dy) <= 4) return;
 pan.moved = true;
        box.setPointerCapture(pan.id);
        box.classList.add("is-panning");
      }
      box.scrollLeft = pan.left - dx;
      box.scrollTop = pan.top - dy;
    };
    const onEnd = (event: PointerEvent): void => {
      if (!pan || pan.id !== event.pointerId) return;
      swallow = pan.moved;
      pan = null;
      box.classList.remove("is-panning");
    };
    // Le clic qui termine un glissement ne doit rien poser.
    const onClick = (event: MouseEvent): void => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const onMiddle = (event: MouseEvent): void => { if (event.button === 1) event.preventDefault(); };
    const setSpace = (value: boolean): void => {
      space = value;
      box.classList.toggle("is-hand", value);
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== " " || event.ctrlKey || event.altKey || event.metaKey) return;
      const field = event.target as HTMLElement | null;
      if (field && (field.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(field.tagName))) return;
      if (!space && !box.matches(":hover")) return;
      event.preventDefault();
      event.stopPropagation();
      setSpace(true);
    };
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key !== " " || !space) return;
      event.preventDefault();
      event.stopPropagation();
      setSpace(false);
    };
    const onBlur = (): void => setSpace(false);

    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("pointerdown", onDown, true);
    box.addEventListener("pointermove", onMove, true);
    box.addEventListener("pointerup", onEnd, true);
    box.addEventListener("pointercancel", onEnd, true);
    box.addEventListener("click", onClick, true);
    box.addEventListener("mousedown", onMiddle, true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);
    return () => {
      box.removeEventListener("wheel", onWheel);
      box.removeEventListener("pointerdown", onDown, true);
      box.removeEventListener("pointermove", onMove, true);
      box.removeEventListener("pointerup", onEnd, true);
      box.removeEventListener("pointercancel", onEnd, true);
      box.removeEventListener("click", onClick, true);
      box.removeEventListener("mousedown", onMiddle, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
      box.classList.remove("is-panning", "is-hand");
    };
  }, [mapKey, scrollRef]);

  return { zoom, zoomIn: () => zoomTo(zoom + (zoom >= 200 ? 50 : 25)), zoomOut: () => zoomTo(zoom - (zoom > 200 ? 50 : 25)), fit: () => zoomTo(100) };
}
