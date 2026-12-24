// Barre d outils qui defile : molette, menus et panneau Session.
export function placeToolbarPopup(popup: HTMLElement, anchor: Element): void {
  const box = anchor.getBoundingClientRect();
  const style = popup.style;
  style.position = "fixed";
  style.margin = "0";
  style.right = "auto";
  style.bottom = "auto";
  style.zIndex = "3000";
  const top = box.bottom + 6;
  const left = Math.max(8, Math.min(box.left, window.innerWidth - popup.offsetWidth - 8));
  style.top = String(top) + "px";
  style.left = String(left) + "px";
  style.maxHeight = String(Math.max(120, window.innerHeight - top - 8)) + "px";
  style.overflowY = "auto";
}

let installed = false;

export function installToolbarScroll(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener("wheel", (event) => {
    const target = event.target;
    if (event.ctrlKey || !(target instanceof Element) || target.closest(".dropdown-menu, .session-pop")) return;
    const bar = target.closest(".toolbar");
    if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    event.preventDefault();
    bar.scrollLeft += event.deltaY || event.deltaX;
  }, { passive: false });
  const place = (again: boolean): void => {
    const popup = document.querySelector<HTMLElement>(".toolbar .session-pop");
    if (!popup || !popup.parentElement || (popup.dataset["placed"] && !again)) return;
    popup.dataset["placed"] = "1";
    placeToolbarPopup(popup, popup.parentElement);
  };
  new MutationObserver(() => place(false)).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("resize", () => place(true));
}
