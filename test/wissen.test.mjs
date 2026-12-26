import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/sprache.js';
import '../public/zyklus.js';
import '../public/daten.js';
import '../public/wissen.js';
const N = globalThis.Nachschlag, W = globalThis.WISSEN, D = globalThis.DATEN, H = '2026-12-20';
const s = (tag, name, level = 2) => ({ t: tag + 'T12:00:00', kind: 'symptom', side: 'k', name, level });

test('Jedes Symptom und Gefühl der Auswahl hat einen Text, Medizinisches hat Quellen', () => {
  for (const n of [...D.koerper, ...D.gefuehl]) assert.ok(W[n]?.kurz && W[n].hilft.length, n);
  for (const [n, w] of Object.entries(W)) {
    if (n !== 'Gut gelaunt') { assert.ok(w.quellen.length, n); assert.ok(w.thema || w.tipp && w.praxis, n); }
    for (const [name, adresse] of w.quellen) assert.ok(name && adresse.startsWith('https://'), n);
  }
});
test('Zuletzt: zählt Tage der letzten zwei Wochen, nicht Einträge', () => {
  const l = [s('2026-12-06', 'Wut'), s('2026-12-07', 'Schwindel'), s(H, 'Schwindel'), s(H, 'Schwindel'), s(H, 'Krämpfe'), { ...s(H, 'Ibuprofen'), kind: 'med' }, s('2026-12-21', 'Wut')];
  assert.deepEqual(N.zuletzt(l, H), [{ name: 'Schwindel', tage: 2 }, { name: 'Krämpfe', tage: 1 }]);
});
test('Suche: Name zuerst, auch andere Wörter, nichts bei leerer Eingabe', () => {
  assert.deepEqual(N.suche('  KOPF'), ['Kopfschmerzen']);
  assert.deepEqual(N.suche('migräne'), ['Kopfschmerzen']);
  assert.equal(N.suche('schwindel')[0], 'Schwindel');
  assert.deepEqual(N.suche('116117'), ['Wann zum Arzt']);
  assert.deepEqual([N.suche(' '), N.suche('xyz')], [[], []]);
});
test('Tipp am Eintrag: Starkes verweist auf Warnzeichen, Unbekanntes bekommt keinen', () => {
  assert.equal(N.tipp(s(H, 'Kopfschmerzen')).text, W.Kopfschmerzen.tipp);
  assert.ok(N.tipp(s(H, 'Kopfschmerzen', 3)).ernst);
  for (const e of [s(H, 'Zähneknirschen'), s(H, 'constructor'), s(H, 'Verdauung'), s(H, 'Gut gelaunt', 3), { kind: 'med', name: 'Wut' }, { kind: 'stuhl', typ: 4 }]) assert.equal(N.tipp(e), null);
  assert.equal(N.tipp({ kind: 'stuhl', typ: 1 }).zu, 'Verdauung');
});
test('Die Datei wird geladen und offline gehalten', () => {
  for (const f of ['index.html', 'sw.js']) assert.ok(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/wissen.js'), f);
});
