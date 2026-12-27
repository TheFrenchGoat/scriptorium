// Defilement de la grille : la molette part sur le cote quand c'est le seul
// sens utile (ou au-dessus des titres), et on peut faire glisser le tableau.
export function attachSmartScroll(area: HTMLElement): () => void {
  const wheel = (event: WheelEvent): void => {
    // Ctrl (zoom), Maj (deja horizontal) et pave tactile en biais : rien a changer.
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (area.scrollWidth <= area.clientWidth + 1) return;
    const overHeader = event.target instanceof Element && event.target.closest('thead') !== null;
    if (!overHeader && area.scrollHeight > area.clientHeight + 1) return;
    event.preventDefault();
    area.scrollLeft += event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
  };

  let from: { x: number; y: number; left: number; top: number; button: number } | null = null;
  const move = (event: MouseEvent): void => {
    if (!from) return;
    area.scrollLeft = from.left - (event.clientX - from.x);
    area.scrollTop = from.top - (event.clientY - from.y);
  };
  const stop = (): void => {
    from = null;
    area.classList.remove('dragging');
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', stop);
  };
  const down = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null;
    // Bouton du milieu : partout. Bouton gauche : seulement hors des champs et boutons.
    const free = event.button === 0 && !target?.closest('textarea, input, button, select, label, [role="listbox"], [aria-haspopup]');
    if (event.button !== 1 && !free) return;
    // Un clic sur la barre de defilement ne doit pas lancer un glissement.
    const rect = area.getBoundingClientRect();
    if (event.clientX - rect.left > area.clientWidth || event.clientY - rect.top > area.clientHeight) return;
    event.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    from = { x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop, button: event.button };
    area.classList.add('dragging');
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
  };

  area.addEventListener('wheel', wheel, { passive: false });
  area.addEventListener('mousedown', down);
  return () => {
    stop();
    area.removeEventListener('wheel', wheel);
    area.removeEventListener('mousedown', down);
  };
}
