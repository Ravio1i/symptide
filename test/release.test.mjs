import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const wurzel = join(import.meta.dirname, '..');

test('stand.sh trägt die Version ein und benennt nur Dev um', t => {
  const d = mkdtempSync(join(tmpdir(), 'stand-')); t.after(() => rmSync(d, { recursive: true }));
  const dateien = ['index.html', 'manifest.webmanifest'], lies = p => readFileSync(join(d, 'public', p), 'utf8');
  const stand = (...a) => spawnSync('bash', [join(wurzel, 'deploy/stand.sh'), ...a], { cwd: d, encoding: 'utf8' });
  const frisch = () => { mkdirSync(join(d, 'public'), { recursive: true }); for (const p of dateien) cpSync(join(wurzel, 'public', p), join(d, 'public', p)); };

  frisch(); const [seite, manifest] = dateien.map(lies);
  const mit = v => seite.replace('name="version" content=""', `name="version" content="${v}"`);
  let r = stand('prod', '1.3.0'); assert.equal(r.status, 0, r.stderr);
  assert.equal(lies('index.html'), mit('1.3.0')); assert.equal(lies('manifest.webmanifest'), manifest);
  assert.deepEqual(JSON.parse(lies('version.json')), { version: '1.3.0' });
  assert.notEqual(stand('prod', '1.3.0').status, 0, 'ein zweites Mal fehlt die leere Stelle');

  frisch(); r = stand('dev', '1.3.0-dev+43dbb1b'); assert.equal(r.status, 0, r.stderr);
  assert.equal(lies('index.html'), mit('1.3.0-dev+43dbb1b').replace('<title>Symptide<', '<title>Symptide Dev<').replace('-title" content="Symptide"', '-title" content="Symptide Dev"'));
  assert.equal(JSON.parse(lies('manifest.webmanifest')).name, 'Symptide Dev');
  assert.equal(JSON.parse(lies('version.json')).version, '1.3.0-dev+43dbb1b');

  frisch();
  for (const a of [[], ['prod'], ['live', '1.0.0'], ['prod', '"><b>']]) assert.notEqual(stand(...a).status, 0, a.join(' '));
  assert.equal(lies('index.html'), seite);
});

test('Vor 1.0 hebt ein Bruch nur Minor an', () => {
  const plugins = JSON.parse(readFileSync(join(wurzel, '.releaserc.json'), 'utf8')).plugins;
  const [, { releaseRules }] = plugins.find(p => p[0] === '@semantic-release/commit-analyzer');
  assert.deepEqual(releaseRules.find(r => r.breaking), { breaking: true, release: 'minor' });
});

const titel = join(wurzel, '.github/scripts/pr-title.sh');
test('PR-Titel: nur Conventional Commits', () => {
  const ok = TITLE => spawnSync('bash', [titel], { env: { ...process.env, TITLE } }).status === 0;
  for (const s of ['feat: Neues', 'fix(kalender): Datum', 'feat!: Bruch']) assert.ok(ok(s), s);
  for (const s of ['Neues', 'feat Neues', 'data: Neues', '']) assert.ok(!ok(s), s);
});

test('Dev hat eine eigene Datenbank und dieselben Bindungen wie Prod', () => {
  const prod = JSON.parse(readFileSync(join(wurzel, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '')), { dev } = prod.env;
  assert.notEqual(dev.name, prod.name);
  assert.notEqual(dev.d1_databases[0].database_id, prod.d1_databases[0].database_id);
  // Nichts weiter erlaubt: Personen stehen nur in der Datenbank. Neue Konten sind nur auf dev offen, und Prod und Dev verbinden sich je nur mit ihrem Gegenstück
  const ziel = n => ({ UNSLIP_ZIEL: `https://${n}.unslip.workers.dev/api/symptide/callback` });
  assert.deepEqual(prod.vars, ziel('app')); assert.deepEqual(dev.vars, { KONTEN_OFFEN: '1', ...ziel('dev') });
  assert.equal(dev.d1_databases[0].jurisdiction, 'eu');
  const namen = u => [...u.d1_databases.map(d => d.binding), ...u.ratelimits.map(r => r.name), ...(u.ai ? [u.ai.binding] : [])].sort();
  assert.deepEqual(namen(dev), namen(prod));
});
