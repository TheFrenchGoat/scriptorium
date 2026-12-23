// tests/e2e/exposants.spec.ts
// Lot F2a : les exposants (balise sup) sont gardes dans les chapitres,
// sans aucun attribut, et retires du scenario (le texte reste).
// Fonctions pures : l application n est pas lancee.

import { test, expect } from '@playwright/test';
import { sanitizeChapterHtml, sanitizeScreenplayHtml } from '../../src/shared/sanitize';

test('exposant garde dans un chapitre', () => {
  expect(sanitizeChapterHtml('<p>Le XIX<sup>e</sup> siecle</p>')).toBe('<p>Le XIX<sup>e</sup> siecle</p>');
  expect(sanitizeChapterHtml('<p>Le 1<sup>er</sup> mai</p>')).toBe('<p>Le 1<sup>er</sup> mai</p>');
});

test('exposant sans attribut ni script', () => {
  const sale =
    '<p>Le 1<sup onclick="alert(1)" style="color: red" class="x">er</sup>' +
    '<sup><script>alert(2)</script>e</sup></p>';
  expect(sanitizeChapterHtml(sale)).toBe('<p>Le 1<sup>er</sup><sup>e</sup></p>');
});

test('exposant retire du scenario, texte garde', () => {
  expect(sanitizeScreenplayHtml('Le XIX<sup>e</sup> siecle')).toBe('Le XIXe siecle');
});
