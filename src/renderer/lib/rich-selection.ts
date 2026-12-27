// HTML d'un passage selectionne, avec le gras, l'italique, etc. qui l'entourent,
// sans les marques de commentaire ni les noms surlignes.
const STYLES = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SUP', 'SUB', 'SPAN', 'FONT']);

export function richFromRange(range: Range, zone: HTMLElement): string {
  const holder = document.createElement('div');
  holder.appendChild(range.cloneContents());
  // Selection a l'interieur d'un mot en italique : l'italique est autour, pas dedans.
  let parent = range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  while (parent && parent !== zone && zone.contains(parent)) {
    if (STYLES.has(parent.tagName)) {
      const wrapper = parent.cloneNode(false) as Element;
      wrapper.append(...Array.from(holder.childNodes));
      holder.appendChild(wrapper);
    }
    parent = parent.parentElement;
  }
  holder.querySelectorAll('[data-comment-id], .wb-mention').forEach((mark) => mark.replaceWith(...Array.from(mark.childNodes)));
  return holder.innerHTML;
}
