import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'daten']) await import(`../public/${f}.js`);
const { DATEN: D, ENGLISCH: EN } = globalThis;

const supp = n => n === 'Magnesium', seite = id => id ? D.dim({}).find(x => x.id === id) : D.vorn, ids = m => D.dim(m).map(x => x.id);

test('Dimensionen: jede Art steht auf genau einer Seite, links oder rechts', () => {
  const wo = e => ['bauch', 'mittel', 'intim'].map(n => D.ort(e, seite(n), supp));
  assert.deepEqual(wo({ kind: 'essen', name: 'Linsensuppe', art: 'Abendessen' }), ['k', '', '']);
  assert.deepEqual(wo({ kind: 'essen', name: 'Pfefferminztee', art: 'Getränk' }), ['k', '', '']); // Trinken gehört zum Essen
  assert.deepEqual(wo({ kind: 'essen', name: 'Apfel' }), ['k', '', '']); // alte Einträge ohne Art
  assert.deepEqual(wo({ kind: 'stuhl', typ: 4 }), ['g', '', '']);
  assert.deepEqual(wo({ kind: 'med', name: 'Ibuprofen' }), ['', 'k', '']);
  assert.deepEqual(wo({ kind: 'med', name: 'Magnesium' }), ['', 'g', '']);
  assert.deepEqual(wo({ kind: 'sex', schutz: 'ja' }), ['', '', 'k']);
  assert.deepEqual(wo({ kind: 'periode', nr: 1 }), ['', '', 'g']);
  // Der Rest steht nur vorn, solange man keine eigene Seite dafür anlegt
  for (const e of [{ kind: 'symptom', side: 'k', name: 'Schwindel' }, { kind: 'symptom', side: 'g', name: 'Unruhig' }, { kind: 'stimmung', level: 4 }, { kind: 'unslip', name: 'Einheit' }, { kind: 'notiz', note: 'Test' }, { kind: 'erledigt', name: 'Test' }]) assert.deepEqual(wo(e), ['', '', ''], e.kind);
  const eigen = { id: 'x', l: 'stimmung', r: 'k' };
  assert.deepEqual([{ kind: 'stimmung', level: 4 }, { kind: 'symptom', side: 'k', name: 'Schwindel' }, { kind: 'unslip', name: 'Einheit' }].map(e => D.ort(e, eigen)), ['k', 'g', 'g']);
});
test('Der Vorschlag gilt, bis man etwas ändert. Früher Abgeschaltetes bleibt aus', () => {
  assert.deepEqual(ids(undefined), ['bauch', 'mittel', 'intim', 'aktiv']);
  assert.deepEqual(D.an({}).map(x => x.id), [0, 'bauch', 'mittel']); // Intimes und Aktivität erst nach dem Einschalten
  assert.deepEqual(D.an({ essen: false }).map(x => x.id), [0, 'mittel']);
  assert.deepEqual(D.an({ medizin: false, stimmung: false }).map(x => x.id), [0, 'bauch']);
  assert.deepEqual(D.an({ essen: false, dim: { bauch: { an: true } } }).map(x => x.id), [0, 'bauch', 'mittel']);
});
test('Seiten lassen sich ordnen, ändern, löschen und selbst anlegen', () => {
  assert.deepEqual(ids({ dim: { mittel: { nr: 0 }, bauch: { nr: 1 } } }), ['mittel', 'bauch', 'intim', 'aktiv']);
  const m = { dim: { bauch: { r: 'g' }, mittel: { weg: true }, neu: { l: 'essen', r: 'stimmung', an: true, nr: 3 } } };
  assert.deepEqual(D.dim(m).map(x => [x.id, x.l, x.r, x.an]), [['bauch', 'essen', 'g', true], ['intim', 'sex', 'per', false], ['aktiv', 'aktiv', 'stimmung', false], ['neu', 'essen', 'stimmung', true]]);
  // Unbekanntes, etwa aus einer neueren Fassung, und zweimal dasselbe fallen heraus, statt die Timeline zu stören
  assert.deepEqual(ids({ dim: { a: { l: 'schlaf', r: 'g' }, b: { l: 'k', r: 'k' }, c: { nr: 2 }, d: null, e: { l: 'constructor', r: 'g' } } }), ['bauch', 'mittel', 'intim', 'aktiv']);
});
test('Periodentage stehen auf ihrer Seite, je Tag einer, nie in der Zukunft', () => {
  const p = { '2026-03-02': { ende: '2026-03-05' }, '2026-03-30': {} };
  assert.deepEqual(D.perTage(p, '2026-01-01', '2026-12-31').map(x => [x.id, x.nr]), [['periode-2026-03-02', 1], ['periode-2026-03-03', 2], ['periode-2026-03-04', 3], ['periode-2026-03-05', 4], ['periode-2026-03-30', 1]]);
  assert.deepEqual(D.perTage(p, '2026-03-04', '2026-03-04').map(x => x.nr), [3]);
  assert.deepEqual(D.perTage({}, '2026-01-01', '2026-12-31'), []);
  // Überschneiden sich zwei Zeiträume, steht trotzdem jeder Tag nur einmal da
  const zwei = D.perTage({ '2026-03-02': { ende: '2026-03-16' }, '2026-03-12': { ende: '2026-03-14' } }, '2026-01-01', '2026-12-31');
  assert.equal(new Set(zwei.map(x => x.id)).size, zwei.length);
  assert.deepEqual(zwei.slice(-4).map(x => [x.id, x.nr]), [['periode-2026-03-11', 10], ['periode-2026-03-12', 1], ['periode-2026-03-13', 2], ['periode-2026-03-14', 3]]);
});
test('Zurück auf den Vorschlag lässt nichts übrig, auch keine eigene Seite', () => {
  const m = { essen: false, dim: { bauch: { nr: 2, an: true }, neu: { l: 'essen', r: 'g', an: true, nr: 3 } } }, leer = D.dimLeer(m);
  assert.deepEqual(leer, { bauch: { nr: null, an: null }, neu: { l: null, r: null, an: null, nr: null } });
  const danach = { essen: false, dim: { bauch: {}, neu: {} } }; // so bleibt es nach dem Löschen der Felder stehen
  assert.deepEqual(D.dim(danach), D.dim({ essen: false }));
  assert.deepEqual([D.dimGeaendert(m), D.dimGeaendert(danach), D.dimGeaendert({})], [true, false, false]);
});
test('In der Seite, die man gerade ändert, führt Zurück zu den Dimensionen', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), k = app.split('\n').find(z => z.startsWith("blatt.addEventListener('cancel'"));
  assert.match(k, /kontoBlatt\(\$\('\[data-dimok\]'\) \? 'seiten' :/);
});
test('Eine spätere Änderung nimmt das alte Rückgängig weg, und der Weg zum Vorschlag erscheint schon beim ersten Umschalten', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const setzeDim = dim => \{ const t = \$\('#toast'\); t\.classList\.remove\('da'\); t\.querySelector\('button'\)\?\.remove\(\); db\.ergaenze/);
  assert.match(app, /data-dimvor\$\{D\.dimGeaendert\(meta\('seiten'\)\) \? '' : ' hidden'\}/); assert.match(app, /\$\('\[data-dimvor\]'\)\.hidden = false/);
});
test('Langes Halten öffnet Einträge, nur nicht die Stimmung', () => {
  for (const kind of ['symptom', 'stuhl', 'essen', 'med', 'sex', 'unslip', 'erledigt']) assert.equal(D.haltbar({ kind }), true, kind);
  assert.equal(D.haltbar({ kind: 'stimmung', level: 4 }), false);
  assert.equal(D.haltbar(undefined), false); // Eintrag inzwischen gelöscht
});
test('Die Bereiche gibt es auch auf Englisch', () => {
  for (const k of Object.values(D.bereiche).flat()) assert.ok(Object.hasOwn(EN.texte, k), k);
});
test('Abgeschaltete Seiten werden beim Drehen übersprungen, die vordere bleibt', () => {
  const ohne = { dim: { bauch: { an: false } } }, keine = { dim: { bauch: { an: false }, mittel: { an: false } } };
  assert.deepEqual([D.weiter(0, 1, {}), D.weiter('bauch', 1, {}), D.weiter('mittel', 1, {}), D.weiter(0, -1, {})], ['bauch', 'mittel', 0, 'mittel']);
  assert.deepEqual([D.weiter(0, 1, ohne), D.weiter('mittel', 1, ohne)], ['mittel', 0]);
  // Steht man auf einer Seite, die es nicht mehr gibt, geht es von vorn weiter
  assert.equal(D.weiter('bauch', 1, ohne), 'mittel');
  assert.equal(D.weiter(0, 1, keine), 0);
});
test('Pfeiltasten drehen in beide Richtungen, Tastenkürzel des Browsers bleiben frei', () => {
  assert.equal(D.pfeil({ key: 'ArrowRight' }), 1);
  assert.equal(D.pfeil({ key: 'ArrowLeft' }), -1);
  for (const key of ['ArrowUp', 'ArrowDown', 'Enter', 'a']) assert.equal(D.pfeil({ key }), 0, key);
  // Alt und Pfeil links ist im Browser „Zurück“, gehaltene Tasten drehen nur einmal
  for (const k of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'repeat']) assert.equal(D.pfeil({ key: 'ArrowLeft', [k]: true }), 0, k);
});
test('Drift: Der Periodentag von heute steht auch vor sieben Uhr da, spätere Einträge nicht', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), d = app.slice(app.indexOf('function drift()'), app.indexOf('Fahrt.auf('));
  assert.match(d, /let l = log\(\)\.filter\(e => new Date\(e\.t\) <= Date\.now\(\)\)/); assert.ok(d.indexOf('Date.now()') < d.indexOf('D.perTage') && d.lastIndexOf('Date.now()') < d.indexOf('D.perTage'), 'nach dem Mischen wird nicht mehr nach der Uhrzeit gefiltert');
});
