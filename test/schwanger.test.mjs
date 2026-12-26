import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/sprache.js';
import '../public/zyklus.js';
import '../public/daten.js';
import '../public/wissen.js';
import '../public/schwanger.js';
const G = globalThis.Schwanger, Z = globalThis.Zyklus, W = globalThis.WISSEN, H = '2026-12-25', T = '2027-07-08';
const s = (name, level = 2) => ({ kind: 'symptom', side: 'k', name, level });
const P = { '2026-08-06': { ende: '2026-08-10' }, '2026-09-03': { ende: '2026-09-07' }, '2026-10-01': { ende: '2026-10-05' } };

test('Termin und Woche: 280 Tage, andere Zykluslänge verschiebt, 12+1 ist die 13. Woche', () => {
  assert.equal(G.termin('2026-10-01', 28, H), T);
  assert.equal(G.termin('2026-10-01', 31, H), '2027-07-11');
  assert.equal(G.termin(H, 35, H), Z.plus(H, 280)); // nie mehr als 40 Wochen voraus
  assert.deepEqual(G.stand(T, H), { woche: 13, voll: '12+1', neu: false, drittel: 1 });
  assert.equal(G.stand(T, '2026-12-24').neu, true);
  assert.equal(G.stand(T, T).voll, '40+0');
  assert.equal(G.stand(T, '2027-07-22').voll, '42+0');
  assert.deepEqual([G.stand(T, '2026-09-30'), G.stand(T, '2027-07-23')], [null, null]);
});
test('Vorsorge: laufendes oder nächstes Zeitfenster', () => {
  assert.deepEqual(G.vorsorge(T, H), { name: 'Zweiter Ultraschall', von: '2027-02-04', bis: '2027-03-03', jetzt: false });
  assert.equal(G.vorsorge(T, '2027-03-03').jetzt, true);
  assert.equal(G.vorsorge(T, '2027-06-01'), null);
});
test('Zyklus: im Modus keine Phase und keine Vorhersage, Periodentage bleiben', () => {
  const v = G.zeiten({ lauf: { termin: T } });
  assert.equal(Z.naechste(P, H, v), null);
  assert.equal(Z.phase(P, '2026-10-20', v), null);
  assert.equal(Z.phase(P, '2026-10-02', v).art, 'm');
  assert.equal(Z.phase(P, '2026-09-20', v).art, Z.phase(P, '2026-09-20').art);
});
test('Zyklus: danach wartet die Vorhersage, und die Schwangerschaft zählt nicht als Zyklus', () => {
  const v = G.zeiten({ vorbei: { '2026-10-01': { ende: '2026-11-01' } } }), p = { ...P, '2026-11-14': {} };
  assert.equal(Z.naechste(P, '2026-11-10', v), null);
  assert.equal(Z.phase(P, '2026-11-05', v), null);
  assert.equal(Z.laenge(p), 33); // ohne Wissen um die Schwangerschaft wäre es falsch
  assert.equal(Z.laenge(p, v), 28);
  assert.equal(Z.naechste(p, '2026-11-20', v).mitte, '2026-12-12');
  assert.equal(Z.phase(p, '2026-11-15', v).art, 'm');
});
test('Warnhinweise: Stärke zählt, Eigenes wird erkannt, Harmloses bleibt still', () => {
  const eilig = (n, l) => G.warnung(s(n, l)) && !!G.warnung(s(n, l)).sofort;
  for (const [n, l] of [['Kopfschmerzen', 3], ['Blutung', 3], ['Krämpfe', 3], ['Weniger Kindsbewegungen', 1], ['Wassereinlagerungen', 3], ['Atemnot', 1], ['Sehstörungen', 1], ['starke Bauchschmerzen', 3], ['Fruchtwasser', undefined]]) assert.equal(eilig(n, l), true, n);
  for (const [n, l] of [['Blutung', 1], ['Schmierblutung', 3], ['Krämpfe', 1], ['Schwindel', 1], ['Fieber', 1], ['Juckreiz', 3], ['Übelkeit', 3], ['Rückenschmerzen', 3], ['Sodbrennen', 3]]) assert.equal(eilig(n, l), false, n);
  for (const [n, l] of [['Kopfschmerzen', 2], ['Wadenkrämpfe', 3], ['Nasenbluten', 3], ['Zahnfleischblutung', 3], ['Müdigkeit', 3], ['Übelkeit', 2], ['Juckreiz', 1], ['Traurig', 3]]) assert.equal(G.warnung(s(n, l)), null, n);
  assert.equal(G.warnung({ kind: 'med', name: 'Blutung' }), null);
});
test('Jedes Symptom im Modus hat einen Text mit Quellen, die Datei wird geladen und offline gehalten', () => {
  for (const n of [...G.SYMPTOME, G.ZEICHEN, G.THEMA]) {
    assert.ok(W[n]?.nur && (W[n].kurz || W[n].eilig), n); assert.ok(W[n].quellen.length && W[n].quellen.every(q => q?.[1].startsWith('https://')), n);
  }
  for (const f of ['index.html', 'sw.js']) assert.ok(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/schwanger.js'), f);
});
