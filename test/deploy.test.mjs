import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ordner = join(import.meta.dirname, '../.github/workflows');
const lies = name => readFileSync(join(ordner, name), 'utf8');

test('Deploys hängen an keiner Repo-Variable: fehlt etwas, wird der Lauf rot statt still übersprungen', () => {
  for (const name of readdirSync(ordner)) assert.doesNotMatch(lies(name), /\bvars\./, name);
  assert.match(lies('release.yml'), /^    if: needs\.release\.outputs\.tag != ''$/m);
  assert.match(lies('_deploy.yml'), /\[ -n "\$TOKEN" \] \|\| stop /);
});

test('Ein Push in einem Fork deployt nicht', () => {
  assert.match(lies('deploy.yml'), /^    if: github\.event_name == 'workflow_dispatch' \|\| !github\.event\.repository\.fork$/m);
});

test('Dev wird unter dev.sympti.de geprüft', () => {
  assert.match(lies('_deploy.yml'), /url=https:\/\/dev\.sympti\.de; umgebung=dev/);
});

test('Dev hat keine workers.dev-Adresse mehr, auch nicht geerbt', () => {
  const dev = readFileSync(join(import.meta.dirname, '../wrangler.jsonc'), 'utf8').split('"env": {')[1];
  assert.match(dev, /^      "workers_dev": false,$/m);
});

test('Nach einem Deploy auf Prod werden beide Adressen geprüft, solange die alte noch an ist', () => {
  const zeile = lies('_deploy.yml').split('\n').find(z => z.trim().startsWith('prod) '));
  assert.match(zeile, /url="https:\/\/app\.symptide\.workers\.dev https:\/\/app\.sympti\.de"/);
  assert.match(lies('_deploy.yml'), /for url in \$URL; do "\$SKRIPTE\/smoke-test\.sh" "\$url" "\$VERSION"; done/);
  assert.match(readFileSync(join(import.meta.dirname, '../wrangler.jsonc'), 'utf8'), /^  "workers_dev": true,$/m);
});
