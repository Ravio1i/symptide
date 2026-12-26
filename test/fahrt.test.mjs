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

test('Die Strecke führt von heute in die Vergangenheit: erst der Ring des Tages, dann Abend vor Morgen', () => {
  const { dinge, tage, ende } = Fahrt.baue(LOG);
  assert.deepEqual(tage.map(x => x.t), ['2026-03-10', '2026-03-09', '2026-03-02']);
  assert.deepEqual(dinge.map(d => d.art === 'tag' ? d.t : d.e?.id || d.art), ['2026-03-10', 'f', '2026-03-09', 'e', 'd', 'c', '2026-03-02', 'b', 'a', 'ende']);
  for (let i = 1; i < dinge.length; i++) assert.ok(dinge[i].s > dinge[i - 1].s, 'Weg wächst bei ' + i);
  assert.equal(ende, dinge.at(-1).s);
  assert.deepEqual(tage.map(x => x.pause), [0, 0, 6]);
});
test('Körper liegt links, Gefühl rechts, Stimmung oben, Essen und Medizin unten an der Linie', () => {
  const je = Object.fromEntries(Fahrt.baue(LOG).dinge.filter(d => d.e).map(d => [d.e.id, d]));
  assert.ok(je.c.x < 0 && je.f.x < 0 && je.d.x > 0);
  assert.ok(je.b.x === 0 && je.b.y < -.5);
  assert.ok(je.a.x === 0 && je.a.y > 0 && je.e.y > 0);
});
test('Dicht aufeinander Eingetragenes liegt näher beisammen als eine lange Pause, und die Pause wird nicht endlos', () => {
  const { dinge, tage } = Fahrt.baue(LOG), s = id => dinge.find(d => d.e?.id === id).s;
  assert.ok(s('c') - s('d') < s('d') - s('e'));
  const lang = Fahrt.baue([{ id: 'x', t: um('2020-01-01', '08:00'), kind: 'essen', name: 'Brot' }, ...LOG]).tage;
  assert.ok(lang[3].s - lang[2].s < 2 * (tage[2].s - tage[1].s));
});
test('Marken stehen an ihrem Tag, auch wenn dort sonst nichts eingetragen ist', () => {
  const { dinge, tage } = Fahrt.baue(LOG, { '2026-03-05': 'Periode beginnt', '2026-03-09': 'Periode endet' });
  assert.deepEqual(tage.map(x => x.t), ['2026-03-10', '2026-03-09', '2026-03-05', '2026-03-02']);
  assert.deepEqual(dinge.filter(d => d.art === 'marke').map(d => [d.tag.t, d.text]), [['2026-03-09', 'Periode endet'], ['2026-03-05', 'Periode beginnt']]);
});
test('Der Tag zur Stelle ist der, dessen Ring zuletzt durchfahren wurde', () => {
  const { tage } = Fahrt.baue(LOG);
  assert.equal(Fahrt.tagBei(tage, 0).t, '2026-03-10');
  assert.equal(Fahrt.tagBei(tage, tage[1].s).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, tage[2].s - .01).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, 1e6).t, '2026-03-02');
});
test('Ohne Einträge gibt es nur das Ende', () => assert.deepEqual(Fahrt.baue([]).dinge.map(d => d.art), ['ende']));
test('Eine Notiz wird auf zwei kurze Zeilen gekürzt', () => {
  assert.deepEqual(Fahrt.zeilen('Kurz'), ['Kurz']);
  const l = Fahrt.zeilen('Seit dem Mittag, nach dem Trinken etwas besser, abends dann wieder deutlich schlechter geworden');
  assert.equal(l.length, 2); assert.ok(l.every(z => z.length <= 30)); assert.ok(l[1].endsWith('…'));
  assert.ok(Fahrt.zeilen('Donaudampfschifffahrtsgesellschaftskapitän')[0].length <= 30);
});
test('Die Fahrt wird geladen und für offline gemerkt', () => {
  for (const f of ['index.html', 'sw.js']) assert.ok(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/fahrt.js'), f);
});
