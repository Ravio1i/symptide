import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['zyklus', 'sprache', 'englisch', 'daten', 'bristol', 'gesagt', 'rueckblick', 'muster']) await import(`../public/${f}.js`);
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
test('Häufige Symptome: Fehlen übliche, rücken andere nach', () => {
  const ohne = da.filter(k => !['kKopfschmerzen', 'gTraurig'].includes(k)), h = D.haeufig([], '2026-12-26', ohne, 8);
  assert.equal(h.l.length, 8); assert.equal(new Set(h.l).size, 8); for (const k of h.l) assert.ok(ohne.includes(k), k);
  assert.deepEqual(D.haeufig([], '2026-12-26', [], 8).l, []);
});
test('Ausgeblendetes fehlt in der Auswahl, außer es löst in der Schwangerschaft einen Warnhinweis aus', async () => {
  await import('../public/wissen.js'); await import('../public/schwanger.js');
  const warnt = name => !!globalThis.Schwanger.warnung({ kind: 'symptom', name, level: 3 }), alle = Object.fromEntries([...da, 'essen', 'med', 'stuhl', 'sex'].map(k => [k, true]));
  assert.equal(D.versteckt('sex', {}), false); assert.equal(D.versteckt('sex', { sex: null }), false);
  for (const k of Object.keys(alle)) assert.equal(D.versteckt(k, alle), true, k);
  assert.deepEqual(D.koerper.filter(n => !D.versteckt('k' + n, alle, warnt)), ['Übelkeit', 'Kopfschmerzen', 'Krämpfe', 'Schwindel', 'Rückenschmerzen']);
  for (const k of ['kMüdigkeit', 'gWut', 'essen', 'med', 'stuhl', 'sex']) assert.equal(D.versteckt(k, alle, warnt), true, k);
});
test('Name der Mahlzeit: ganze Wörter zählen, Entferntes bleibt weg', () => {
  assert.equal(D.mahlzeitName({ name: 'gebratener Reis', extra: ['Ei'] }), 'gebratener Reis, Ei');
  assert.equal(D.mahlzeitName({ name: 'Reis und Ei', extra: ['ei'] }), 'Reis und Ei');
  assert.equal(D.mahlzeitName({ name: '', extra: ['Müsli (süß)'] }), 'Müsli (süß)');
  assert.equal(D.mahlzeitName({ name: 'Brot, Butter', teile: ['Butter'], extra: [], gekuerzt: true }), 'Butter');
});

/* Bristol-Skala mit Zwischenstufen */
const { Bristol, Gesagt, Sprachen, Rueckblick } = globalThis;
test('Bristol: Jede Stufe ergibt eine geschlossene Form in der Zeichnung, dazwischen ändert sie sich ohne Sprung', () => {
  const punkte = d => [...d.matchAll(/-?[\d.]+/g)].map(Number);
  let vorher = null;
  for (let v = 1; v <= 7.001; v += .05) for (const schwapp of [0, 13, -13]) {
    const x = Bristol.form(v, schwapp, schwapp * .09);
    for (const d of [x.rand, x.mitte, x.hell]) { assert.match(d, /^M/); assert.doesNotMatch(JSON.stringify(x), /NaN|null|Infinity/); assert.equal(d.split('M').length, d.split('z').length); }
    const p = punkte(x.rand); for (let i = 0; i < p.length; i += 2) assert.ok(p[i] >= 0 && p[i] <= 160 && p[i + 1] >= 0 && p[i + 1] <= 84, `${v}: ${p[i]} ${p[i + 1]}`);
    if (schwapp) continue;
    const kasten = [Math.min(...p.filter((_, i) => !(i % 2))), Math.max(...p.filter((_, i) => !(i % 2)))];
    if (vorher) kasten.forEach((k, i) => assert.ok(Math.abs(k - vorher[i]) < 7, `Sprung bei ${v}`)); vorher = kasten;
  }
  const teile = v => Bristol.form(v).rand.split('M').length - 1;
  assert.equal(teile(1), 9); assert.equal(teile(4), 1); assert.equal(teile(5), 3); assert.equal(teile(7), 4);
});
test('Bristol: Zwischenstufen aus dem Gesprochenen, Unklares bleibt offen', () => {
  const de = { 'typ 3': 3, 'typ 3,5': 3.5, 'typ dreieinhalb': 3.5, 'zwischen typ 3 und 4': 3.5, 'typ 3 bis typ 4': 3.5, 'typ 4 und kopfweh': 4, 'typ 3, 5 minuten': 3, 'typ 2 bis 6': null, 'typ 7,5': null, 'typ 8': null, 'typ 12': null, 'typisch flüssig': 7 };
  for (const [w, v] of Object.entries(de)) assert.equal(Gesagt.typ(w), v, w);
  const en = { 'type 3': 3, 'type 3.5': 3.5, 'type three and a half': 3.5, 'between type 3 and 4': 3.5, 'type 9': null };
  for (const [w, v] of Object.entries(en)) assert.equal(Gesagt.typ(w, 'en'), v, w);
});
test('Bristol: Rückblick zählt halbe Stufen zu den Nachbarn und behält die Hinweise', () => {
  const r = typen => Rueckblick(typen.map((typ, i) => ({ t: `2026-12-${14 + i}T12:00:00`, kind: 'stuhl', side: 'k', typ })), {}, '2026-12-20', 'woche', D.stimmen.map(x => x[0]));
  assert.equal(r([3, 3.5, 4]).bild.typ, 3.5); assert.equal(r([3, 3, 4]).bild.typ, 3); assert.equal(r([6, 2, 2, 6]).bild.typ, 2);
  assert.ok(r([3, 3.5, 4]).zeilen.includes('Verdauung: 3-mal, am häufigsten Typ 3,5'));
  assert.equal(r([1, 1.5, 1]).hinweise.length, 1); assert.equal(r([7, 6.5, 7]).hinweise.length, 1); assert.equal(r([2, 6, 2, 6, 2, 6]).hinweise.length, 0);
  assert.deepEqual([2, 2.5, 5.5, 6].map(typ => D.last({ kind: 'stuhl', typ }, null)), [1, 0, 0, 1]);
  assert.equal(Sprachen.zahl(3.5), '3,5');
});
test('Kein style im HTML, die Sicherheitsregel der Seite würde es verwerfen', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), ort = new URL('../public/', import.meta.url);
  for (const f of readdirSync(ort).filter(f => /\.(js|html)$/.test(f))) assert.doesNotMatch(readFileSync(new URL(f, ort), 'utf8').replace(/^\s*\/\/.*$/gm, ''), /(?<!-)\bstyle="/, f);
});
