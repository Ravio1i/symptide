import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['sprache', 'englisch', 'daten']) await import(`../public/${f}.js`);
const { DATEN: D, ENGLISCH: EN } = globalThis;

test('Gedrehte Seiten: jede Art steht auf genau einer Seite, links oder rechts', () => {
  const wo = e => [1, 2, 3].map(n => D.ort(e, n));
  assert.deepEqual(wo({ kind: 'essen', name: 'Linsensuppe', art: 'Abendessen' }), ['k', '', '']);
  assert.deepEqual(wo({ kind: 'essen', name: 'Pfefferminztee', art: 'Getränk' }), ['g', '', '']);
  assert.deepEqual(wo({ kind: 'essen', name: 'Apfel' }), ['k', '', '']); // alte Einträge ohne Art
  assert.deepEqual(wo({ kind: 'med', name: 'Magnesium' }), ['', 'k', '']);
  assert.deepEqual(wo({ kind: 'stuhl', typ: 4 }), ['', 'g', '']);
  assert.deepEqual(wo({ kind: 'stimmung', level: 4 }), ['', '', 'k']);
  assert.deepEqual(wo({ kind: 'symptom', side: 'g', name: 'Unruhig' }), ['', '', 'g']);
  // Körper und Einheiten aus Unslip stehen nur vorn
  assert.deepEqual(wo({ kind: 'symptom', side: 'k', name: 'Schwindel' }), ['', '', '']);
  assert.deepEqual(wo({ kind: 'unslip', name: 'Einheit' }), ['', '', '']);
  assert.deepEqual(wo({ kind: 'sex', schutz: 'ja' }), ['', '', '']);
  assert.equal(D.ort({ kind: 'essen', name: 'Apfel' }, 0), null);
});
test('Vorn steht die Stimmung bei den Gefühlen, ohne eigene Seite bleibt es in der Mitte', () => {
  assert.equal(D.vorn({ kind: 'stimmung', level: 4 }), 'g');
  assert.equal(D.vorn({ kind: 'symptom', side: 'g', name: 'Unruhig' }), 'g');
  for (const e of [{ kind: 'symptom', side: 'k', name: 'Schwindel' }, { kind: 'stuhl', typ: 4, side: 'k' }, { kind: 'unslip', name: 'Einheit' }]) assert.equal(D.vorn(e), 'k', e.kind);
  for (const kind of ['essen', 'med', 'sex', 'erledigt']) assert.equal(D.vorn({ kind, name: 'Test' }), '', kind);
});
test('Die Köpfe der Seiten gibt es auch auf Englisch', () => {
  assert.equal(D.seiten.length, 4);
  for (const k of D.seiten.flatMap(s => s.slice(0, 2))) assert.ok(Object.hasOwn(EN.texte, k), k);
});
test('Abgeschaltete Seiten werden beim Drehen übersprungen, die vordere bleibt', () => {
  assert.deepEqual(D.an({}), [0, 1, 2, 3]);
  assert.deepEqual(D.an(undefined), [0, 1, 2, 3]);
  assert.deepEqual(D.an({ medizin: false, alles: false }), [0, 1, 3]);
  assert.deepEqual(D.an({ essen: false, medizin: false, stimmung: false }), [0]);
  assert.deepEqual([D.weiter(1, 1, { medizin: false }), D.weiter(3, -1, { medizin: false }), D.weiter(3, 1, {}), D.weiter(0, -1, { stimmung: false })], [3, 1, 0, 2]);
  // Steht man auf einer Seite, die es nicht mehr gibt, geht es von vorn weiter
  assert.equal(D.weiter(2, 1, { medizin: false }), 1);
  assert.equal(D.weiter(0, 1, { essen: false, medizin: false, stimmung: false }), 0);
});
test('Pfeiltasten drehen in beide Richtungen, Tastenkürzel des Browsers bleiben frei', () => {
  assert.equal(D.pfeil({ key: 'ArrowRight' }), 1);
  assert.equal(D.pfeil({ key: 'ArrowLeft' }), -1);
  for (const key of ['ArrowUp', 'ArrowDown', 'Enter', 'a']) assert.equal(D.pfeil({ key }), 0, key);
  // Alt und Pfeil links ist im Browser „Zurück“, gehaltene Tasten drehen nur einmal
  for (const k of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'repeat']) assert.equal(D.pfeil({ key: 'ArrowLeft', [k]: true }), 0, k);
});
