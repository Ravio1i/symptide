import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
for (const f of ['sprache', 'englisch', 'zyklus', 'daten', 'muster', 'suche', 'sterne']) await import(`../public/${f}.js`);
const { Suche: S, Sterne: St, Muster: M, Zyklus: Z } = globalThis, H = '2026-12-20', lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), app = lies('app.js'); // ein Sonntag
const tag = i => Z.plus(H, -i), um = (i, h) => new Date(+Z.datum(tag(i)) + (h - 12) * 36e5).toISOString(); let nr = 0;
const e = (i, h, kind, name, mehr = {}) => ({ id: 'e' + nr++, t: um(i, h), kind, name, ...mehr }), s = (i, h, name, side = 'k') => e(i, h, 'symptom', name, { side, level: 2 });
const EN = { Kopfschmerzen: 'Headache', Krämpfe: 'Cramps' };
const vorrat = l => S.vorrat(l, { text: x => [x.name, EN[x.name], x.dose, x.note].filter(Boolean).join(' '), dinge: x => x.kind === 'notiz' ? [] : (x.teile || [x.name]).map(n => ({ roh: n, name: n })) });
const L = [s(48, 9, 'Kopfschmerzen'), s(40, 9, 'Kopfschmerzen'), e(40, 10, 'med', 'Ibuprofen', { dose: '400 mg' }), s(12, 9, 'Krämpfe'), e(11, 19, 'essen', 'Pizza, Salat', { teile: ['Pizza', 'Salat'] }), s(11, 21, 'Blähbauch'), e(8, 10, 'med', 'Ibuprofen', { dose: '200 mg' }), e(3, 20, 'notiz', '', { note: 'Ibuprofen vergessen' }), e(2, 19, 'essen', 'Pizza', { teile: ['Pizza'] })], V = vorrat(L);
const f = (q, sp) => S.finde(q, V, H, sp), ids = r => r.treffer.map(x => x.t.slice(0, 10) + ' ' + x.name);

