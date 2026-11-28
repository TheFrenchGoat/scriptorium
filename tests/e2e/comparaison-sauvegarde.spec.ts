// tests/e2e/comparaison-sauvegarde.spec.ts
//
// Comparaison mot a mot de l'apercu des sauvegardes (lot F1) : fonction pure
// de src/shared/backup-preview.ts, testee sans lancer l'application.

import { test, expect } from '@playwright/test';
import { diffReadableTexts, type TextDiffResult } from '../../src/shared/backup-preview';

const NL = String.fromCharCode(10);

function rebuild(result: TextDiffResult, side: 'before' | 'after'): string {
  const skip = side === 'before' ? 'added' : 'removed';
  return result.parts
    .filter((part) => part.kind !== skip)
    .map((part) => part.text)
    .join('');
}

test('Comparaison : texte identique, mot ajoute, mot remplace', () => {
  const identical = diffReadableTexts('Le chat dort.', 'Le chat dort.');
  expect(identical.parts).toEqual([{ kind: 'same', text: 'Le chat dort.' }]);
  expect(identical.addedWords).toBe(0);
  expect(identical.removedWords).toBe(0);
  expect(identical.approximate).toBe(false);

  const empty = diffReadableTexts('', '');
  expect(empty.parts).toEqual([]);

  const added = diffReadableTexts('Le chat dort.', 'Le gros chat dort.');
  expect(added.parts).toEqual([
    { kind: 'same', text: 'Le ' },
    { kind: 'added', text: 'gros ' },
    { kind: 'same', text: 'chat dort.' }
  ]);
  expect(added.addedWords).toBe(1);
  expect(added.removedWords).toBe(0);

  const replaced = diffReadableTexts('Il pleut fort.', 'Il neige fort.');
  expect(replaced.parts).toEqual([
    { kind: 'same', text: 'Il ' },
    { kind: 'removed', text: 'pleut' },
    { kind: 'added', text: 'neige' },
    { kind: 'same', text: ' fort.' }
  ]);
  expect(replaced.addedWords).toBe(1);
  expect(replaced.removedWords).toBe(1);
});

test('Comparaison : paragraphes et sauts de ligne', () => {
  const before = ['Premier paragraphe.', 'Deuxieme paragraphe ici.', 'Fin.'].join(NL);
  const after = ['Premier paragraphe modifie.', 'Fin.', 'Nouveau paragraphe.'].join(NL);
  const result = diffReadableTexts(before, after);

  expect(result.approximate).toBe(false);
  expect(rebuild(result, 'before')).toBe(before);
  expect(rebuild(result, 'after')).toBe(after);
  expect(result.parts.some((part) => part.kind === 'removed' && part.text.includes('Deuxieme'))).toBe(true);
  expect(result.parts.some((part) => part.kind === 'added' && part.text.includes('modifie'))).toBe(true);
  expect(result.parts.some((part) => part.kind === 'added' && part.text.includes('Nouveau'))).toBe(true);
  expect(result.parts.some((part) => part.kind === 'same' && part.text.includes('Fin.'))).toBe(true);
});

test('Comparaison : tres long chapitre, paragraphes compares un par un', () => {
  const words: string[] = [];
  for (let i = 0; i < 20; i += 1) words.push('mot' + i);
  const paragraphs: string[] = [];
  for (let p = 0; p < 300; p += 1) paragraphs.push('Paragraphe ' + p + ' ' + words.join(' '));
  const changed = paragraphs.slice();
  changed[10] = changed[10].replace('mot7', 'nouveau');
  changed[290] = changed[290].replace('mot12', 'autre');
  const before = paragraphs.join(NL);
  const after = changed.join(NL);

  const started = Date.now();
  const result = diffReadableTexts(before, after);
  const elapsed = Date.now() - started;

  expect(result.approximate).toBe(true);
  expect(result.addedWords).toBe(2);
  expect(result.removedWords).toBe(2);
  expect(rebuild(result, 'before')).toBe(before);
  expect(rebuild(result, 'after')).toBe(after);
  expect(result.parts.some((part) => part.kind === 'removed' && part.text === 'mot7')).toBe(true);
  expect(result.parts.some((part) => part.kind === 'added' && part.text === 'nouveau')).toBe(true);
  expect(elapsed).toBeLessThan(5000);
});
