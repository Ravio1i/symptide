import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['zyklus', 'sprache', 'englisch', 'daten']) await import(`../public/${f}.js`);
const { DATEN: D } = globalThis;
const da = [...D.koerper.map(n => 'k' + n), ...D.gefuehl.map(n => 'g' + n), 'kNackenweh'];
const mal = (k, tag, n) => Array.from({ length: n }, () => [k, tag]);

test('Häufige Symptome: Eigenes zählt mit, aufgefüllt wird mit den üblichen', () => {
  const l = [...mal('kNackenweh', '2026-12-10', 4), ...mal('gWut', '2026-12-11', 3), ...mal('kSchwindel', '2026-12-12', 2)];
  const h = D.haeufig(l, '2026-12-26', da, 8);
  assert.deepEqual(h.l.slice(0, 4), ['kNackenweh', 'gWut', 'kSchwindel', 'kKopfschmerzen']);
  assert.equal(h.l.length, 8); assert.equal(new Set(h.l).size, 8); assert.equal(h.eigen, true);
});
test('Häufige Symptome: ganz neu stehen die üblichen da, und es gibt sie alle', () => {
  assert.deepEqual(D.haeufig([], '2026-12-26', da, 8), { eigen: false, l: D.ueblich });
  for (const k of D.ueblich) assert.ok(da.includes(k), k);
});
test('Häufige Symptome: in der laufenden Woche ändert sich nichts, Altes und Gelöschtes zählt nicht', () => {
  const l = [...mal('gWut', '2026-12-21', 9), ...mal('kSchwindel', '2026-08-01', 9), ...mal('kWeg', '2026-12-10', 9)]; // Montag, zu alt, nicht mehr in der Auswahl
  assert.deepEqual(D.haeufig(l, '2026-12-27', da, 8).l, D.ueblich);
  assert.equal(D.haeufig(l, '2026-12-28', da, 8).l[0], 'gWut');
});
test('Name der Mahlzeit: ganze Wörter zählen, Entferntes bleibt weg', () => {
  assert.equal(D.mahlzeitName({ name: 'gebratener Reis', extra: ['Ei'] }), 'gebratener Reis, Ei');
  assert.equal(D.mahlzeitName({ name: 'Reis und Ei', extra: ['ei'] }), 'Reis und Ei');
  assert.equal(D.mahlzeitName({ name: '', extra: ['Müsli (süß)'] }), 'Müsli (süß)');
  assert.equal(D.mahlzeitName({ name: 'Brot, Butter', teile: ['Butter'], extra: [], gekuerzt: true }), 'Butter');
});