test('Suche: Anfang eines Wortes reicht, das Neueste steht oben, ganze Fragen gehen auch', () => {
  assert.deepEqual(ids(f('ibu')), [um(3, 20).slice(0, 10) + ' ', tag(8) + ' Ibuprofen', tag(40) + ' Ibuprofen']);
  assert.deepEqual(f('Wann habe ich zuletzt Ibuprofen genommen?').treffer, f('ibuprofen').treffer);
  assert.deepEqual(ids(f('ibuprofen 400')), [tag(40) + ' Ibuprofen']); assert.deepEqual(f('ibu').namen.map(n => [n.k, n.zahl]), [['ibuprofen', 2], ['notiz', 1]]);
  assert.equal(f(''), null); assert.equal(f('wann habe ich'), null); assert.equal(f('  ?! '), null);
});
test('Suche: Verschriebenes und andere Wörter finden den Eintrag, Fremdes findet nichts', () => {
  for (const q of ['ibuprophen', 'Ibuprofn']) assert.equal(f(q).treffer.length, 3, q);
  assert.equal(f('kopfweh').treffer.length, 2); assert.equal(f('blähbach').treffer.length, 1); assert.equal(f('headache in november', 'en').treffer.length, 2);
  for (const q of ['xyz', 'schwimmen', '<img>', 'constructor', 'pizza zzz']) { const r = f(q); assert.deepEqual([r.treffer, r.tage, r.sonst], [[], undefined, null], q); }
});
test('Suche: Zeitangaben auf Deutsch und Englisch', () => {
  const z = (q, sp) => { const { rest, von, bis } = S.zeitraum(q, H, sp); return [rest, von, bis]; };
  assert.deepEqual(z('ibu gestern'), ['ibu', tag(1), tag(1)]); assert.deepEqual(z('vorgestern'), ['', tag(2), tag(2)]);
  assert.deepEqual(z('ibu letzte Woche'), ['ibu', '2026-12-07', '2026-12-13']); assert.deepEqual(z('diese woche'), ['', '2026-12-14', H]);
  assert.deepEqual(z('Kopfschmerzen im Nov.'), ['kopfschmerzen im', '2026-11-01', '2026-11-30']); assert.deepEqual(z('ibu dezember 2025'), ['ibu', '2025-12-01', '2025-12-31']);
  assert.deepEqual(S.zeitraum('ibu mai', '2026-02-03').von, '2025-05-01'); // der letzte Mai lag im Vorjahr
  assert.deepEqual(z('the day before yesterday', 'en'), ['', tag(2), tag(2)]); assert.deepEqual(z('cramps last week', 'en'), ['cramps', '2026-12-07', '2026-12-13']);
  for (const q of ['Marmelade', 'mayo', 'okapi', 'ma']) assert.equal(z(q)[1], '', q);
});
test('Suche: „in der letzten Woche“, Namen, die wie ein Monat anfangen, und die Dosis vor dem Namen', () => {
  for (const q of ['in der letzten Woche', 'vorigen Woche', 'letzter woche']) assert.equal(S.zeitraum('krämpfe ' + q, H).von, '2026-12-07', q);
  const g = (q, l = [s(30, 9, 'Kopfschmerzen'), e(5, 9, 'med', 'Novalgin'), e(4, 20, 'essen', 'Mai Tai', { teile: ['Mai Tai'] })]) => { const r = S.finde(q, vorrat(l), H); return [r.wie, r.treffer.map(x => x.name)]; };
  assert.deepEqual(g('nov'), ['', ['Novalgin']]); assert.deepEqual(g('Mai Tai'), ['', ['Mai Tai']]);
  assert.deepEqual(g('Kopfschmerzen im November'), ['monat', ['Kopfschmerzen']]); assert.deepEqual(g('kopfschmerzen nov'), ['monat', ['Kopfschmerzen']]); assert.deepEqual(g('im nov'), ['monat', ['Kopfschmerzen']]); assert.equal(g('novalgin nov')[0], 'monat');
  assert.deepEqual(f('400 ibuprofen').namen.map(n => n.k), ['ibuprofen']); assert.deepEqual(f('400 ibuprofen').treffer, f('ibuprofen 400').treffer);
});
test('Suche: Nichts im Zeitraum nennt das letzte Mal, nur ein Zeitraum zeigt alles daraus', () => {
  const r = f('ibuprofen gestern'); assert.deepEqual([r.treffer.length, r.wie, r.sonst.kind], [0, 'gestern', 'notiz']);
  assert.deepEqual(ids(f('vorgestern')), [tag(2) + ' Pizza']); assert.equal(f('gestern').sonst.name, 'Pizza');
});
test('Suche: Zwei Dinge heißt am selben Tag, auch mit „und“', () => {
  const r = f('Pizza und Blähbauch'); assert.deepEqual([r.tage, r.treffer.length, r.namen], [[tag(11)], 2, ['Pizza', 'Blähbauch']]);
  assert.deepEqual(f('krämpfe pizza').tage, []); // beides kommt vor, aber nie zusammen
  assert.deepEqual(f('pizza salat').treffer.length, 1); // steht zusammen in einem Eintrag
  assert.deepEqual([f('ibuprofen 400 und kopfschmerzen').tage, f('ibuprofen 400 und kopfschmerzen').namen], [[tag(40)], ['Ibuprofen', 'Kopfschmerzen']]);
});
test('Suche: „und“ meint auch dann den Tag, wenn beides einmal in einer Notiz steht. Ein Name mit „und“ bleibt ein Name', () => {
  const l = [s(9, 9, 'Kopfschmerzen'), e(9, 10, 'med', 'Ibuprofen'), s(8, 9, 'Kopfschmerzen'), e(8, 10, 'med', 'Ibuprofen'), s(7, 9, 'Kopfschmerzen', 'k'), s(5, 9, 'Kribbeln und Jucken')]; l[4].note = 'Ibuprofen half nicht';
  const g = q => S.finde(q, vorrat(l), H); assert.deepEqual(g('Kopfschmerzen und Ibuprofen').tage, [tag(7), tag(8), tag(9)]);
  assert.deepEqual([g('Kribbeln und Jucken').tage, g('Kribbeln und Jucken').treffer.length], [undefined, 1]);
});
test('Suche: die Welle zählt Tage je Woche, wenige Treffer bleiben flach', () => {
  const w = S.welle([tag(0), tag(0), tag(200)], H); assert.equal(w.werte.length, 26); assert.equal(w.letzte, 25); assert.ok(Math.max(...w.werte) < .5); assert.equal(S.welle([], H).letzte, -1);
});

