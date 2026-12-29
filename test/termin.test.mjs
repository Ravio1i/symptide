// Der Rückblick zum Mitnehmen: nur Gezähltes, feste Wörter, nichts Privates
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'termin']) await import(`../public/${f}.js`);
const { Termin, Sprachen } = globalThis, H = '2026-12-20', lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const e = (tag, x) => ({ t: new Date(...tag.split('-').map((n, i) => +n - (i === 1)), 12).toISOString(), ...x }), s = (tag, name, level = 2) => e(tag, { kind: 'symptom', side: 'k', name, level });
const LOG = [s('2026-12-14', 'Kopfschmerzen', 3), s('2026-12-14', 'Kopfschmerzen'), s('2026-12-16', 'Kopfschmerzen'), s('2026-12-01', 'Müdigkeit'), s('2026-10-01', 'Schwindel'), s('2026-09-01', 'Fieber'),
  e('2026-12-15', { kind: 'med', name: 'Testmittel 400' }), e('2026-12-16', { kind: 'med', name: 'Testmittel 400' }), e('2026-12-16', { kind: 'stimmung', level: 2 }),
  e('2026-12-17', { kind: 'notiz', text: 'Geheime Notiz' }), e('2026-12-17', { kind: 'sex', schutz: 'ja', note: 'Privat' }), e('2026-12-18', { kind: 'essen', name: 'Nudelauflauf', text: 'Nudelauflauf' }), e('2026-12-18', { kind: 'frei', text: 'Frei erzählt' })];
const P = { '2026-12-05': { ende: '2026-12-09' }, '2026-11-07': { ende: null }, '2026-08-01': { ende: '2026-08-05' } }, datum = t => t.split('-').reverse().join('.');

test('Gezählt werden Tage im gewählten Zeitraum, 4 Wochen oder 3 Monate bis heute', () => {
  const w = Termin.zaehle(LOG, P, H, 'w4'), m = Termin.zaehle(LOG, P, H, 'm3');
  assert.deepEqual([w.von, w.bis, w.n], ['2026-11-23', H, 28]); assert.deepEqual([m.von, m.n], ['2026-09-21', 91]);
  assert.deepEqual(w.symptome, [{ name: 'Kopfschmerzen', tage: 2, stark: 1 }, { name: 'Müdigkeit', tage: 1, stark: 0 }]);
  assert.deepEqual(m.symptome.map(x => x.name), ['Kopfschmerzen', 'Müdigkeit', 'Schwindel']);
  assert.deepEqual(w.med, [{ name: 'Testmittel 400', tage: 2 }]);
  assert.deepEqual(w.zyklus, [{ beginn: '2026-12-05', tage: 5 }]); assert.deepEqual(m.zyklus, [{ beginn: '2026-11-07', tage: null }, { beginn: '2026-12-05', tage: 5 }]);
  // Tage mit Einträgen: Notiz, Sex, Mahlzeit und frei Erzähltes zählen nicht
  assert.deepEqual([w.aktiv, w.eintraege], [4, 7]);
  assert.deepEqual(Termin.zaehle(LOG, {}, H, 'w4').zyklus, [], 'ohne Zyklus keine Periode');
  assert.equal(Termin.zaehle(LOG, P, H, 'quatsch').n, 28);
});

// Was übrig bleibt, wenn man Markup, feste Texte, Namen aus den Einträgen, Daten und Zahlen abzieht
const rest = (html, d, texte) => { let t = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '\n');
  for (const x of [...texte, ...d.symptome.map(y => y.name), ...d.med.map(y => y.name), 'Symptide'].sort((a, b) => b.length - a.length)) t = t.split(x).join('');
  return t.replace(/\d{2}\.\d{2}\.\d{4}/g, '').replace(/[\d\s,.]/g, ''); };

