import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const wurzel = join(import.meta.dirname, '..');

test('live.sh trägt die Version ein, lässt nur die Workflows weg und kann zurück', t => {
  const d = mkdtempSync(join(tmpdir(), 'release-')); t.after(() => rmSync(d, { recursive: true }));
  const fern = join(d, 'fern.git'), hier = join(d, 'hier');
  const umgebung = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: hier, env: umgebung, encoding: 'utf8' });
  const live = tag => spawnSync('bash', [join(wurzel, 'werkzeug/live.sh'), tag], { cwd: hier, env: umgebung, encoding: 'utf8' });
  mkdirSync(hier); execFileSync('git', ['init', '-q', '--bare', fern], { env: umgebung });
  git('init', '-q', '-b', 'main'); git('remote', 'add', 'origin', fern);
  for (const p of ['public/index.html', 'public/app.js']) cpSync(join(wurzel, p), join(hier, p));
  const seite = join(hier, 'public/index.html');
  writeFileSync(seite, readFileSync(seite, 'utf8').replace(/(name="version" content=")[^"]*/, '$1')); // auf live schon eingetragen
  for (const o of ['scripts', 'workflows']) { mkdirSync(join(hier, '.github', o), { recursive: true }); writeFileSync(join(hier, '.github', o, 'x'), ''); }
  git('add', '.'); git('commit', '-qm', 'feat: eins'); git('tag', 'v1.0.0');
  git('commit', '-q', '--allow-empty', '-m', 'fix: zwei'); git('tag', 'v1.0.1');

  const vorher = readFileSync(join(hier, 'public/index.html'), 'utf8');
  for (const v of ['1.0.0', '1.0.1', '1.0.0']) {
    const r = live('v' + v); assert.equal(r.status, 0, r.stderr);
    git('fetch', '-q', 'origin', 'live');
    assert.equal(git('show', 'FETCH_HEAD:public/index.html'), vorher.replace('name="version" content=""', `name="version" content="${v}"`));
    assert.deepEqual(git('ls-tree', '-r', '--name-only', 'FETCH_HEAD').trim().split('\n'), ['.github/scripts/x', 'public/app.js', 'public/index.html']);
  }
  assert.equal(git('rev-list', '--count', 'FETCH_HEAD').trim(), '3');
  assert.equal(git('status', '--porcelain'), '');
  assert.notEqual(live('v9.9.9').status, 0);
  assert.notEqual(live('main').status, 0);
});

// Prod baut vom Branch live und lässt dort dieselben Tests laufen. Den Workflow-Ordner gibt es da nicht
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
  for (const u of [prod, dev]) assert.ok(!u.vars, 'Personen stehen nur in der Datenbank');
  assert.equal(dev.d1_databases[0].jurisdiction, 'eu');
  const namen = u => [...u.d1_databases.map(d => d.binding), ...u.ratelimits.map(r => r.name), u.ai.binding].sort();
  assert.deepEqual(namen(dev), namen(prod));
});
