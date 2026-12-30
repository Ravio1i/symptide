import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/tagebuch.js';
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

test('die letzten Mittel mit Dosis stehen als Chips da, jedes einmal, das neueste zuerst', () => {
  const m = (t, name, dose) => ({ kind: 'med', t, name, ...(dose ? { dose } : {}) });
  const l = [m('2026-12-20T08:00:00Z', 'Ibuprofen', '400 mg'), m('2026-12-22T08:00:00Z', 'Magnesium'), m('2026-12-23T08:00:00Z', 'ibuprofen ', '600 mg'), m('2026-12-19T08:00:00Z', 'Eisen'), { kind: 'symptom', t: '2026-12-24T08:00:00Z', name: 'Müdigkeit' }];
  assert.deepEqual(D.letzteMittel(l), [{ name: 'ibuprofen', dose: '600 mg' }, { name: 'Magnesium', dose: '' }]);
  assert.deepEqual(D.letzteMittel([]), []);
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /\$\{\[\.\.\.l, \.\.\.rest\]\.map\(symChip\)\.join\(''\)\}\$\{mittelChips\(\)\}/, 'unter „Häufig bei dir“');
  assert.match(js, /B\.dazu = an \? \{ \.\.\.rest, \[art\]: \{ \.\.\.LEER\(\), name: m\.name, dose: m\.dose \} \} : rest;/, 'ein Tipp legt das Mittel in den Entwurf, ein zweiter nimmt es heraus');
  assert.match(js, /const chipMittel = \(\) => D\.letzteMittel\(log\(\)\.filter\(e => e\.kind === 'med' && !versteckt\(mittelArt\(e\.name\)\)\)\)/, 'nicht, wenn Medikamente oder Supplements ausgeblendet sind');
});
test('„Wie gestern“ nimmt Stimmung, Symptome und Mittel von gestern, sonst nichts, und trägt erst mit dem Knopf ein', () => {
  const e = (t, x) => ({ t: `2026-12-27T${t}:00`, ...x });
  const l = [e('08:00', { kind: 'stimmung', level: 2 }), e('20:00', { kind: 'stimmung', level: 4 }), e('09:00', { kind: 'symptom', side: 'k', name: 'Kopfschmerzen', level: 1 }), e('18:00', { kind: 'symptom', side: 'k', name: 'Kopfschmerzen', level: 3 }),
    e('10:00', { kind: 'med', name: 'Ibuprofen', dose: '400 mg' }), e('12:00', { kind: 'essen', name: 'Nudeln' }), e('13:00', { kind: 'sex', lust: 3 }), e('14:00', { kind: 'stuhl', typ: 4 }), e('15:00', { kind: 'notiz', note: 'geheim' }),
    { t: '2026-12-26T10:00:00', kind: 'symptom', side: 'g', name: 'Wut', level: 2 }];
  assert.deepEqual(D.wieTag(l, '2026-12-27'), { stim: 4, mehr: [{ name: 'Kopfschmerzen', side: 'k', level: 3 }], med: { name: 'Ibuprofen', dose: '400 mg' } });
  assert.equal(D.wieTag(l, '2026-12-25'), null);
  assert.equal(D.wieTag(l.filter(x => ['essen', 'sex', 'stuhl', 'notiz'].includes(x.kind)), '2026-12-27'), null);
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /!B\.id && !B\.stim && !B\.mehr\.length && !Object\.keys\(B\.dazu \|\| \{\}\)\.length && !B\.periode && Z\.tag\(B\.t\) === heute\(\) && D\.wieTag\(log\(\), Z\.plus\(heute\(\), -1\)\)/, 'nur im leeren Entwurf für heute');
  const tipp = js.slice(js.indexOf("else if ('wiegestern' in d)"), js.indexOf("else if ('rueck' in d)"));
  assert.ok(!/db\.setze|speichereNeu/.test(tipp), 'der Tipp füllt nur den Entwurf');
});
test('„Wie gestern“ ist eine Bubble vor den häufigen Symptomen: kürzt lange Listen und läuft nie über den Rand', () => {
  const css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(css, /\.c\.gestern\{max-width:100%;white-space:nowrap\}/);
  assert.match(css, /\.c\.gestern span\{[^}]*min-width:0;[^}]*overflow:hidden;text-overflow:ellipsis/);
  assert.equal(js.match(/<div class="reihe">\$\{wieGestern\(\)\}/g).length, 2, 'auch hinter „Mehr zeigen“');
  const bau = (g, weg = [], b = {}) => new Function('B', 'T', 'E', 'D', 'Z', 'log', 'heute', 'versteckt', 'nenne', 'mittelArt', 'icon',
    js.match(/const gesternListe = .*\n/)[0] + js.match(/const wieGestern = .*\n.*\n/)[0] + ' return wieGestern();')(
    { mehr: [], ...b }, s => Array.isArray(s) ? s[0] : s, x => x, { stimmen: [['Lausig'], ['Schlecht'], ['Ok'], ['Gut'], ['Super']], wieTag: () => g }, { tag: () => 1, plus: () => 0 }, () => [], () => 1, k => weg.includes(k), n => n, () => 'med', () => '');
  const mehr = ['Eins', 'Zwei', 'Drei'].map(name => ({ name, side: 'k' })), lang = { stim: 5, mehr, med: { name: 'Mittel', dose: '1 mg' } };
  assert.match(bau({ stim: 3, mehr: [] }), /<span>Ok<\/span><\/button>/);
  assert.match(bau({ stim: 5, mehr: mehr.slice(0, 2) }), /<span>Super, Eins, Zwei<\/span><\/button>/, 'für einen einzigen Rest lohnt keine Zahl');
  assert.match(bau(lang), /aria-label="Wie gestern: Super, Eins, Zwei, Drei, Mittel 1 mg"[\s\S]*<span>Super, Eins<\/span><b>\+3<\/b>/);
  assert.match(bau(lang, ['kEins']), /<span>Super, Zwei<\/span><b>\+2<\/b>/, 'Ausgeblendetes wird nicht genannt und nicht gezählt');
  assert.equal(bau({ stim: 0, mehr: mehr.slice(0, 1) }, ['kEins']), ''); assert.equal(bau(null), '');
  assert.equal(bau(lang, [], { liste: [{}] }), '', 'nicht, wenn schon etwas erkannt wurde');
});
test('„Mehr zeigen“ klappt den Rest auf: vorn bleiben wenige, alles Ausgewählte, „+ Eigenes“ und die Warnzeichen', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /lauf\(\) \|\| innerHeight < 700 \|\| zyklusChips\(\) \? 3 : 4\);/);
  assert.match(js, /rest = B\.mehr\.map\(x => x\.side \+ x\.name\)\.filter\(k => !l\.includes\(k\) && !warn\.includes\(k\)\)/, 'Ausgewähltes steht auch eingeklappt da');
  assert.match(js, /const kurz_ = [^\n]*\$\{eigenesStart\(\)\}\$\{mehrChip\(\)\}<\/div><\/div>` \+ \(warn\.length \? gruppe\(/);
  const mittel = (alle, an) => new Function('B', 'chipMittel', 'mittelAn', 'icon', 'mittelArt', 'E', js.match(/const mittelChips = .*/)[0] + ' return mittelChips();')({ alle }, () => [{ name: 'Eins' }, { name: 'Zwei' }], m => m.name === an, () => '', () => 'med', x => x);
  assert.equal(mittel(false), ''); assert.match(mittel(false, 'Zwei'), /^<button[^>]*data-mittel="1"[^>]*>Zwei<\/button>$/); assert.match(mittel(true), /Eins[\s\S]*Zwei/);
});
test('Eigenes lässt sich schon auf der Startseite tippen, nicht erst hinter „Mehr zeigen“', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /\$\{mittelChips\(\)\}\$\{eigenesStart\(\)\}/, 'steht bei den häufigen Symptomen');
  const bau = new Function('B', 'T', 'freiFeld', js.match(/const eigenesStart = .*/)[0] + ' return eigenesStart();'), T = s => s[0], feld = s => `[${s}]`;
  const x = s => ({ name: 'Test', side: s, level: 2 });
  assert.match(bau({}, T, feld), /^<button[^>]* data-frei="kg">/, 'ein Knopf öffnet beide Felder');
  assert.match(bau({ frei: { k: x('k') } }, T, feld), /^\[k\]<button[^>]* data-frei="g">/, 'was hinter „Mehr zeigen“ getippt wurde, bleibt sichtbar');
  assert.equal(bau({ frei: { k: x('k'), g: x('g') } }, T, feld), '[k][g]');
});
test('Große Schrift: Im Eintragen-Blatt wird nichts mitten im Wort getrennt, Zeit und Stärke rutschen in eine eigene Zeile', () => {
  const css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8');
  assert.match(css, /\.neu \.bkopf\{[^}]*flex-wrap:wrap/);
  assert.match(css, /\.ab\{[^}]*flex-wrap:wrap/);
  assert.match(css, /\.ab b\{[^}]*overflow-wrap:break-word/, 'anywhere würde den Namen zerhacken, statt umzubrechen');
});
test('Supplement umbenennen: Es bleibt ein Supplement, bis man es umstellt', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = app.match(/const mittelJetzt = .*/)[0];
  const jetzt = B => new Function('B', 'log', 'mittelArt', zeile + 'return mittelJetzt();')(B, () => [{ id: '1', name: 'Alt' }, { id: '2', name: 'Pille' }], n => n === 'Alt' ? 'supp' : 'med');
  assert.equal(jetzt({ id: '1', name: 'Neu' }), 'supp'); assert.equal(jetzt({ id: '1', name: 'Neu', mart: 'med' }), 'med'); assert.equal(jetzt({ id: '2', name: 'Neu' }), 'med');
});

// Essen und Trinken sind ein Bereich
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), stueck = r => js.match(r)[0], artVon = new Function('Gesagt', stueck(/const artVon = [\s\S]*?\n\};/) + 'return artVon;')(globalThis.Gesagt);
const um = h => new Date(2026, 11, 28, h).toISOString();
const deute = (text, ...eintraege) => new Function('db', 'Sprachen', 'Gesagt', 'eigene', stueck(/async function deute\([\s\S]*?\n\}/) + 'return deute;')({ offen: () => false, verstehe: async () => ({ eintraege }) }, { ist: () => 'de' }, globalThis.Gesagt, () => [])(text, um(9));
test('Erzähltes: Getränke bleiben in der Mahlzeit, Milch im Müsli wird kein eigener Eintrag', async () => {
  for (const [text, ...teile] of [['Müsli mit Milch', 'Müsli', 'Milch'], ['Müsli und etwas Milch', 'Müsli', 'Milch'], ['Milch im Müsli', 'Milch', 'Müsli'], ['Brot, Kaffee und Käse', 'Brot', 'Kaffee', 'Käse']])
    assert.deepEqual((await deute(text, { kind: 'essen', teile })).liste.map(x => x.teile), [teile], text);
  const l = (await deute('zum Frühstück Müsli und Milch', { kind: 'essen', teile: ['Müsli', 'Milch'] }, { kind: 'symptom', name: 'Übelkeit', side: 'k' })).liste;
  assert.deepEqual(l.map(x => x.art), ['Frühstück', undefined]);
});
test('Selbst geschriebene Mahlzeit: ein Eintrag samt Getränk', () => {
  const ausListe = new Function('freiDa', 'trenne', 'artVon', stueck(/const ausListe = [\s\S]*?\n\}\);/) + 'return ausListe;')(() => true, x => x.split(', '), artVon);
  assert.deepEqual(ausListe([{ kind: 'essen', was: 'Müsli, Milch', teile: [] }], um(8)), [{ kind: 'essen', art: 'Frühstück', name: 'Müsli, Milch', teile: ['Müsli', 'Milch'], t: um(8) }]);
});
test('Die Art „Getränk“ wird nicht mehr vergeben, alte Einträge behalten sie zur Auswahl', () => {
  assert.equal(artVon(['Kaffee'], um(14)), 'Snack'); assert.equal(artVon(['Kaffee'], um(8), 'Frühstück'), 'Frühstück'); assert.equal(artVon(['Müsli', 'Milch'], um(8)), 'Frühstück');
  const wahl = art => new Function('B', stueck(/const ARTEN = .*\nconst artWahl = .*/) + '\nreturn artWahl();')({ art });
  for (const art of [null, 'Snack']) assert.ok(!wahl(art).includes('Getränk'));
  assert.equal(wahl('Getränk').at(-1), 'Getränk');
});
