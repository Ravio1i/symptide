import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/zyklus.js';
import '../public/krank.js';
process.env.TZ = 'Europe/Berlin'; // Die Zeitpunkte unten meinen Tage dort

const H = '2026-12-29', m = {
  a: { name: 'Erkältung', von: '2026-12-27' }, b: { name: 'Magen-Darm', von: '2026-12-01', bis: '2026-12-03' },
  c: { name: 'Endometriose', dauer: true, von: '2020-01-01', schub: { '2026-12-10': { bis: '2026-12-11' }, '2026-12-28': {} } },
};
const namen = t => Krank.am(m, t, H).map(x => x.name + x.tag);
test('Krankheit zählt vom Beginn bis zum Ende, ohne Ende bis heute und nie in die Zukunft', () => {
  assert.deepEqual(namen('2026-12-03'), ['Magen-Darm3']); assert.deepEqual(namen('2026-12-04'), []); assert.deepEqual(namen('2026-12-30'), []);
});
test('Chronisches markiert nur die Tage eines Schubs', () => {
  assert.deepEqual(namen('2026-12-11'), ['Endometriose2']); assert.deepEqual(namen('2026-12-20'), []);
  assert.deepEqual(Krank.laeuft(m, H).map(x => [x.name, x.schub, x.tag]), [['Erkältung', false, 3], ['Endometriose', true, 2]]);
});
test('Nichts über Krankheiten steht in den Dateien, aus denen etwas an die KI geht', () => {
  for (const f of ['public/rueckblick.js', 'public/muster.js', 'public/gesagt.js']) assert.ok(!/meta\/krank|Krank\./.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), f);
});
test('Beginn und Ende zählen für den Zeitstrahl, auch wenn sonst nichts eingetragen ist', () => {
  assert.deepEqual(Krank.grenzen({ b: m.b }), ['2026-12-01', '2026-12-03']); assert.deepEqual(Krank.grenzen({}), []);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app.match(/function nachladen\(s\) \{[\s\S]*?\n\}/)[0], /Krank\.grenzen\(meta\('krank'\)\)/);
});
test('Zurück auf vorübergehend: Ein Ende vor dem neuen Beginn fällt weg', () => {
  assert.equal(Krank.ende({ von: '2026-12-20', bis: '2026-12-03' }), null); assert.equal(Krank.ende(m.b), '2026-12-03');
  assert.equal(Krank.ende({ von: '2026-12-03', bis: '2026-12-03' }), '2026-12-03'); assert.equal(Krank.ende({ dauer: true, bis: '2026-12-03' }), null);
});
test('Formular: chronisch, späterer Beginn, wieder vorübergehend, speichern. Das alte Ende steht nicht mehr im Eintrag', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), saetze = [], leer = () => {};
  const teile = [/const krankOk = .*/, /const krVerlauf = .*/, /function krankSpeichern\(\) \{[\s\S]*?\n\}/, /function krankKlick\(d\) \{[\s\S]*?\n\}/].map(r => app.match(r)[0]).join('\n');
  const { klick, K } = new Function('K', 'db', 'meta', 'heute', 'krankForm', 'zu', 'toast', 'T', 'neueId', 'krankZurueck', teile + '\nreturn { klick: krankKlick, K };')(
    { id: 'b', ...m.b }, { ergaenze: (p, x) => saetze.push([p, x]) }, () => m, () => H, leer, leer, leer, String, () => 'neu', leer);
  klick({ krdauer: '1' }); K.von = '2026-12-20'; klick({ krdauer: '' }); klick({ krok: '' });
  assert.deepEqual(saetze, [['meta/krank', { b: { name: 'Magen-Darm', dauer: null, von: '2026-12-20', bis: null } }]]);
});

