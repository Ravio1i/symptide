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
  assert.match(app.match(/function nachladen\(s\) \{[\s\S]*?\n\}/)[0], /Krank\.grenzen\(krankAlle\(\)\)/);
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
const weh = (t, level) => ({ id: 'unslip-' + t, kind: 'symptom', name: 'Rückenschmerzen', level, t }), frei = t => ({ id: 'unslip-' + t, kind: 'unslip', name: 'Keine Rückenschmerzen', t });
test('Aus Unslip: Die Welle folgt den Schmerzangaben, eine gilt bis zur nächsten, ohne Schmerzen endet sie', () => {
  const x = Krank.ausUnslip([weh('2026-12-20T08:00:00.000Z', 3), weh('2026-12-22T08:00:00.000Z', 1), frei('2026-12-23T08:00:00.000Z'), frei('2026-12-24T08:00:00.000Z'), weh('2026-12-27T08:00:00.000Z', 2)]), k = { unslip: x };
  assert.deepEqual(Krank.schuebe(x), [{ von: '2026-12-20', bis: '2026-12-23' }, { von: '2026-12-27', bis: null }]);
  assert.deepEqual(['20', '21', '22'].map(t => Krank.stufen(x, '2026-12-20', '2026-12-' + t)[0]), [3, 3, 1]);
  assert.deepEqual(['19', '21', '25', '29'].map(t => Krank.am(k, '2026-12-' + t, H).length), [0, 1, 0, 1]);
  assert.deepEqual(Krank.laeuft(k, H).map(s => [s.name, s.tag, s.schub]), [['Bandscheibenvorfall', 3, false]]); // „Tag 3“, das Wort Schub sagt die App hier nicht
});
test('Aus Unslip: Kommt der Schmerz am selben Tag wieder, bleibt es ein Zeitraum', () => {
  assert.deepEqual(Krank.schuebe(Krank.ausUnslip([weh('2026-12-20T08:00:00.000Z', 2), frei('2026-12-21T08:00:00.000Z'), weh('2026-12-21T18:00:00.000Z', 1)])), [{ von: '2026-12-20', bis: null }]);
});
test('Aus Unslip zählt nur, was Unslip selbst über den Rücken sagt', () => {
  const t = '2026-12-20T08:00:00.000Z', selbst = { ...weh(t, 3), id: 'abc' }, kopf = { ...weh(t, 3), name: 'Kopfschmerzen' }, einheit = { ...frei(t), name: 'Einheit Kraft' };
  assert.deepEqual(Krank.schuebe(Krank.ausUnslip([selbst, kopf, einheit, frei(t)])), []);
  const nacht = { ...frei('2026-12-21T06:00:00.000Z'), name: 'Nacht ohne Rückenschmerzen' };
  assert.deepEqual(Krank.schuebe(Krank.ausUnslip([weh(t, 1), nacht])), [{ von: '2026-12-20', bis: null }]); // sagt nur etwas über die Nacht
});
test('Bandscheibenvorfall gibt es nur, wenn Unslip verbunden und der Schalter an ist, und nie in meta/krank', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = app.match(/const krankAlle = .*/)[0];
  const alle = (krank, stand) => new Function('meta', 'syncStand', 'Krank', 'db', 'log', `let krStand = null, krUnslip = null; ${zeile} return krankAlle();`)(k => k === 'unslip' ? { krank } : { a: m.a }, () => stand, Krank, { stand: () => 1 }, () => [weh('2026-12-28T08:00:00.000Z', 2)]);
  assert.deepEqual(Object.keys(alle(true, 'an')), ['a', 'unslip']);
  for (const [k, s] of [[undefined, 'an'], [false, 'an'], [true, 'aus'], [true, null]]) assert.deepEqual(Object.keys(alle(k, s)), ['a']);
  for (const z of app.split('\n').filter(z => z.includes("ergaenze('meta/krank'"))) assert.ok(!z.includes('krankAlle'), z.slice(0, 80));
  assert.match(app, /if \(id === 'unslip'\) return kontoBlatt\('unslip'\)/); // geändert wird es dort, wo der Schalter ist
});
