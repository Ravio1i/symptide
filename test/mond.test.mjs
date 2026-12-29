import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['start', 'mond', 'wellen', 'sprache', 'englisch']) await import(`../public/${f}.js`);
const { Mond: M, Wellen: W } = globalThis, lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), js = lies('app.js');

// Alle Termine von März 2026 bis Dezember 2027 in UT: eclipse.gsfc.nasa.gov/phase/phases2001.html, gelesen am 29.12.2026
const NASA = `N 2026-03-19 01:23,2026-04-17 11:52,2026-05-16 20:01,2026-06-15 02:54,2026-07-14 09:43,2026-08-12 17:37,2026-09-11 03:27,2026-10-10 15:50,2026-11-09 07:02,2026-12-09 00:52,2027-01-07 20:24,2027-02-06 15:56,2027-03-08 09:29,2027-04-06 23:51,2027-05-06 10:58,2027-06-04 19:40,2027-07-04 03:02,2027-08-02 10:05,2027-08-31 17:41,2027-09-30 02:36,2027-10-29 13:36,2027-11-28 03:24,2027-12-27 20:12
Z 2026-03-25 19:18,2026-04-24 02:32,2026-05-23 11:11,2026-06-21 21:55,2026-07-21 11:06,2026-08-20 02:46,2026-09-18 20:44,2026-10-18 16:13,2026-11-17 11:48,2026-12-17 05:43,2027-01-15 20:34,2027-02-14 07:58,2027-03-15 16:25,2027-04-13 22:57,2027-05-13 04:44,2027-06-11 10:56,2027-07-10 18:39,2027-08-09 04:54,2027-09-07 18:31,2027-10-07 11:47,2027-11-06 08:00,2027-12-06 05:22
V 2026-04-02 02:12,2026-05-01 17:23,2026-05-31 08:45,2026-06-29 23:57,2026-07-29 14:36,2026-08-28 04:18,2026-09-26 16:49,2026-10-26 04:12,2026-11-24 14:53,2026-12-24 01:28,2027-01-22 12:17,2027-02-20 23:23,2027-03-22 10:44,2027-04-20 22:27,2027-05-20 10:59,2027-06-19 00:44,2027-07-18 15:45,2027-08-17 07:29,2027-09-15 23:04,2027-10-15 13:47,2027-11-14 03:26,2027-12-13 16:09
A 2026-04-10 04:52,2026-05-09 21:10,2026-06-08 10:00,2026-07-07 19:29,2026-08-06 02:21,2026-09-04 07:51,2026-10-03 13:25,2026-11-01 20:28,2026-12-01 06:09,2026-12-30 18:59,2027-01-29 10:55,2027-02-28 05:16,2027-03-30 00:54,2027-04-28 20:18,2027-05-28 13:58,2027-06-27 04:54,2027-07-26 16:55,2027-08-25 02:27,2027-09-23 10:20,2027-10-22 17:29,2027-11-21 00:48,2027-12-20 09:11`;
test('Alle Haupttermine von 2026 und 2027 stimmen mit der Tabelle der NASA auf eine Viertelstunde', () => {
  let schlimm = 0, n = 0;
  NASA.split('\n').forEach((z, i) => z.slice(2).split(',').forEach(x => { const soll = Date.parse(x.replace(' ', 'T') + 'Z'), ab = Math.abs(M.naechste(M.HAUPT[i][0], soll - 3 * 864e5) - soll) / 6e4; n++; schlimm = Math.max(schlimm, ab); }));
  assert.equal(n, 89); assert.ok(schlimm < 15, `${schlimm} Minuten`);
});
test('Der nächste Termin liegt nie in der Vergangenheit und höchstens einen Umlauf weit weg', () => {
  for (let i = 0; i < 400; i++) { const ab = Date.parse('2026-01-01') + i * 864e5 * 1.37; for (const [z] of M.HAUPT) { const t = M.naechste(z, ab); assert.ok(t >= ab - 1000 && t < ab + 30.5 * 864e5, `${new Date(ab).toISOString()} ${z}`); } }
});
test('Jede Hauptphase gilt genau an einem Tag, dazwischen stehen Sichel und Mond in der richtigen Reihenfolge', () => {
  const namen = []; for (let i = 0; i < 365; i++) { const von = Date.UTC(2026, 0, 1 + i); namen.push(M.name(von, von + 864e5)); }
  const folge = namen.filter((n, i) => n !== namen[i - 1]), soll = M.HAUPT.flatMap(([, n], i) => [n, M.ZWISCHEN[i]]), ab = soll.indexOf(folge[0]);
  folge.forEach((n, i) => assert.equal(n, soll[(ab + i) % 8]));
  for (const [, n] of M.HAUPT) { const k = namen.filter(x => x === n).length; assert.ok(k >= 12 && k <= 13, n + k); assert.ok(!namen.some((x, i) => x === n && namen[i - 1] === n), n); }
});
test('Das Bild zeigt die beleuchtete Seite', () => {
  assert.ok(M.hell(0) === 0 && M.hell(.5) === 1);
  assert.match(M.licht(.12, 20, 22), /^M22 2A20 20 0 0 1 22 42A[\d.]+ 20 0 0 0 22 2Z$/); // zunehmende Sichel: rechts schmal
  assert.match(M.licht(.4, 20, 22), /0 0 1 22 42A[\d.]+ 20 0 0 1 /); // zunehmend, mehr als halb
  assert.match(M.licht(.6, 20, 22), /0 0 0 22 42A[\d.]+ 20 0 0 0 /); // abnehmend, mehr als halb
  assert.match(M.licht(.9, 20, 22), /0 0 0 22 42A[\d.]+ 20 0 0 1 /); // abnehmende Sichel: links schmal
  assert.doesNotMatch(M.bild(.3), /style=|NaN| id=/);
});
test('Springflut bei Neumond und Vollmond, Nippflut bei Halbmond, und jede Welle bleibt im Bild', () => {
  for (const [a, soll] of [[0, 1], [.5, 1], [.25, 0], [.75, 0]]) assert.ok(Math.abs(M.flut(a) - soll) < 1e-9);
  // Der Kamm der ersten Lage: jeder zweite Wert ist eine Höhe
  const kamm = k => { const h = W.meer(1, k).match(/class="kamm" d="M([^"]+)"/)[1].split(/[QL ]/).filter((_, i) => i % 2).map(Number); return [Math.min(...h), Math.max(...h)]; };
  for (const k of [.4, 1, 1.8]) assert.ok(kamm(k)[0] >= 0, k);
  const spanne = k => kamm(k)[1] - kamm(k)[0]; assert.ok(spanne(1.8) > 3 * spanne(.4));
  assert.equal(W.meer(2), W.meer(2, 1));
});
test('Der Mond ist abschaltbar, erreichbar ohne langes Drücken und lässt die Wellen der Tage in Ruhe', () => {
  assert.match(js, /meta\('start'\)\.gezeiten !== false \?/); assert.match(js, /schalter\('data-gezeiten'/); assert.match(js, /ez\('data-konto="mond"'/);
  assert.match(js, /class="ich" data-konto aria-label=/); // Name für Screenreader
  assert.doesNotMatch(js.match(/function welle\(t, l\) \{[\s\S]*?\n\}/)[0], /Mond/); // ihre Höhe heißt Aufruhr
  assert.ok(lies('sw.js').includes("'/mond.js'") && lies('index.html').indexOf('/start.js') < lies('index.html').indexOf('/mond.js') && lies('index.html').indexOf('/mond.js') < lies('index.html').indexOf('/app.js'));
});
test('Heiligabend 2026 ist Vollmond: Der Tag zählt ab Mitternacht, nicht ab Mittag', () => {
  assert.equal(M.name(+new Date('2026-12-24T00:00+01:00'), +new Date('2026-12-25T00:00+01:00')), 'Vollmond');
  assert.match(js, /const nullUhr = t => Z\.datum\(t\)\.setHours\(0, 0, 0, 0\)/);
});
test('Bleibt die App offen, ziehen Mond, Meer und die offene Seite nach, und jeder Tag hat einen Namen zum Vorlesen', () => {
  const uhr = js.match(/minute = jetzt;[\s\S]*?\}, 1000\)/)[0];
  assert.match(uhr, /meer\(\)[\s\S]*ichInnen\(\)[\s\S]*mondNeu\(\)[\s\S]*S\.tab !== 'zeit'/);
  assert.match(js, /class="vh">\$\{lang\(Z\.datum\(t\)\)\}, \$\{T\(mondTag\(t\)\)\}/);
});
test('Um Mitternacht rückt nur eine offene Mondseite weiter, eine geschlossene bleibt zu', () => {
  const quelle = js.match(/function mondNeu\(\) \{.*\}/)[0];
  const lauf = (open, vom) => { const rufe = []; new Function('blatt', '$', 'kontoBlatt', quelle + '; mondNeu();')({ open }, s => s === '.bkopf .zurueck' && vom !== 'profil' ? null : { scrollTop: 0, focus() {} }, (...a) => rufe.push(a)); return rufe; };
  assert.deepEqual(lauf(false), []); // ihr Inhalt steht noch im Blatt
  assert.deepEqual(lauf(true), [['mond', true]]); assert.deepEqual(lauf(true, 'profil'), [['mond', false]]); // Zurück führt weiter dorthin, woher man kam
});
test('Alle Namen gibt es auch auf Englisch', () => { const e = lies('englisch.js'); for (const n of [...M.HAUPT.map(x => x[1]), ...M.ZWISCHEN]) assert.ok(e.includes(`'${n}': '`), n); });
