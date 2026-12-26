import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/zyklus.js';
const Z = globalThis.Zyklus, eine = { '2026-12-01': { ende: '2026-12-05' } }, art = (p, t) => Z.phase(p, t)?.art ?? null;

test('Phasen wie im Entwurf: Periode 1. bis 5. Dezember, 28 Tage', () => {
  const soll = { '2026-11-30': null, '2026-12-01': 'm', '2026-12-05': 'm', '2026-12-06': 'f', '2026-12-13': 'f', '2026-12-14': 'o', '2026-12-16': 'o', '2026-12-17': 'l', '2026-12-23': 'l' };
  for (const [t, a] of Object.entries(soll)) assert.equal(art(eine, t), a, t);
  assert.equal(Z.phase(eine, '2026-12-23').tag, 23);
});
test('Vergangene Zyklen nutzen ihre echte Länge, neue den Durchschnitt', () => {
  const p = { '2026-09-01': {}, '2026-10-01': {}, '2026-10-31': {} };
  assert.equal(Z.laenge(p), 30);
  assert.equal(art(p, '2026-09-17'), 'o'); // Tag 17 von 30
  assert.equal(art(p, '2026-10-30'), 'l');
});
test('Lange nichts eingetragen: keine Phase statt einer falschen', () => {
  assert.equal(art(eine, '2027-01-11'), 'l');
  assert.equal(art(eine, '2027-01-12'), null);
  assert.equal(art({}, '2026-12-01'), null);
});
test('Ohne Ende gelten übliche fünf Tage', () => { assert.equal(art({ '2026-12-01': {} }, '2026-12-05'), 'm'); assert.equal(art({ '2026-12-01': {} }, '2026-12-06'), 'f'); });
test('Berichtigen ersetzt die nahe Periode und lässt andere stehen', () => {
  assert.deepEqual(Z.trage({ '2026-11-02': {}, '2026-12-01': {} }, '2026-12-03', '2026-12-06'), { '2026-12-01': null, '2026-12-03': { ende: '2026-12-06' } });
  assert.deepEqual(Z.trage(eine, '2026-12-01', null), { '2026-12-01': { ende: null } });
});
test('Zeitumstellung verschiebt keinen Tag', () => { assert.equal(Z.abstand('2026-10-24', '2026-10-26'), 2); assert.equal(Z.plus('2026-03-28', 2), '2026-03-30'); });
test('Nächste Periode: Spanne nach Streuung, ohne stilles Weiterrechnen', () => {
  const p = { '2026-01-01': {}, '2026-01-27': {}, '2026-02-26': {}, '2026-03-28': {}, '2026-05-01': {} }; // 26, 30, 30, 34
  const v = h => Z.naechste(p, h);
  assert.deepEqual(v('2026-05-10'), { von: '2026-05-28', bis: '2026-06-03', mitte: '2026-05-31', lage: 'kommt' });
  assert.equal(v('2026-05-28').lage, 'jetzt');
  assert.equal(v('2026-06-03').lage, 'jetzt');
  assert.equal(v('2026-06-04').lage, 'spaet');
  assert.equal(v('2026-06-14').lage, 'alt');
  assert.deepEqual(Z.naechste(eine, '2026-12-10'), { von: '2026-12-26', bis: '2027-01-01', mitte: '2026-12-29', lage: 'kommt' });
  assert.equal(Z.naechste({}, '2026-12-10'), null);
});
