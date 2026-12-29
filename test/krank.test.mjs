import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/zyklus.js';
import '../public/krank.js';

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
