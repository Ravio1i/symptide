import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'daten', 'muster']) await import(`../public/${f}.js`);
const { Muster: M, Zyklus: Z } = globalThis, H = '2026-12-20', stimmen = ['Lausig', 'Schlecht', 'Ok', 'Gut', 'Super'];
const tag = i => Z.plus(H, -i), um = (i, h) => new Date(+Z.datum(tag(i)) + (h - 12) * 36e5).toISOString();
const s = (i, h, name, level = 2, side = 'k') => ({ t: um(i, h), kind: 'symptom', side, name, level }), iss = (i, h, ...teile) => ({ t: um(i, h), kind: 'essen', name: teile.join(', '), teile });
const suche = (l, mehr) => M(l, H, { stimmen, ...mehr }), reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
const wuerfel = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('Findet Beschwerden Stunden nach einem Lebensmittel, mit ehrlichen Zahlen', () => {
  const l = reihe(80, i => i % 5 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Milch'), ...(i % 25 ? [s(i, 13, 'Blähbauch')] : [])]);
  const [x, ...rest] = suche(l);
  assert.deepEqual([x.was, x.wann, x.zahl, rest.length], ['Blähbauch', 'bis 12 Stunden nach Milch', 'an 12 von 16 Tagen, sonst an 0 von 64', 0]);
});
test('War die Beschwerde schon vorher da, ist das Medikament oder Essen nicht schuld', () => {
  const l = reihe(80, i => i % 5 ? [iss(i, 9, 'Brot')] : [s(i, 8, 'Krämpfe'), { t: um(i, 9), kind: 'med', name: 'Testmittel' }, iss(i, 9, 'Ingwertee'), s(i, 14, 'Krämpfe')]);
  assert.deepEqual(suche(l).filter(x => /nach/.test(x.wann)), []);
});
test('Immer zusammen Gegessenes steht zusammen da', () => {
  const l = reihe(80, i => i % 5 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Nudeln', 'Käse'), s(i, 13, 'Blähbauch')]);
  assert.deepEqual(suche(l).map(x => x.wann), ['bis 12 Stunden nach Nudeln, Käse']);
});
test('Zwei Lebensmittel, die sich oft treffen, ergeben einen Fund mit beiden Namen', () => {
  const l = reihe(100, i => i % 5 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Hafer', ...(i % 15 ? ['Milch'] : [])), s(i, 13, 'Blähbauch')]);
  assert.deepEqual(suche(l).map(x => x.wann), ['bis 12 Stunden nach Hafer (oft zusammen mit Milch)']);
});
test('Zyklus: Schokolade und Blähbauch häufen sich beide vor der Periode, gezeigt wird nur der Zyklus', () => {
  const perioden = Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [tag(5 + 28 * i), { ende: tag(1 + 28 * i) }])), r = wuerfel(3);
  const l = reihe(165, i => { const vor = (i - 5 + 280) % 28, pms = vor >= 1 && vor <= 7; return [iss(i, 9, r() < (pms ? .7 : .05) ? 'Schokolade' : 'Brot'), ...(r() < (pms ? .7 : .05) ? [s(i, 15, 'Blähbauch')] : [])]; });
  const f = suche(l, { perioden });
  assert.ok(f.some(x => x.was === 'Blähbauch' && x.wann === 'in der Woche vor der Periode')); assert.ok(!f.some(x => /Schokolade/.test(x.wann)));
});
test('Sex, Verdauung, Stimmung, Wochentag und Tag danach zählen mit', () => {
  const l = reihe(120, i => {
    const so = Z.datum(tag(i)).getDay() === 0, a = i % 5 === 0, b = i % 6 === 0;
    return [{ t: um(i, 20), kind: 'stimmung', level: a ? 1 : 4 }, { t: um(i, 7), kind: 'stuhl', typ: a ? 7 : 4 }, ...(so ? [s(i, 12, 'Kopfschmerzen')] : []), ...(b ? [{ t: um(i, 22), kind: 'sex' }] : []), ...((i + 1) % 6 === 0 ? [s(i, 12, 'Müdigkeit')] : [])];
  }), f = suche(l).map(x => x.was + ' ' + x.wann);
  assert.ok(f.some(x => /Stuhlgang.*selben Tag wie Stimmung|Stimmung.*selben Tag wie Weicher/.test(x)), f.join()); assert.ok(f.includes('Kopfschmerzen sonntags')); assert.ok(f.includes('Müdigkeit am Tag nach Sex'));
});
test('Tageszeit im Vergleich zu anderen Einträgen', () => {
  const f = suche(reihe(60, i => [s(i, 15, 'Müdigkeit'), ...(i % 5 ? [] : [s(i, 3, 'Wadenkrämpfe')])]));
  assert.ok(f.some(x => x.was === 'Wadenkrämpfe' && x.wann === 'nachts' && x.zahl === '12 von 12 Mal, anderes 0 von 60 Mal'));
});
test('Zufällige Einträge ergeben keine Zusammenhänge', () => {
  const r = wuerfel(11), essen = ['Milch', 'Brot', 'Käse', 'Reis', 'Apfel', 'Ei'], sy = [...DATEN.koerper, ...DATEN.gefuehl]; let falsch = 0;
  for (let n = 0; n < 12; n++) falsch += suche(reihe(120, i => { const f = r() < .4 ? .4 : 1.2; return [iss(i, 8 + r() * 11, ...essen.filter(() => r() < .3), 'Wasser'), ...sy.filter(() => r() < .15 * f).map(x => s(i, 6 + r() * 16, x, 1 + (r() * 3 | 0), DATEN.koerper.includes(x) ? 'k' : 'g')), { t: um(i, 20), kind: 'stimmung', level: 1 + (r() * 5 | 0) }]; })).length;
  assert.ok(falsch <= 1, String(falsch));
});
test('Eine einzige schlechte Woche und wenige Tage reichen nicht', () => {
  assert.deepEqual(suche(reihe(80, i => i > 6 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Zwieback'), s(i, 13, 'Übelkeit')])), []);
  assert.deepEqual(suche(reihe(10, i => [iss(i, 9, 'Milch'), s(i, 13, 'Blähbauch')])), []);
});
test('Zeiten vor einer Schwangerschaft zählen danach nicht mit', () => {
  const l = reihe(80, i => i % 5 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Milch'), s(i, 13, 'Blähbauch')]);
  assert.deepEqual(suche(l, { zeiten: [{ beginn: tag(20) }] }), []);
});
test('Der Zeitraum steht ehrlich dabei', () => {
  assert.equal(M.seit([iss(179, 9, 'Brot')], H, []), null); assert.equal(M.seit([iss(30, 9, 'Brot')], H, []), tag(30));
  assert.equal(M.seit([iss(100, 9, 'Brot'), iss(15, 9, 'Brot')], H, [{ beginn: tag(20) }]), tag(15));
});
test('Nichts davon steht in den Zeilen für die KI', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /z = \[\.\.\.r\.zeilen, \.\.\.r\.ausblick\]/); assert.doesNotMatch(readFileSync(new URL('../public/rueckblick.js', import.meta.url), 'utf8'), /Muster/);
  assert.equal(app.match(/db\.empfiehl\(/g).length, 1);
});
test('Abgehakte Erinnerungen ändern keinen Fund', () => {
  const l = reihe(80, i => i % 5 ? [iss(i, 9, 'Brot')] : [iss(i, 9, 'Milch'), ...(i % 25 ? [s(i, 13, 'Blähbauch')] : [])]), haken = reihe(120, i => i % 3 ? [] : [{ t: um(i, 10), kind: 'erledigt', name: 'Wasser trinken' }]);
  assert.deepEqual(suche([...l, ...haken]), suche(l)); assert.equal(M.seit([...l, ...haken], H, []), M.seit(l, H, []));
});

test('Ein neuer Zusammenhang fällt einmal auf, gemerkt sind nur Kennzahlen', () => {
  const a = { was: 'Kopfschmerz', wann: 'am Tag nach Wein' }, b = { was: 'Blähbauch', wann: 'abends' }, c = { was: 'Übelkeit', wann: 'morgens' };
  // Beim ersten Mal gilt alles als bekannt
  const erst = M.neu([a], null, 'de'); assert.equal(erst.neu, null); assert.equal(erst.kennt.kennt.length, 1);
  assert.doesNotMatch(JSON.stringify(erst.kennt), /Kopf|Wein/);
  assert.equal(M.neu([a], erst.kennt, 'de').neu, null);
  // Kommen zwei dazu, bekommt der deutlichste die Karte. Bekannt ist danach nur er, der zweite hat seine Karte noch vor sich
  const dann = M.neu([b, c, a], erst.kennt, 'de'); assert.equal(dann.neu, b); assert.equal(dann.kennt.kennt.length, 2);
  const drauf = M.neu([b, c, a], dann.kennt, 'de'); assert.equal(drauf.neu, c); assert.equal(M.neu([b, c, a], drauf.kennt, 'de').neu, null);
  // Fällt ein bekannter Fund aus der Liste und kommt wieder, ist er nicht noch einmal neu
  const ohne = M.neu([b], dann.kennt, 'de'); assert.equal(ohne.neu, null); assert.equal(M.neu([b, a], ohne.kennt, 'de').neu, null);
  // Andere Sprache: andere Wörter, also nichts als neu melden. Kaputt Gemerktes zählt wie keins
  assert.equal(M.neu([b, a], erst.kennt, 'en').neu, null); assert.equal(M.neu([a], { sprache: 'de', kennt: 'x' }, 'de').neu, null);
  assert.equal(M.neu([a], { sprache: 'de', kennt: [7, null] }, 'de').neu, a);
  // Die Karte steht im Zeitstrahl, rechnet nur auf dem Gerät und sagt, dass es keine Ursache sein muss
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /\$\{rueckKarte\(\)\}\$\{musterKarte\(\)\}/); assert.match(app, /T`Fällt oft zusammen\. Muss nicht die Ursache sein\.`/);
  assert.match(app, /x\.med \? ' ' \+ T`Setz Medikamente deswegen nicht ab, frag in deiner Praxis\.`/);
  assert.match(app, /g\?\.tag === heute\(\)/, 'höchstens einmal am Tag');
  // Gemerkt wird erst mit dem Tipp, die Karte ist weg, bevor der Rückblick aufgeht, und Löschen nimmt das Gemerkte mit
  assert.match(app, /if \(r\.neu\) \{ musterNeu = \{ fund: r\.neu, stand \}; if \(S\.tab === 'zeit' && !blatt\.open\) zeitstrahl\(\); \} else merkeMuster\(stand\);/);
  assert.match(app, /if \(musterOffen\(\)\) merkeMuster\(musterNeu\.stand\); musterNeu = null; zeitstrahl\(\);\n    if \(auf\) \{ R = null; rueckBlatt\('woche'\); \}/);
  assert.match(app, /musterNeu\.stand\.wer !== \(db\.ich\(\)\.id \|\| ''\) \|\| musterNeu\.stand\.sprache !== Sprachen\.ist\(\)/, 'andere Person oder Sprache: der wartende Fund verfällt');
  // Abmelden vergisst den Stand, eine verzögerte Prüfung gilt nur für die Person, für die sie begann, und eine abgeglichene Sprache prüft neu
  assert.match(app, /await db\.abmelden\(\); vergissMuster\(\);/); assert.match(app, /musterOffen\(\) \|\| \(db\.ich\(\)\.id \|\| ''\) !== wer\) return;/); assert.match(app, /Sprachen\.setze\(s\); app\.innerHTML = ''; pruefeMuster\(\); \}/);
  assert.match(app, /await db\.allesLoeschen\(\); vergissMuster\(\);/); assert.match(app, /await db\.kontoLoeschen\(\); vergissMuster\(\);/);
});
