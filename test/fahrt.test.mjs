import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['zyklus', 'fahrt']) await import(`../public/${f}.js`);
const { Fahrt } = globalThis, um = (tag, zeit) => new Date(`${tag}T${zeit}:00`).toISOString();
// Erfundene Einträge, aufsteigend nach Zeit
const LOG = [
  { id: 'a', t: um('2026-03-02', '08:00'), kind: 'essen', name: 'Brot' },
  { id: 'b', t: um('2026-03-02', '21:00'), kind: 'stimmung', level: 4 },
  { id: 'c', t: um('2026-03-09', '09:00'), kind: 'symptom', side: 'k', name: 'Kopfschmerzen', level: 3 },
  { id: 'd', t: um('2026-03-09', '09:10'), kind: 'symptom', side: 'g', name: 'Unruhig', level: 1 },
  { id: 'e', t: um('2026-03-09', '18:00'), kind: 'med', name: 'Test' },
  { id: 'f', t: um('2026-03-10', '07:30'), kind: 'stuhl', typ: 4 },
];

test('Die Strecke führt von heute in die Vergangenheit, je Tag eine Welle', () => {
  const { tage, ende } = Fahrt.baue(LOG);
  assert.deepEqual(tage.map(x => x.t), ['2026-03-10', '2026-03-09', '2026-03-02']);
  for (let i = 1; i < tage.length; i++) assert.ok(tage[i].s > tage[i - 1].s, 'Weg wächst bei ' + i);
  assert.equal(ende, tage.at(-1).s);
  assert.deepEqual(tage.map(x => x.pause), [0, 0, 6]);
  assert.deepEqual(tage.map(x => x.lichter.map(l => l.e.id).sort().join('')), ['f', 'cde', 'a']);
});
test('Körper liegt links, Gefühl rechts, Essen und Medizin in der Mitte, die Stimmung ist der Mond', () => {
  const { tage } = Fahrt.baue(LOG), je = Object.fromEntries(tage.flatMap(t => t.lichter).map(l => [l.e.id, l]));
  assert.ok(je.c.x < -.1 && je.f.x < -.1 && je.d.x > .1);
  assert.ok(Math.abs(je.a.x) < .1 && Math.abs(je.e.x) < .1 && !je.a.hoch);
  assert.equal(tage[2].mond.id, 'b'); assert.equal(tage[0].mond, null);
  for (const l of Object.values(je)) assert.ok(Math.abs(l.x) <= 1);
});
test('Die Welle hebt sich, wo etwas war, und Starkes hebt sie höher', () => {
  const { tage } = Fahrt.baue(LOG), t = tage[1], stark = t.lichter.find(l => l.e.id === 'c'), leicht = t.lichter.find(l => l.e.id === 'd');
  assert.ok(Fahrt.hoehe(t, stark.x) > Fahrt.hoehe(t, leicht.x));
  assert.ok(Fahrt.hoehe(t, leicht.x) > 2 * Math.abs(Fahrt.hoehe(t, 0)));
  assert.ok(t.gipfel >= stark.hoch);
});
test('Mehrere Einträge einer Seite stehen nebeneinander, der spätere weiter außen', () => {
  const l = ['08:00', '12:00', '18:00', '21:00'].map((z, i) => ({ id: 'k' + i, t: um('2026-04-01', z), kind: 'symptom', side: 'k', name: 'Test', level: 2 }));
  const x = Fahrt.baue(l).tage[0].lichter.map(q => q.x);
  for (let i = 1; i < x.length; i++) assert.ok(x[i] < x[i - 1] - .15);
});
test('Eine lange Pause rückt die nächste Welle nur ein Stück weiter weg', () => {
  const { tage } = Fahrt.baue(LOG), lang = Fahrt.baue([{ id: 'x', t: um('2020-01-01', '08:00'), kind: 'essen', name: 'Brot' }, ...LOG]).tage;
  assert.ok(tage[2].s - tage[1].s > tage[1].s - tage[0].s);
  assert.ok(lang[3].s - lang[2].s < 2 * (tage[1].s - tage[0].s));
});
test('Marken stehen an ihrem Tag, auch wenn dort sonst nichts eingetragen ist', () => {
  const { tage } = Fahrt.baue(LOG, { '2026-03-05': 'Periode beginnt', '2026-03-09': 'Periode endet' });
  assert.deepEqual(tage.map(x => [x.t, x.marke]), [['2026-03-10', ''], ['2026-03-09', 'Periode endet'], ['2026-03-05', 'Periode beginnt'], ['2026-03-02', '']]);
});
test('Der Tag zur Stelle ist der, dessen Welle zuletzt erreicht wurde', () => {
  const { tage } = Fahrt.baue(LOG);
  assert.equal(Fahrt.tagBei(tage, 0).t, '2026-03-10');
  assert.equal(Fahrt.tagBei(tage, tage[1].s).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, tage[2].s - .01).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, 1e6).t, '2026-03-02');
});
test('Ohne Einträge gibt es keine Welle', () => assert.deepEqual(Fahrt.baue([]).tage, []));
test('Eine Notiz wird auf zwei kurze Zeilen gekürzt', () => {
  assert.deepEqual(Fahrt.zeilen('Kurz'), ['Kurz']);
  const l = Fahrt.zeilen('Seit dem Mittag, nach dem Trinken etwas besser, abends dann wieder deutlich schlechter geworden');
  assert.equal(l.length, 2); assert.ok(l.every(z => z.length <= 30)); assert.ok(l[1].endsWith('…'));
  assert.ok(Fahrt.zeilen('Donaudampfschifffahrtsgesellschaftskapitän')[0].length <= 30);
});
test('Die Fahrt wird geladen und für offline gemerkt', () => {
  for (const f of ['index.html', 'sw.js']) assert.ok(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/fahrt.js'), f);
});