const V = { v: { name: 'Erkältung', von: '2026-12-25', verlauf: { '2026-12-25': 1, '2026-12-26': 3, '2026-12-28T08:00:00.000Z': 2, '2026-12-28T17:00:00.000Z': 1, '2026-12-20': 3, kaputt: 2, '2026-12-27': 9 } } };
test('Verlauf: Eine Angabe gilt, bis die nächste kommt. Ohne Angabe rät die App nicht', () => {
  const s = t => Krank.stufen(V.v, '2026-12-25', t);
  assert.deepEqual(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'].map(s), [[1], [3], [3], [2, 1], [1]]);
  assert.deepEqual(Krank.stufen(m.a, '2026-12-27', H), []); assert.deepEqual(Krank.hoch(m.a, '2026-12-27', H), [2], 'gezeichnet wird dann die Mitte');
  // Der Tag mit eigener Angabe zählt nur nach ihr, auch wenn sie erst am Abend kommt
  assert.deepEqual(Krank.stufen({ verlauf: { '2026-12-25': 3, '2026-12-26T17:00:00.000Z': 1 } }, '2026-12-25', '2026-12-26'), [1]);
  // Ein Schub ohne Angabe bleibt in der Mitte, auch wenn ein späterer stark war
  assert.deepEqual(Krank.hoch({ dauer: true, verlauf: { '2026-12-28': 3 } }, '2026-12-10', '2026-12-10'), [2]);
  // Ein neuer Schub erbt nichts vom vorigen
  assert.deepEqual(Krank.stufen({ dauer: true, verlauf: { '2026-12-10': 3 } }, '2026-12-28', H), []);
});
test('Für die Drift zählt das Stärkste, was an dem Tag lief', () => {
  const x = Krank.staerkste({ ...V, a: { name: 'Migräne', dauer: true, schub: { '2026-12-26': { bis: '2026-12-27' } }, verlauf: { '2026-12-26': 1 } } }, '2026-12-26', H);
  assert.deepEqual([x.name, x.v], ['Erkältung', 3]); assert.equal(Krank.staerkste(V, '2026-12-20', H), null); assert.equal(Krank.staerkste(V, '2027-01-02', H), null);
});
test('Die Stücke der Flut treffen sich an den Tagesgrenzen, vorn und hinten läuft sie auf null', () => {
  const z = { id: 'v', von: '2026-12-25', bis: '2026-12-29' }, kante = t => { const d = Krank.flut(V, z, t, H).match(/class="fk" d="([^"]+)"/)[1].split(/[ML]/).filter(Boolean).map(p => +p.split(' ')[0]); return [d[0], d.at(-1)]; };
  const l = ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'].map(kante);
  assert.equal(l[0][0], 0); assert.equal(l[4][1], 0); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i][0] - l[i - 1][1]) < .2, 'Grenze ' + i);
});
test('Gemaltes ersetzt nur die Angaben dieser Tage und nie Tage außerhalb des Zeitraums', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), Z = globalThis.Zyklus;
  const verlauf = K => new Function('K', 'Z', 'heute', [/const krankTage = .*/, /const krMalTage = .*/, /const krVerlauf = .*/].map(r => app.match(r)[0]).join('\n') + '\nreturn krVerlauf();')(K, Z, () => H);
  assert.deepEqual(verlauf({ ...V.v, mal: { '2026-12-28': 3, '2026-12-24': 1 } }), { verlauf: { '2026-12-28T08:00:00.000Z': null, '2026-12-28T17:00:00.000Z': null, '2026-12-28': 3, '2026-12-29': 1 } });
  // Nur ein Tag gemalt: die Tage danach bleiben, wie sie waren. Gab es für sie nichts, wird auch nichts erfunden
  const alt = { von: '2026-12-25', verlauf: { '2026-12-25': 3 } }, neu = verlauf({ ...alt, mal: { '2026-12-26': 1 } }).verlauf;
  assert.deepEqual(neu, { '2026-12-26': 1, '2026-12-27': 3 });
  assert.deepEqual(['25', '26', '27', '28', '29'].map(t => Krank.stufen({ verlauf: { ...alt.verlauf, ...neu } }, alt.von, '2026-12-' + t)[0]), [3, 1, 3, 3, 3]);
  assert.deepEqual(verlauf({ von: '2026-12-25', mal: { '2026-12-26': 1 } }), { verlauf: { '2026-12-26': 1 } });
  assert.match(app, /x = \{ verlauf: \{ \.\.\.K\.verlauf, \.\.\.krVerlauf\(\)\.verlauf \} \}/, 'die Vorschau zeigt, was gespeichert wird');
  assert.deepEqual(verlauf(V.v), {}); assert.deepEqual(verlauf({ ...V.v, dauer: true, mal: { '2026-12-28': 3 } }), {});
});