test('Die Seite enthält nur feste Texte, Namen aus den Einträgen, Daten und Zahlen', () => {
  const quelle = lies('termin.js'), fest = [...quelle.matchAll(/T`([^`]*)`/g)].map(m => m[1]);
  assert.ok(fest.length >= 9);
  for (const spanne of ['w4', 'm3']) {
    const d = Termin.zaehle(LOG, P, H, spanne), html = Termin.seite(d, datum, n => n);
    // Die festen Texte mit ihren Platzhaltern, als Wortteile
    const teile = fest.flatMap(x => x.split(/\$\{[^}]*\}/)).map(x => x.trim()).filter(Boolean);
    assert.equal(rest(html, d, teile), '', spanne);
    for (const x of ['Geheime Notiz', 'Privat', 'Nudelauflauf', 'Frei erzählt', 'Ok', 'Schlecht']) assert.ok(!html.includes(x), x);
    assert.match(html, /<svg class="twelle"/, 'die Welle als Zeichen');
    assert.match(html, /Kopfschmerzen<\/th><td>2 Tage, 1 stark/); assert.match(html, /Testmittel 400<\/th><td>2 Tage/); assert.match(html, /Beginn 05\.12\.2026<\/th><td>5 Tage/);
  }
  const leer = Termin.seite(Termin.zaehle([], {}, H, 'w4'), datum, n => n);
  assert.match(leer, /In diesem Zeitraum ist nichts eingetragen\./); assert.ok(!leer.includes('<table'));
  assert.match(Termin.seite(Termin.zaehle([s(H, '<b>x</b>')], {}, H, 'w4'), datum, n => n), /&#60;b&#62;x/, 'eigene Namen werden entschärft');
});

test('Auf Englisch steht dieselbe Seite mit übersetzten festen Texten', () => {
  Sprachen.setze('en');
  try { const html = Termin.seite(Termin.zaehle(LOG, P, H, 'w4'), datum); assert.match(html, /For your appointment/); assert.match(html, /Headache<\/th><td>2 days, 1 strong/); assert.match(html, /No assessment\./); }
  finally { Sprachen.setze('de'); }
});

test('Die App: Knopf im Rückblick, Zeitraum, Drucken über eine eigene Kopie in Schwarz auf Weiß', () => {
  const app = lies('app.js'), css = lies('app.css'), druck = css.slice(css.indexOf('@media print{'));
  assert.match(app, /data-termin="w4">\$\{T`Für den Termin`\}/);
  assert.match(app, /\[\['w4', T`4 Wochen`\], \['m3', T`3 Monate`\]\]/);
  assert.match(app, /Termin\.zaehle\(log\(\), mitZyklus\(\) \? perioden\(\) : \{\}, heute\(\), terminSpanne, n => mittelArt\(n\) === 'supp'\)/);
  assert.match(druck, /html\.druckt body>:not\(#druck\)\{display:none!important\}/); assert.match(druck, /#druck\{display:block;color:#000;background:#fff/);
  assert.ok(lies('index.html').includes('<script src="/termin.js"></script>') && lies('sw.js').includes("'/termin.js'"));
});

test('Eine Periode allein ist kein leerer Zeitraum', () => {
  const nur = Termin.seite(Termin.zaehle([], P, H, 'w4'), datum), leer = Termin.seite(Termin.zaehle([], {}, H, 'w4'), datum);
  assert.ok(nur.includes('Beginn 05.12.2026') && !nur.includes('nichts eingetragen'));
  assert.ok(leer.includes('In diesem Zeitraum ist nichts eingetragen.'));
});

test('Gedruckt wird die Seite der Vorschau, und nur währenddessen ist der Rest der App ausgeblendet', () => {
  const app = lies('app.js'), css = lies('app.css'), teil = app.slice(app.indexOf('function druckeTermin() {'), app.indexOf('async function holeTipps'));
  const klassen = new Set(), nach = [], body = [];
  let gedruckt = 0, waehrend = null;
  const knoten = () => ({ id: '', innerHTML: '', remove() { body.splice(body.indexOf(this), 1); } });
  const document = { createElement: knoten, body: { append: k => body.push(k) }, documentElement: { classList: { add: k => klassen.add(k), remove: k => klassen.delete(k) } } };
  const $ = q => (q === '.tblatt' ? { innerHTML: '<article>Vorschau</article>' } : null);
  const window = { print() { gedruckt++; waehrend = { klasse: klassen.has('druckt'), seite: body[0]?.innerHTML, id: body[0]?.id }; } };
  new Function('document', '$', 'window', 'addEventListener', 'terminSeite', teil + ';druckeTermin()')(document, $, window, (art, f) => art === 'afterprint' && nach.push(f), () => '<article>Neu gezählt</article>');
  assert.deepEqual([gedruckt, waehrend], [1, { klasse: true, seite: '<article>Vorschau</article>', id: 'druck' }]);
  nach.forEach(f => f());
  assert.equal(klassen.has('druckt'), false); assert.equal(body.length, 0);
  // Ohne die Klasse greift keine Regel, die den Rest ausblendet: ein Druck aus dem Browser-Menü zeigt die App
  const druck = css.slice(css.indexOf('@media print{'));
  assert.doesNotMatch(druck, /(?<!html\.druckt )body>:not\(#druck\)/);
});

test('Supplements stehen getrennt von Medikamenten, alte Einträge bleiben, wie sie sind', () => {
  const l = [{ kind: 'med', name: 'Testmittel', t: '2026-12-20T10:00:00' }, { kind: 'med', name: 'Magnesium', t: '2026-12-21T10:00:00' }];
  const d = Termin.zaehle(l, {}, '2026-12-23', 'w4', n => n === 'Magnesium');
  assert.deepEqual(d.med, [{ name: 'Testmittel', tage: 1 }]); assert.deepEqual(d.supp, [{ name: 'Magnesium', tage: 1 }]);
  assert.match(Termin.seite(d, t => t), /Supplements/); assert.equal(Termin.zaehle(l, {}, '2026-12-23', 'w4').med.length, 2);
});
