// tests/e2e/compteur.spec.ts
// Compteur anonyme : rien sans accord, un signal par jour et par mois, retrait
// possible. En test, les signaux sont ecrits dans un fichier, jamais envoyes.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { dueSignals } from '../../src/renderer/lib/usage';
import { createDataDir, launchApp, removeDataDir } from './app';

interface Signal { eventName: string; sessionId: string; }

test('Signaux dus selon la date', () => {
  const at = new Date(2027, 0, 31, 12);
  const base = { choice: 'yes' as const, first: true, day: '2027-01-31', month: '2027-01' };
  expect(dueSignals(base, at)).toEqual([]);
  expect(dueSignals({ ...base, first: false, day: '', month: '' }, at)).toEqual(['premiere_fois', 'actif_jour', 'actif_mois']);
  expect(dueSignals(base, new Date(2027, 1, 1, 1))).toEqual(['actif_jour', 'actif_mois']);
  expect(dueSignals({ ...base, day: '2027-01-30' }, at)).toEqual(['actif_jour']);
  expect(dueSignals({ ...base, choice: 'no', day: '' }, at)).toEqual([]);
  expect(dueSignals({ ...base, choice: null, day: '' }, at)).toEqual([]);
});

const state = (page: Page): Promise<Record<string, unknown>> =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('scriptorium.usage') ?? '{}') as Record<string, unknown>);

async function openCredits(page: Page): Promise<void> {
  await page.locator('.menu-header button').filter({ hasText: 'Paramètres' }).click();
  await page.getByRole('tab', { name: /Crédits/ }).or(page.getByRole('button', { name: /^Crédits$/ })).first().click();
}

test('Sans identifiant : aucune question, aucun reglage', async () => {
  const launched = await launchApp();
  try {
    const page = launched.page;
    await page.waitForTimeout(1500);
    await expect(page.locator('#usageYes')).toHaveCount(0);
    await openCredits(page);
    await expect(page.getByText('pas de statistiques', { exact: false })).toBeVisible();
    await expect(page.locator('#usageToggle')).toHaveCount(0);
  } finally {
    await launched.close();
  }
});

test('Question, accord, envois limites, refus dans les parametres', async () => {
  test.setTimeout(120000);
  const dataDir = createDataDir();
  fs.writeFileSync(path.join(dataDir, 'test-usage-key.txt'), 'A-EU-0000000000');
  const sent = (): Signal[][] => {
    try {
      return fs.readFileSync(path.join(dataDir, 'test-usage.txt'), 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Signal[]);
    } catch {
      return [];
    }
  };
  const launched = await launchApp(undefined, { dataDir });
  try {
    const page = launched.page;
    // Rien ne part tant que la question est affichee.
    await expect(page.locator('#usageYes')).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(1500);
    expect(sent()).toEqual([]);

    // Refus : rien ne part et la question ne revient pas.
    await page.locator('#usageNo').click();
    await page.reload();
    await page.waitForTimeout(2000);
    await expect(page.locator('#usageYes')).toHaveCount(0);
    expect(sent()).toEqual([]);

    // Hors connexion : rien n'est marque comme envoye.
    fs.writeFileSync(path.join(dataDir, 'test-usage-fail.txt'), '');
    await openCredits(page);
    await expect(page.getByText('pas de statistiques', { exact: false })).toHaveCount(0);
    await page.locator('#usageToggle').check();
    await expect.poll(async () => (await state(page)).choice).toBe('yes');
    await page.waitForTimeout(500);
    expect((await state(page)).day).toBe('');
    fs.rmSync(path.join(dataDir, 'test-usage-fail.txt'));

    await page.reload();
    await expect.poll(() => sent().length).toBe(1);
    expect(sent()[0].map((signal) => signal.eventName)).toEqual(['premiere_fois', 'actif_jour', 'actif_mois']);
    // Contenu exact : rien d'autre ne part.
    expect(Object.keys(sent()[0][0]).sort()).toEqual(['eventName', 'props', 'sessionId', 'systemProps', 'timestamp']);
    expect(Object.keys((sent()[0][0] as unknown as { systemProps: object }).systemProps).sort()).toEqual(['appVersion', 'isDebug', 'osName', 'sdkVersion']);
    expect((sent()[0][0] as unknown as { props: object }).props).toEqual({});

    // Meme jour : rien de plus. Le lendemain : un seul signal, autre numero.
    await expect.poll(async () => (await state(page)).day).not.toBe('');
    await page.reload();
    await page.waitForTimeout(1500);
    expect(sent()).toHaveLength(1);
    await page.evaluate(() => {
      const saved = JSON.parse(window.localStorage.getItem('scriptorium.usage') ?? '{}') as Record<string, unknown>;
      window.localStorage.setItem('scriptorium.usage', JSON.stringify({ ...saved, day: '2000-01-01' }));
    });
    await page.reload();
    await expect.poll(() => sent().length).toBe(2);
    expect(sent()[1].map((signal) => signal.eventName)).toEqual(['actif_jour']);
    expect(sent()[1][0].sessionId).not.toBe(sent()[0][0].sessionId);

    // Retrait de l'accord.
    await openCredits(page);
    await page.locator('#usageToggle').uncheck();
    await page.evaluate(() => {
      const saved = JSON.parse(window.localStorage.getItem('scriptorium.usage') ?? '{}') as Record<string, unknown>;
      window.localStorage.setItem('scriptorium.usage', JSON.stringify({ ...saved, day: '2000-01-01' }));
    });
    await page.reload();
    await page.waitForTimeout(1500);
    expect(sent()).toHaveLength(2);
  } finally {
    await launched.close();
    removeDataDir(dataDir);
  }
});