// 160 Tage: Kopfschmerzen, eine Stunde später ein Mittel, abends oft müde. Pizza und Salat immer zusammen, ohne Folgen
const tage = Array.from({ length: 160 }, (_, i) => i), muster = tage.flatMap(i => [e(i, 8, 'essen', 'Brot', { teile: ['Brot'] }), ...(i % 4 ? [] : [s(i, 10, 'Kopfschmerzen'), e(i, 11, 'med', 'Testmittel'), ...(i % 12 ? [s(i, 18, 'Müdigkeit')] : [])]), ...(i % 5 ? [] : [e(i, 19, 'essen', 'Pizza, Salat', { teile: ['Pizza', 'Salat'] })]), ...(i % 6 ? [] : [e(i, 22, 'sex')])]).sort((a, b) => a.t < b.t ? -1 : 1), N = M.amTag(muster, H, {});
test('Sternenhimmel: findet, was oft am selben Tag ist, und sagt ehrlich, was zuerst da war', () => {
  assert.deepEqual(N.sterne.map(x => x.key).sort(), ['m|testmittel', 's|kopfschmerzen', 's|müdigkeit']);
  const p = N.paare.find(p => p.x === 'm|testmittel' && p.y === 's|kopfschmerzen'), r = N.paare.find(q => q.x === p.y && q.y === p.x);
  assert.deepEqual([p.a, p.n, p.c, p.o, p.vorher, p.dauer], [40, 40, 0, 120, 1, 36e5]); assert.equal(St.lage(p), 'v'); assert.equal(St.lage(r), 'n');
  assert.equal(N.seit, tag(159));
  // Zusammen gespeichert heißt gleiche Zeit: weder vorher noch danach
  const g = M.amTag(tage.flatMap(i => [e(i, 8, 'essen', 'Brot', { teile: ['Brot'] }), ...(i % 4 ? [] : [s(i, 10, 'Kopfschmerzen'), s(i, 10, 'Müdigkeit')])]), H, {}).paare; assert.equal(g.length, 2); for (const q of g) assert.deepEqual([q.vorher, q.danach, St.lage(q)], [0, 0, 'm']);
});
test('Sternenhimmel: Zufall, wenige Tage und eine einzige Woche ergeben nichts, zwei Mittel oder Speisen nie ein Paar', () => {
  assert.ok(N.paare.every(p => p.x.startsWith('s|') || p.y.startsWith('s|')));
  assert.deepEqual(M.amTag([], H, {}).paare, []); assert.deepEqual(M.amTag(L, H, {}).paare, []);
  assert.deepEqual(M.amTag(tage.slice(0, 80).flatMap(i => i > 6 ? [e(i, 9, 'essen', 'Brot', { teile: ['Brot'] })] : [e(i, 9, 'essen', 'Zwieback', { teile: ['Zwieback'] }), s(i, 13, 'Übelkeit')]), H, {}).paare, []);
  let z = 11, falsch = 0; const r = () => (z = z * 16807 % 2147483647) / 2147483647, sy = DATEN.koerper;
  for (let n = 0; n < 12; n++) falsch += M.amTag(tage.slice(0, 120).flatMap(i => { const m = r() < .4 ? .4 : 1.2; return [e(i, 9, 'essen', 'x', { teile: ['Milch', 'Brot', 'Käse', 'Reis'].filter(() => r() < .3).concat('Wasser') }), ...sy.filter(() => r() < .15 * m).map(x => s(i, 6 + r() * 16, x))]; }), H, {}).paare.length;
  assert.ok(falsch <= 2, String(falsch)); // ein Paar steht in beiden Richtungen da
});
test('Sternenhimmel: ein Eintrag führt zu seinen Sternen, auch wenn es noch kein Sternbild gibt', () => {
  const von = (x, t) => St.von(N, x, t).map(x => x.key);
  assert.deepEqual(von(s(1, 9, ' kopfschmerzen ')), ['s|kopfschmerzen']); assert.deepEqual(von(e(1, 9, 'med', 'Testmittel')), ['m|testmittel']); assert.deepEqual(von(e(1, 9, 'aktiv', 'Yoga')), ['a|yoga']);
  assert.deepEqual(von(e(1, 9, 'essen', 'x'), ['Tomatensuppe', 'Brot', 'brot', '']), ['e|tomatensuppe', 'e|brot']); assert.equal(St.von(N, s(1, 9, 'Reizbar', 'g'))[0].fach, 'g');
  for (const k of ['sex', 'stimmung', 'notiz', 'unslip', 'erledigt', 'periode']) assert.deepEqual(von(e(1, 9, k, 'x')), [], k);
  assert.deepEqual(St.von({ sterne: [{ key: 'e|pizza', name: 'Pizza, Salat', roh: 'Pizza', fach: 'essen', mit: ['salat'] }] }, e(1, 9, 'essen', 'x'), ['Salat', 'Pizza']).map(x => x.name), ['Pizza, Salat']); // fast immer zusammen gegessen
  const a = St.allein({ key: 'e|x' }, 390, 400); assert.deepEqual([a.sterne.length, a.linien.length, a.sterne[0].px], [1, 0, 195]);
  assert.match(app, /data-ehimmel="\$\{E\(e\.id\)\}" aria-label/); assert.match(app, /else if \('ehimmel' in d\) sternAuf\(d\.ehimmel\);/);
});
test('Sternenhimmel: Verdauung hat je Zustand einen Stern, die Zustände stehen nie miteinander da', () => {
  const st = (i, h, typ) => e(i, h, 'stuhl', 'Verdauung', { typ }), key = typ => St.von(N, st(1, 9, typ)).map(x => x.key).join();
  assert.deepEqual([1, 2, 2.5, 4, 5.5, 6, 7, undefined, 9].map(key), ['hart', 'hart', 'geformt', 'geformt', 'geformt', 'weich', 'weich', '', '']);
  // Kartoffeln alle vier Tage, in wechselnden Mahlzeiten, danach weich, sonst mal geformt, mal hart
  const l = tage.flatMap(i => [e(i, 12, 'essen', 'x', { teile: i % 4 ? ['Reis', 'Spinat'] : ['Kartoffeln', i % 8 ? 'Spinat' : 'Quark'] }), st(i, 18, i % 4 ? i % 3 ? 4 : 2 : 6)]).sort((a, b) => a.t < b.t ? -1 : 1), n = M.amTag(l, H, {});
  const p = n.paare.find(p => p.x === 'e|kartoffeln' && p.y === 'weich'); assert.deepEqual([p.a, p.n, p.c, St.lage(p)], [40, 40, 0, 'n']); assert.equal(n.sterne.find(x => x.key === 'weich').fach, 'stuhl');
  assert.ok(n.paare.every(p => !['hart', 'geformt', 'weich'].includes(p.x) || !['hart', 'geformt', 'weich'].includes(p.y)));
  const v = S.vorrat(l, { text: x => x.name, dinge: x => [{ ...M.stuhl(M.zustand(x) || 'hart'), auch: 'Verdauung' }] }); assert.deepEqual(S.finde('verdauung', v, H).namen.map(x => x.name).sort(), ['Geformter Stuhlgang', 'Harter Stuhlgang', 'Weicher Stuhlgang']);
  assert.ok(M(l, H, {}).every(x => !/Geformter/.test(x.was + x.wann))); // der Rückblick bleibt, wie er war
});
test('Offener Eintrag: Tipp, Sternbild und Suche sind kleine Knöpfe, der Tipp kommt erst beim Antippen, Warnungen stehen immer da', () => {
  assert.match(app, /knoepfe\(e, t && !t\.ernst\) \+ \(t && \(t\.ernst \|\| S\.tipp === e\.id\) \? wissenKarte\(t\) : ''\)/);
  assert.match(app, /data-esuche="\$\{E\(e\.id\)\}" aria-label/); assert.match(app, /else if \('esuche' in d\) sucheVon\(d\.esuche\);\n  else if \(!k\.closest/);
  assert.match(app, /else if \(d\.tippauf\) tippAuf\(k\)/); assert.match(app, /'\.stift,\.eknopf,\.tipp,\.tbuch'/); assert.match(app, /S\.tipp = null; S\.wahl = e \? id : null/);
});
test('Drift, Jetzt und Suche machen beim Blättern zurück Platz und kommen Richtung heute wieder', () => {
  const code = app.slice(app.indexOf('let platz = null;'), app.indexOf('function schau(beimBlaettern)'));
  const mach = new Function(code + 'return machPlatz;')(), k = new Set(), s = { scrollHeight: 5000, classList: { contains: x => k.has(x), remove: x => k.delete(x), toggle: (x, an) => an ? k.add(x) : k.delete(x) } };
  const nach = (...l) => { for (const r of l) mach(s, r, true); return k.has('frei'); };
  mach(s, 0, false); assert.equal(nach(10, 40), false, 'ganz unten bleiben sie');
  assert.equal(nach(70, 100, 130), true, 'zurück: weg'); assert.equal(nach(120, 115), true, 'ein Zittern holt sie nicht zurück');
  assert.equal(nach(300, 290, 280, 270), false, 'Richtung heute: wieder da');
  assert.equal(nach(400), true); s.scrollHeight = 9000; assert.equal(nach(100), true, 'andere Höhe ist kein Blättern');
  assert.equal(nach(30), false, 'unten sind sie immer da');
  assert.match(readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), /#strahl\.frei~:is\(#lupein,#fahrtein,#runter\):not\(:focus-visible\)\{opacity:0/);
});
test('Von einem Eintrag aus zählt genau sein Name, auch wenn eine Zeitangabe darin steht', () => {
  const l = [e(3, 12, 'essen', 'x', { teile: ['Pasta von gestern', 'Salat'] }), e(1, 12, 'essen', 'x', { teile: ['Pasta'] }), e(0, 9, 'essen', 'x', { teile: ['Pasta von gestern'] })], v = S.vorrat(l, { text: x => x.teile.join(' '), dinge: x => x.teile.map(n => ({ roh: n, name: n })) });
  const g = S.genau({ key: 'pasta von gestern', name: 'Pasta von gestern' }, v); assert.deepEqual([g.treffer, g.wie, g.namen[0].zahl], [[l[2], l[0]], '', 2]);
  assert.deepEqual(S.genau({ key: 'pasta', name: 'Pasta' }, v).treffer, [l[1]]); assert.deepEqual(S.genau({ key: 'reis', name: 'Reis' }, v).treffer, []);
  assert.match(app, /setz\(`\$\{wahl\}<p class="body">\$\{nichts\}/); // die anderen Bestandteile bleiben zur Wahl, auch wenn es einen nicht mehr gibt
});
// Ein Stil für den Himmel hieß wie die ganzen Seiten für Einwilligung und Zyklus und machte sie unsichtbar
test('Suche und Himmel geben keiner Klasse, die es in der App schon gab, einen neuen Stil', () => {
  const css = lies('app.css').replace(/\r/g, ''), i = css.indexOf('/* Suche und Sternenhimmel'), ohne = x => x.replace(/\/\*[^]*?\*\//g, ''); assert.ok(i > 0);
  const vorher = new Set([...ohne(css.slice(0, i)).matchAll(/\.([a-z][\w-]*)/g)].map(m => m[1])); assert.ok(vorher.has('seite'));
  const wahl = [...ohne(css.slice(i)).matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(x => x.trim());
  assert.deepEqual(wahl.filter(x => /^[a-z]*(\.[\w-]+)+(:[\w-]+)*$/.test(x) && [...x.matchAll(/\.([\w-]+)/g)].every(m => vorher.has(m[1]))), []);
});
// Ein Netz mit vielen Sternen, ohne Rechnung dahinter
const gross = (n => ({ sterne: Array.from({ length: n }, (_, i) => ({ key: 's|' + i, name: i % 3 ? 'Symptom ' + i : 'Ein sehr langer eigener Name ' + i, roh: 'x', fach: 'k', tage: 20 + i })), paare: Array.from({ length: n }, (_, i) => [1, 2, 5].flatMap(d => { const j = (i + d) % n, a = 10 + (i * 7 + d) % 9; return [{ x: 's|' + i, y: 's|' + j, a, n: 20, c: 2, o: 100, vorher: (i % 3) / 2, danach: 1 - (i % 3) / 2, dauer: 36e5 }, { x: 's|' + j, y: 's|' + i, a, n: 20, c: 2, o: 100, vorher: 1 - (i % 3) / 2, danach: (i % 3) / 2, dauer: 36e5 }]; })).flat() }))(24);
test('Sternenhimmel: höchstens fünf Sterne je Bild, alles bleibt im Feld, dieselben Einträge ergeben dasselbe Bild', () => {
  for (const [B, h] of [[390, 540], [360, 370], [320, 300]]) {
    const u = St.uebersicht(gross, B, h); assert.ok(u.seiten > 1); let alle = 0;
    for (let t = 0; t < u.seiten; t++) { const g = St.uebersicht(gross, B, h, t); alle += g.sterne.length; for (const x of g.sterne) assert.ok(x.px >= 0 && x.px <= B && x.py >= 0 && x.py <= h && 'uorl'.includes(x.wo), `${B} ${x.x.key}`); }
    assert.equal(alle, 24, 'jeder Stern steht auf genau einer Seite');
    assert.deepEqual(St.uebersicht(structuredClone(gross), B, h), u);
  }
  for (const g of St.bilder(gross)) assert.ok(g.sterne.length > 1 && g.sterne.length <= 5);
});
test('Sternenhimmel: rund um einen Stern steht links, was vorher war, rechts, was danach kam, und näher heißt öfter', () => {
  const g = St.rundum(N, 'm|testmittel', 390, 420), [mitte, ...rest] = g.sterne, wo = k => rest.find(x => x.x.key === k), weit = x => Math.hypot(x.px - mitte.px, x.py - mitte.py);
  assert.ok(mitte.mitte && wo('s|kopfschmerzen').px < mitte.px && wo('s|müdigkeit').px > mitte.px); assert.ok(weit(wo('s|kopfschmerzen')) < weit(wo('s|müdigkeit')));
  assert.equal(St.rundum(N, 's|gibtesnicht', 390, 420), null); assert.ok(St.rundum(gross, 's|3', 320, 220).sterne.length <= 7);
  assert.equal(St.schild({ name: 'Ein sehr langer eigener Name' }).length <= 19, true); assert.equal(St.schild({ name: 'Kopfschmerzen' }), 'Kopfschmerzen');
});
test('Suche und Sternenhimmel bleiben auf dem Gerät, speichern nichts und nennen keine Ursache', () => {
  for (const d of ['suche.js', 'sterne.js']) { assert.doesNotMatch(lies(d), /fetch|https?:|localStorage|Konto/); assert.ok(lies('sw.js').includes(`'/${d}'`) && lies('index.html').includes(`src="/${d}"`), d); }
  const teil = app.slice(app.indexOf('/* ---------- Suche und Sternenhimmel'), app.indexOf('/* ---------- Kalender ---------- */')); assert.ok(teil.length > 5000);
  assert.doesNotMatch(teil, /fetch|localStorage|db\.(setze|ergaenze|loesche)|style="|verursacht|\bwegen\b/); assert.match(teil, /Muss nicht die Ursache sein\./); assert.match(teil, /fach === 'med'\) \? ' ' \+ T`Setz Medikamente deswegen nicht ab, frag in deiner Praxis\.`/);
});
test('Zurück geht in der Suche einen Schritt zurück. Abmelden, ein anderer Reiter und eine Mitteilung beenden sie', () => {
  assert.match(app, /if \(!blatt\.open && ort\) \{ sucheZurueck\(\); if \(ort\) sucheRein\(\); return; \}/); assert.match(app, /history\.state\?\.blatt \|\| history\.state\?\.suche\) history\.replaceState/);
  assert.match(app, /requestAnimationFrame\(\(\) => \{\n    if \(ort\?\.v !== 'treffer' \|\| ort\.liste\[ort\.nr\] !== id\) return;/); assert.match(app, /ohneZeit\(e\) \? trefferZeile\(e, true, false\) : zeile\(/);
  assert.match(app, /if \(geht && S\.da\) merkTab\(\);/); // sonst holt der alte Anker nach „Kalender“ die Timeline zurück
  assert.match(app, /ort\.nr = Math\.min\(ort\.nr, ort\.liste\.length - 1\); return zumTreffer\(\)/); assert.match(app, /if \(!da\.has\(ort\.wahl\)\) ort\.wahl = null/); assert.match(app, /ort\.teil = Math\.min\(ort\.teil, /);
  assert.match(app, /function tuer\([^\n]*\n[^\n]*sucheEnde\(\)/); assert.match(app, /function zeigeTab\(t\) \{\n  sucheEnde\(\);/); assert.match(app, /S\.push = false; sucheEnde\(\);/); assert.match(app, /blatt\.open \|\| ort \|\| rede/);
  assert.match(lies('app.css'), /#hfeld\{[^}]*transition:none!important/); // sonst misst „weniger Bewegung“ die alte Größe
});
test('Jede Datei der App lässt sich lesen', () => { // die Oberfläche läuft in keinem Test, ein doppelter Name fiele sonst erst im Browser auf
  for (const d of ['app.js', 'suche.js', 'sterne.js', 'muster.js']) { const r = spawnSync(process.execPath, ['--check', new URL('../public/' + d, import.meta.url).pathname], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); }
});
