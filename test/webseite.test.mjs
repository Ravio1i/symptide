import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { angaben, fertig } from '../deploy/webseite.mjs';

const wurzel = join(import.meta.dirname, '..'), ordner = join(wurzel, 'website');
const lies = (...n) => readFileSync(join(...n), 'utf8');
const seiten = readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.html'));
const TEST = 'Test Person\nTestweg 1\n12345 Teststadt\ntest@example.com\n';
const kopie = () => { const z = mkdtempSync(join(tmpdir(), 'webseite-')); cpSync(ordner, z, { recursive: true }); return z; };

test('Im Repo stehen Name und Anschrift nur als Platzhalter', () => {
  for (const n of ['impressum/index.html', 'datenschutz/index.html'])
    for (const f of ['NAME', 'STRASSE', 'ORT', 'MAIL']) assert.ok(lies(ordner, n).includes(`{{${f}}}`), `${n}: ${f}`);
  for (const n of seiten) {
    assert.doesNotMatch(lies(ordner, n), /[\w.+-]+@[\w-]+\.\w/, `${n}: E-Mail-Adresse`);
    assert.doesNotMatch(lies(ordner, n), /\b\d{5} \p{Lu}/u, `${n}: Postleitzahl mit Ort`);
  }
});

test('Der Deploy setzt die Angaben ein, auch mit Sonderzeichen', () => {
  const z = kopie();
  fertig(z, 'prod', '1.2.3', TEST.replace('Test Person', 'Test & <Person>'));
  for (const n of seiten) assert.doesNotMatch(lies(z, n), /\{\{/, n);
  assert.match(lies(z, 'impressum/index.html'), /Test &#38; &#60;Person&#62;<br>\s*Testweg 1<br>\s*12345 Teststadt<br>/);
  assert.match(lies(z, 'datenschutz/index.html'), /href="mailto:test@example\.com"/);
  assert.equal(JSON.parse(lies(z, 'version.json')).version, '1.2.3');
  assert.doesNotMatch(lies(z, '_headers'), /noindex/);
});

test('Oben läuft dasselbe Startbild wie in der App, in denselben Farben', async () => {
  const z = kopie(), seite = lies(ordner, 'seite.js');
  fertig(z, 'prod', '1.2.3', TEST);
  assert.equal(lies(z, 'start.js'), lies(wurzel, 'public/start.js'));
  await import('../public/daten.js');
  const farben = [...lies(ordner, 'farben.js').matchAll(/#[0-9A-F]{6}/g)].map(x => x[0]);
  assert.deepEqual(farben, DATEN.stimmen.map(x => x[1]));
  assert.doesNotMatch(seite + lies(ordner, 'farben.js'), /fetch\(|cookie|localStorage|sendBeacon|https?:/);
});

test('Die Webseite gibt es nur unter sympti.de, und dort prüft sie der Deploy', () => {
  const w = lies(wurzel, 'wrangler.website.jsonc');
  assert.deepEqual(w.match(/"workers_dev": \w+/g), ['"workers_dev": false']);
  assert.ok(lies(wurzel, '.github/workflows/_deploy.yml').includes('webseite-test.sh" "https://get${UMGEBUNG:+-$UMGEBUNG}.sympti.de"'));
});

test('Dev steht in keiner Suchmaschine', () => {
  const z = kopie();
  fertig(z, 'dev', '1.2.3-dev+abc', TEST);
  assert.match(lies(z, '_headers'), /^ {2}X-Robots-Tag: noindex$/m);
});

test('Ohne vollständige Angaben bricht der Deploy ab und verrät keinen Wert', () => {
  for (const roh of [undefined, '', 'Test Person\nTestweg 1\n12345 Teststadt']) assert.throws(() => angaben(roh), /vier Zeilen/);
  const falsch = TEST.replace('12345 ', '');
  assert.throws(() => angaben(falsch), /Zeile 3/);
  const r = spawnSync(process.execPath, [join(wurzel, 'deploy/webseite.mjs'), 'prod', '1.2.3', kopie()], { env: { ...process.env, IMPRESSUM: falsch }, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stdout + r.stderr, /Person|Testweg|Teststadt|example/);
});

test('Die Webseite geht vor der App online, und ohne Impressum geht nichts online', () => {
  const y = lies(wurzel, '.github/workflows/_deploy.yml');
  assert.match(y, /\[ -n "\$IMPRESSUM" \] \|\| stop /);
  assert.ok(y.indexOf('- name: Webseite deployen') > 0 && y.indexOf('- name: Webseite deployen') < y.indexOf('- name: Worker deployen'));
  for (const n of ['deploy.yml', 'release.yml']) assert.match(lies(wurzel, '.github/workflows', n), /IMPRESSUM: \$\{\{ secrets\.IMPRESSUM \}\}/, n);
});

test('Nur die eigenen Skripte, nichts von fremden Servern, keine Gedankenstriche, und jede Datei gibt es', () => {
  for (const n of seiten) {
    const t = lies(ordner, n);
    assert.doesNotMatch(t, /\sstyle="|\son\w+="/, n);
    const skripte = t.toLowerCase().split('<script').slice(1).map(x => x.split('\n')[0]);
    assert.deepEqual(skripte, n === 'index.html' ? ['farben', 'start', 'seite'].map(x => ` src="${x}.js" defer></script>`) : [], n);
    assert.doesNotMatch(t, /[–—]/, n);
    assert.doesNotMatch(t, /<(img|iframe|source|audio|video|embed)[^>]*src="(https?:)?\/\/|<link[^>]*rel="(stylesheet|preload|icon|apple-touch-icon)"[^>]*href="(https?:)?\/\//, n);
    for (const [, ziel] of t.matchAll(/(?:src|href)="([^"#:?{]+)"/g)) {
      const datei = join(ordner, n, '..', ziel);
      assert.ok(ziel === 'start.js' || existsSync(ziel.endsWith('/') ? join(datei, 'index.html') : datei), `${n}: ${ziel}`);
    }
  }
  assert.doesNotMatch(lies(ordner, 'styles.css'), /@import|url\(["']?(https?:)?\/\//);
});
