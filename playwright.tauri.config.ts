// playwright.tauri.config.ts
// Tests automatiques de la version Tauri (lot T3), un test a la fois.
// Lancement : node node_modules/@playwright/test/cli.js test --config playwright.tauri.config.ts
// (apres npm run build et cargo build dans src-tauri).

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e-tauri",
  timeout: 150000,
  globalTimeout: 900000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "./test-results/tauri"
});
