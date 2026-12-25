import { test, expect } from '@playwright/test';
import { hasEntry, sceneLabel, sceneWordCounts, withSceneKeys } from '../../src/shared/scene-keys';

const data = { chapters: {}, screenplay: { settings: { conventionLanguage: 'fr' }, scenes: [{ id: 's1', workingTitle: 'Depart', elements: [{ html: 'un <b>deux</b><br>trois' }] }] } };

test('scene: notes et reglages acceptes, mots comptes', () => {
  expect(hasEntry(data, 's1')).toBe(true);
  expect(hasEntry(data, 'inconnue')).toBe(false);
  expect(Object.keys(withSceneKeys(data, { A: '' }))).toEqual(['A', 's1']);
  expect(sceneWordCounts(data.screenplay.scenes).s1).toBe(3);
  expect(sceneLabel(data, 's1')).toContain('1 - Depart');
});
