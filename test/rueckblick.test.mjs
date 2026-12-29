import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/sprache.js';
import '../public/zyklus.js';
import '../public/rueckblick.js';
const R = globalThis.Rueckblick, ST = ['Lausig', 'Schlecht', 'Ok', 'Gut', 'Super'], H = '2026-12-20';
const e = (tag, x) => ({ t: new Date(...tag.split('-').map((n, i) => +n - (i === 1)), 12).toISOString(), ...x }), s = (tag, name, level = 2) => e(tag, { kind: 'symptom', side: 'k', name, level }), m = (tag, level) => e(tag, { kind: 'stimmung', level });

test('Woche: zählt Tage statt Einträge und vergleicht mit der Woche davor', () => {
  const l = [s('2026-12-14', 'Kopfschmerzen', 3), s('2026-12-14', 'Kopfschmerzen'), s('2026-12-16', 'Kopfschmerzen'), s('2026-12-20', 'Kopfschmerzen'), s('2026-12-14', 'Müdigkeit'), s('2026-12-16', 'Müdigkeit'), s('2026-12-20', 'Müdigkeit'),
    m('2026-12-14', 2), m('2026-12-16', 3), m('2026-12-20', 3), s('2026-12-07', 'Kopfschmerzen'), m('2026-12-07', 4), m('2026-12-08', 4), m('2026-12-13', 5), e('2026-12-15', { kind: 'med', name: 'Ibuprofen' }), s('2026-12-06', 'Schwindel')];
  const r = R(l, {}, H, 'woche', ST);
  assert.deepEqual(r.zeilen, ['Kopfschmerzen: an 3 Tagen, 1 davon stark (Woche davor: 1)', 'Müdigkeit: an 3 Tagen (Woche davor: 0)', 'Kopfschmerzen und Müdigkeit: an 3 Tagen zusammen', 'Stimmung: im Schnitt Ok, in der Woche davor Gut']);
  assert.deepEqual(r.hier, ['Ibuprofen: an 1 Tag genommen']); // Medikamente gehen nie an die KI
  assert.deepEqual([r.aktiv, r.n, r.hinweise.length], [4, 7, 0]);
});
test('Sex steht nie im Rückblick und geht damit nie an die KI', () => {
  const l = ['2026-12-18', '2026-12-19', '2026-12-20'].flatMap(t => [s(t, 'Müdigkeit'), e(t, { kind: 'sex', schutz: 'ja', lust: 3, weh: 3, note: 'geheim' })]);
  for (const art of ['woche', 'zyklus']) assert.deepEqual(R(l, { '2026-12-16': {} }, H, art, ST), R(l.filter(x => x.kind !== 'sex'), { '2026-12-16': {} }, H, art, ST));
});
test('Abgehakte Erinnerungen zählen nicht und gehen nie an die KI', () => {
  const l = ['14', '16', '20'].map(t => s('2026-12-' + t, 'Müdigkeit')), haken = Array.from({ length: 7 }, (_, i) => e('2026-12-' + (14 + i), { kind: 'erledigt', name: 'Wasser trinken' }));
  assert.deepEqual(R([...l, ...haken], {}, H, 'woche', ST), R(l, {}, H, 'woche', ST)); assert.deepEqual(R(haken, {}, H, 'woche', ST).zeilen, []);
});
test('Zu wenige Tage: keine Aussage', () => {
  const r = R([s(H, 'Wut', 3), s(H, 'Krämpfe', 3), s('2026-12-19', 'Wut', 3)], {}, H, 'woche', ST);
  assert.ok(r.wenig); assert.deepEqual([r.zeilen, r.hinweise], [[], []]);
});
test('Zyklus: Ausblick nur aus Zyklen mit Einträgen und ab zwei Zyklen', () => {
  const p = { '2026-09-20': {}, '2026-10-18': {}, '2026-11-15': {}, '2026-12-13': {} };
  const vor = (t, ...n) => n.flatMap(x => [s(Zyklus.plus(t, -3), x), s(Zyklus.plus(t, -2), x)]);
  const l = [...vor('2026-10-18', 'Gereizt'), ...vor('2026-11-15', 'Gereizt', 'Heißhunger'), ...vor('2026-12-13', 'Gereizt', 'Heißhunger')];
  const r = R(l, p, H, 'zyklus', ST);
  assert.equal(r.start, '2026-12-13'); assert.equal(r.zyklen, 3);
  assert.deepEqual(r.ausblick, ['Gereizt: in 3 von 3 Zyklen in der Woche vor der Periode', 'Heißhunger: in 2 von 3 Zyklen in der Woche vor der Periode']);
  assert.deepEqual(R(vor('2026-12-13', 'Gereizt'), p, H, 'zyklus', ST).ausblick, []);
});
test('Hinweise bei mehrfach starken Beschwerden und langer Tiefphase', () => {
  const t = i => Zyklus.plus(H, -i), r = R([0, 1, 2, 3, 4].flatMap(i => [s(t(i), 'Krämpfe', 3), m(t(i), 1)]), {}, H, 'woche', ST);
  assert.deepEqual(R([0, 1, 2].map(i => e(t(i), { kind: 'symptom', side: 'g', name: 'Gut gelaunt', level: 3 })), {}, H, 'woche', ST).hinweise, []);
  assert.match(r.hinweise[0], /Krämpfe.*Ärztin/); assert.match(r.hinweise[1], /0800 1110111/);
});
test('Bild: je Tag die stärkste Stufe, Lücken sind keine beschwerdefreien Tage, Vergleich nur bei ähnlich vielen Tagen', () => {
  const l = [s('2026-12-18', 'Krämpfe', 1), s('2026-12-18', 'Krämpfe', 3), m('2026-12-19', 4), s('2026-12-20', 'Krämpfe')], b = R(l, {}, H, 'woche', ST).bild;
  assert.deepEqual(b.symptome, [{ name: 'Krämpfe', zahl: 2, stark: 1, davor: null, tage: [null, null, null, null, 3, 0, 2] }]);
  assert.deepEqual(b.tage.map(x => x.laune), [null, null, null, null, null, 4, null]);
  const vor = ['2026-12-08', '2026-12-09', '2026-12-10'].map(t => s(t, 'Krämpfe'));
  assert.equal(R([...vor, ...l], {}, H, 'woche', ST).bild.symptome[0].davor, 3);
  assert.equal(R([...vor.slice(1), ...l], {}, H, 'woche', ST).bild.symptome[0].davor, null);
});
test('Bild: Tropfen je Zyklus passen zum Satz, und der Hinweis mit der Telefonseelsorge steht zuletzt', () => {
  const p = { '2026-10-18': {}, '2026-11-15': {}, '2026-12-13': {} }, vor = (t, ...n) => n.flatMap(x => [s(Zyklus.plus(t, -3), x), s(Zyklus.plus(t, -2), x)]);
  const r = R([...vor('2026-10-18', 'Gereizt'), ...vor('2026-11-15', 'Wut'), ...vor('2026-12-13', 'Gereizt')], p, H, 'zyklus', ST);
  assert.deepEqual(r.bild.vor, [{ name: 'Gereizt', da: [true, false, true], zahl: 2 }]); assert.equal(r.ausblick.length, 1);
  const t = [0, 1, 2, 3, 4].flatMap(i => [s(Zyklus.plus(H, -i), 'Krämpfe', 3), m(Zyklus.plus(H, -i), 1)]), q = R(t, {}, H, 'woche', ST);
  assert.ok(q.bild.tief); assert.match(q.hinweise.at(-1), /0800/); assert.ok(!r.bild.tief);
});

