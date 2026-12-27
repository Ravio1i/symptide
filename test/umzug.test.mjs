import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('../public/umzug.js');
const { Umzug } = globalThis, lies = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('Der Hinweis kommt nur auf der alten Adresse', () => {
  assert.equal(Umzug.hier('app.symptide.workers.dev'), true);
  for (const h of ['app.sympti.de', 'dev.symptide.workers.dev', 'localhost', 'app.symptide.workers.dev.boese.example']) assert.equal(Umzug.hier(h), false, h);
  assert.equal(Umzug.hier(new URL(Umzug.adresse).hostname), false);
});
test('Von selbst öffnet er sich einmal, ohne Speicher nie', () => {
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  assert.deepEqual([Umzug.einmal(s), Umzug.einmal(s)], [true, false]);
  assert.equal(Umzug.einmal({ getItem() { throw new Error('zu'); } }), false);
});
test('Der Deploy prüft auf Prod beide Adressen, die alte bleibt an', () => {
  const zeile = lies('.github/workflows/_deploy.yml').split('\n').find(z => z.trim().startsWith('prod) '));
  assert.match(zeile, /url="https:\/\/app\.symptide\.workers\.dev https:\/\/app\.sympti\.de"/);
  assert.match(lies('wrangler.jsonc'), /^  "workers_dev": true,$/m);
});
