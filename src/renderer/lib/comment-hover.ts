// Un passage commente passe avant l'apercu d'une fiche : une seule bulle a la fois.
type HitTest = (target: Element, x: number, y: number) => boolean;

let current: HitTest | null = null;

export function setCommentHitTest(test: HitTest): () => void {
  current = test;
  return () => {
    if (current === test) current = null;
  };
}

export function isOverComment(target: Element | null, x: number, y: number): boolean {
  return Boolean(target && current && current(target, x, y));
}