test('der Rückblick meldet sich nach sieben Tagen mit Einträgen oder am ersten Tag eines neuen Zyklus, je einmal', () => {
  const tage = n => Array.from({ length: n }, (_, i) => s(`2026-12-${String(20 - i).padStart(2, '0')}`, 'Müdigkeit'));
  assert.equal(R.anbieten(tage(7), {}, H, ''), 'woche');
  assert.equal(R.anbieten(tage(6), {}, H, ''), null);
  // Abgehaktes und Notizen zählen nicht als Tag mit Einträgen
  assert.equal(R.anbieten([...tage(6), e('2026-12-10', { kind: 'notiz', note: 'x' }), e('2026-12-11', { kind: 'erledigt', name: 'x' })], {}, H, ''), null);
  // Angetippt oder weggelegt: erst wieder nach sieben neuen Tagen
  assert.equal(R.anbieten(tage(7), {}, H, H), null);
  assert.equal(R.anbieten(tage(7), {}, H, '2026-12-17'), null);
  assert.equal(R.anbieten(tage(7), {}, H, '2026-12-13'), 'woche');
  // Neuer Zyklus: nur am ersten Tag, nur wenn es einen davor gab, und nicht noch einmal am selben Tag
  assert.equal(R.anbieten([], { '2026-11-22': {}, [H]: {} }, H, '2026-12-19'), 'zyklus');
  assert.equal(R.anbieten([], { [H]: {} }, H, ''), null);
  assert.equal(R.anbieten([], { '2026-11-22': {}, '2026-12-19': {} }, H, ''), null);
  assert.equal(R.anbieten([], { '2026-11-22': {}, [H]: {} }, H, H), null);
});
test('die Karte zum Rückblick steht leise über „Jetzt“, merkt sich nur auf dem Gerät und schickt nie eine Mitteilung', async () => {
  const { readFileSync } = await import('node:fs'), lies = p => readFileSync(new URL(p, import.meta.url), 'utf8'), js = lies('../public/app.js');
  assert.match(js, /<div class="jetzt" data-tag="\$\{heute\(\)\}">\$\{rueckKarte\(\)\}/);
  assert.match(js, /else if \(d\.rueckan\) \{ merkeRueck\(\); zeitstrahl\(\); R = null; rueckBlatt\(/, 'auch nach dem Ansehen ist die Karte weg'); assert.match(js, /else if \('rueckweg' in d\) \{ merkeRueck\(\); zeitstrahl\(\);/);
  assert.match(js, /merkeRueck = \(\) => \{ try \{ localStorage\.setItem\(RUECK_DA, heute\(\)\); \}/, 'nur auf dem Gerät');
  const karte = js.slice(js.indexOf('const RUECK_DA'), js.indexOf('const mahnInnen'));
  assert.ok(!/db\.|Melden|push/i.test(karte), 'nichts geht an den Server, keine Mitteilung');
  assert.match(lies('../website/datenschutz/index.html'), /an welchem Tag du den Hinweis auf den Rückblick zuletzt geöffnet oder weggelegt hast/);
  // Der Vergleich nennt nur, wie es davor war
  assert.ok(!/[Bb]esser als in der Woche davor|[Nn]iedriger als in der Woche davor/.test(js + lies('../public/rueckblick.js') + lies('../public/englisch.js')));
  const kurz = JSON.parse(lies('../public/manifest.webmanifest')).shortcuts;
  assert.deepEqual(kurz.map(k => [k.name, k.url]), [['Eintragen', '/#eintragen']]);
  assert.match(js, /if \(location\.hash === '#eintragen'\) \{ S\.kurz = true;/);
});

// Art. 50 der KI-Verordnung: Was eine KI geschrieben hat, sagt das auch am fertigen Text, nicht nur beim Einschalten
test('Unter jeder Karte mit Empfehlungen steht, dass eine KI sie geschrieben hat, auf Deutsch und Englisch', async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), en = readFileSync(new URL('../public/englisch.js', import.meta.url), 'utf8');
  const karte = app.match(/const tippKarte = .*/)[0], satz = 'Von einer KI geschrieben. Das ersetzt keinen ärztlichen Rat.';
  assert.ok(karte.includes('<p class="cap vonki">${T`' + satz + '`}</p>'));
  assert.ok(en.includes(`'${satz}': 'Written by an AI. This does not replace medical advice.'`));
  // Beide Stellen, die Empfehlungen zeigen, laufen über diese Karte: die neuen und die aufgehobenen
  assert.equal(app.match(/tippKarte\(/g).length, 2);
});
