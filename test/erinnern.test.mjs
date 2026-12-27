import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['zyklus', 'erinnern']) await import(`../public/${f}.js`);
const { Erinnern: R } = globalThis;
const um = (h, m = 0, tag = 27) => new Date(2026, 11, tag, h, m), nahm = (h, m = 0, name = 'Testmittel', tag = 27) => ({ kind: 'med', name, t: um(h, m, tag).toISOString() });
const eine = { a: { um: '08:00', name: 'Testmittel' } }, zwei = { b: { um: '20:00', name: 'Testmittel' }, ...eine };
const da = (meta, log, jetzt) => R.faellig(meta, log, jetzt).map(x => x.id);

test('Schon eingetragen: gleicher Name am selben Kalendertag, Groß und klein egal', () => {
  const l = [nahm(14), nahm(0, 5, ' testmittel'), nahm(23, 55, 'Testmittel', 26), nahm(9, 0, 'Anderes'), { kind: 'essen', name: 'Testmittel', t: um(9).toISOString() }];
  assert.deepEqual(R.schon(l, 'TESTMITTEL', '2026-12-27'), [um(0, 5), um(14)].map(d => d.toISOString()));
  assert.equal(R.schon(l, 'Testmittel', '2026-12-26').length, 1);
  assert.deepEqual(R.schon([{ kind: 'med', name: '', t: um(9).toISOString() }], ' ', '2026-12-27'), []);
});
test('Fällig ab der Uhrzeit, am nächsten Tag wieder', () => {
  assert.deepEqual(da(eine, [], um(7, 59)), []); assert.deepEqual(da(eine, [], um(8)), ['a']);
  assert.deepEqual(da(eine, [nahm(8, 1)], um(9)), []); assert.deepEqual(da(eine, [nahm(8, 1)], um(8, 0, 28)), ['a']);
  // Vorher schon genommen: dann braucht es keine Erinnerung mehr
  assert.deepEqual(da(eine, [nahm(6)], um(9)), []);
  assert.deepEqual(da(eine, [nahm(8, 0, 'Anderes')], um(9)), ['a']);
});
test('Zwei Uhrzeiten: Der Eintrag am Morgen verschluckt den Abend nicht', () => {
  for (const l of [[nahm(7)], [nahm(8, 5)], [nahm(13)], [nahm(15)], [nahm(8), nahm(9)]]) assert.deepEqual(da(zwei, l, um(20)), ['b'], JSON.stringify(l));
  assert.deepEqual(da(zwei, [nahm(8), nahm(19)], um(20)), []); // kurz vorher zählt für den Abend
  assert.deepEqual(da(zwei, [nahm(20, 5)], um(20, 10)), []); // der Morgen ist dann überholt
  assert.deepEqual(da(zwei, [], um(21)), ['b']); // höchstens eine je Mittel
});
test('Heute nicht und Später gelten nur für heute und nur für diese Uhrzeit', () => {
  const mit = heute => ({ ...zwei, a: { ...zwei.a, heute } });
  assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(9)), []); assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(20)), ['b']);
  assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(9, 0, 28)), ['a']);
  const s = mit({ tag: '2026-12-27', bis: um(9).toISOString() });
  assert.deepEqual(da(s, [], um(8, 59)), []); assert.deepEqual(da(s, [], um(9)), ['a']);
  assert.equal(+R.spaeter(um(8, 30)), +um(9, 30)); assert.equal(+R.spaeter(um(23, 30)), +um(23, 59));
});
test('Neu angelegt für eine Uhrzeit, die schon vorbei ist: erst morgen', () => {
  const m = { a: { ...eine.a, ab: um(15).toISOString() } };
  assert.deepEqual(da(m, [], um(16)), []); assert.deepEqual(da(m, [], um(8, 0, 28)), ['a']);
  // Der Eintrag vom Morgen gehört trotzdem zum Morgen, auch wenn die Erinnerungen erst danach entstanden sind
  assert.deepEqual(da({ ...m, b: { ...zwei.b, ab: um(15).toISOString() } }, [nahm(7, 50)], um(20)), ['b']);
});
test('Mehrere Mittel stehen nach Uhrzeit, Kaputtes stört nicht', () => {
  const m = { x: { um: '09:00', name: 'B' }, y: { um: '08:00', name: 'C' }, kaputt: { heute: { tag: '2026-12-27', aus: true } }, z: { um: '10:00', name: 'A' } };
  assert.deepEqual(da(m, [], um(9, 30)), ['y', 'x']); assert.deepEqual(R.liste(m).map(x => x.id), ['y', 'x', 'z']); assert.deepEqual(R.liste(undefined), []);
});
