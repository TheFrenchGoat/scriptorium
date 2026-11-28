// tests/e2e/exposant-hauteur.spec.ts
// Lot F3 : un exposant (balise sup) ne doit pas agrandir la hauteur de la
// ligne dans la zone d ecriture (regle #editor sup de style.css).

import { test, expect } from '@playwright/test';
import { launchApp } from './app';
import { novelConfig, openProject } from './projet';

const PROJECT = 'Essai hauteur exposant';
const CHAPTER = 'Chapitre 1';
const TEXT = 'Le XIXe siecle commence.';

interface Mesures {
  avant: number;
  apres: number;
  temoin: number;
  hauteurLigneSup: number;
  nombreSup: number;
}

test('exposant : la hauteur de la ligne ne change pas', async () => {
  const launched = await launchApp(novelConfig(PROJECT, CHAPTER, [TEXT, TEXT]));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    await expect.poll(() => page.locator('#editor p').count()).toBeGreaterThanOrEqual(2);

    // Mesures faites d un seul coup ; le paragraphe est remis tel quel ensuite.
    const mesures = await page.evaluate((): Mesures => {
      const paragraphs = Array.from(document.querySelectorAll('#editor p')) as HTMLElement[];
      const first = paragraphs[0];
      const second = paragraphs[1];
      if (!first || !second) throw new Error('paragraphes absents');
      const original = first.innerHTML;
      const avant = first.getBoundingClientRect().height;
      first.innerHTML = 'Le XIX<sup>e</sup> siecle commence.';
      const apres = first.getBoundingClientRect().height;
      const temoin = second.getBoundingClientRect().height;
      const sup = first.querySelector('sup');
      const hauteurLigneSup = sup ? Number.parseFloat(getComputedStyle(sup).lineHeight) : -1;
      const nombreSup = first.querySelectorAll('sup').length;
      first.innerHTML = original;
      return { avant, apres, temoin, hauteurLigneSup, nombreSup };
    });

    expect(mesures.nombreSup).toBe(1);
    expect(mesures.hauteurLigneSup).toBe(0);
    expect(mesures.avant).toBeGreaterThan(0);
    expect(Math.abs(mesures.apres - mesures.avant)).toBeLessThan(0.5);
    expect(Math.abs(mesures.apres - mesures.temoin)).toBeLessThan(0.5);
  } finally {
    await launched.close();
  }
});
