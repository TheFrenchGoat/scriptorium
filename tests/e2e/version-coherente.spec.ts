// tests/e2e/version-coherente.spec.ts
// Version 1.5.4 : le numero de version est identique dans package.json,
// package-lock.json (racine et paquet principal) et dans le premier bloc
// des nouveautes. Fonctions pures : l application n est pas lancee.

import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { WHATS_NEW } from '../../src/renderer/lib/whats-new';

const ROOT = path.resolve(__dirname, '..', '..');

function readJson(name: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8')) as Record<string, unknown>;
}

test('Version identique partout et nouveautes en deux langues', () => {
  const pkg = readJson('package.json');
  const lock = readJson('package-lock.json');
  const version = String(pkg.version);
  const parts = version.split('.');
  expect(parts.length).toBe(3);
  for (const part of parts) expect(String(Number(part))).toBe(part);
  expect(String(lock.version)).toBe(version);
  const packages = lock.packages as Record<string, Record<string, unknown>>;
  expect(String(packages[''].version)).toBe(version);

  const first = WHATS_NEW[0];
  expect(first.version).toBe(version);
  expect(first.fr.length).toBeGreaterThan(0);
  expect(first.en.length).toBe(first.fr.length);
  for (const text of first.fr.concat(first.en)) expect(text.trim().length).toBeGreaterThan(10);

  const versions = WHATS_NEW.map((entry) => entry.version);
  expect(new Set(versions).size).toBe(versions.length);
});
