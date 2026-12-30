import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['zyklus', 'daten', 'fahrt']) await import(`../public/${f}.js`);
const { Fahrt } = globalThis, um = (tag, zeit) => new Date(`${tag}T${zeit}:00`).toISOString();
// Erfundene Einträge, aufsteigend nach Zeit
const LOG = [
  { id: 'a', t: um('2026-03-02', '08:00'), kind: 'essen', name: 'Brot' },
  { id: 'b', t: um('2026-03-02', '21:00'), kind: 'stimmung', level: 4 },
  { id: 'c', t: um('2026-03-09', '09:00'), kind: 'symptom', side: 'k', name: 'Kopfschmerzen', level: 3 },
  { id: 'd', t: um('2026-03-09', '09:10'), kind: 'symptom', side: 'g', name: 'Unruhig', level: 1 },
  { id: 'e', t: um('2026-03-09', '18:00'), kind: 'med', name: 'Test' },
  { id: 'f', t: um('2026-03-10', '07:30'), kind: 'stuhl', typ: 4 },
];

test('Die Strecke führt von heute in die Vergangenheit, je Tag eine Welle', () => {
  const { tage, ende } = Fahrt.baue(LOG);
  assert.deepEqual(tage.map(x => x.t), ['2026-03-10', '2026-03-09', '2026-03-02']);
  for (let i = 1; i < tage.length; i++) assert.ok(tage[i].s > tage[i - 1].s, 'Weg wächst bei ' + i);
  assert.equal(ende, tage.at(-1).s);
  assert.deepEqual(tage.map(x => x.pause), [0, 0, 6]);
  assert.deepEqual(tage.map(x => x.lichter.flatMap(l => l.es.map(e => e.id)).sort().join('')), ['f', 'cde', 'a']);
});
test('Der Tag läuft von links nach rechts, die Stimmung und reine Notizen liegen nicht als Licht auf der Welle', () => {
  const { tage } = Fahrt.baue(LOG), je = Object.fromEntries(tage.flatMap(t => t.lichter).map(l => [l.e.id, l]));
  assert.ok(je.c.x < je.d.x && je.d.x < je.e.x, 'nach der Uhrzeit, nicht nach Körper und Gefühl');
  assert.ok(je.f.x < -.5 && je.e.x > .2); assert.ok(!je.a.hoch && !je.e.hoch, 'Essen und Medizin heben keinen Berg');
  assert.equal(je.b, undefined); assert.equal(tage[2].stimmung.id, 'b'); assert.equal(tage[0].stimmung, null);
  const x = z => Fahrt.zeitX(um('2026-03-02', z)); assert.ok(x('06:00') < x('12:00') && x('12:00') < x('23:59')); assert.equal(x('02:00'), x('05:00'), 'die Nacht steht am linken Rand');
  for (const l of Object.values(je)) assert.ok(Math.abs(l.x) <= 1);
});
test('Unter jeder Beschwerde steht ein Berg, Starkes hebt ihn höher, Gutes hebt nichts', () => {
  const { tage } = Fahrt.baue(LOG), t = tage[1], stark = t.lichter.find(l => l.e.id === 'c'), leicht = t.lichter.find(l => l.e.id === 'd');
  assert.ok(stark.hoch > leicht.hoch && leicht.hoch > 0);
  assert.ok(Fahrt.hoehe(t, stark.x) > Fahrt.hoehe(t, leicht.x));
  assert.ok(t.gipfel >= stark.hoch);
  const gut = Fahrt.baue([{ id: 'g', t: um('2026-04-02', '10:00'), kind: 'symptom', side: 'g', name: 'Gut gelaunt', level: 3 }, { id: 'e', t: um('2026-04-02', '12:00'), kind: 'essen', name: 'Brot' }]).tage[0];
  assert.deepEqual(gut.lichter.map(l => l.hoch), [0, 0]);
});
test('Ein ruhiger, guter Tag ist eine flache Welle, ein heftiger türmt sich auf', () => {
  const tag = (stimmung, n) => Fahrt.baue([{ id: 's', t: um('2026-04-03', '21:00'), kind: 'stimmung', level: stimmung }, ...Array.from({ length: n }, (_, i) => ({ id: 'k' + i, t: um('2026-04-03', '1' + i + ':00'), kind: 'symptom', side: 'k', name: 'Test', level: 3 }))]).tage[0];
  const hub = t => { let a = 1, b = -1; for (let x = -1.5; x <= 1.5; x += .01) { const y = Fahrt.hoehe(t, x); a = Math.min(a, y); b = Math.max(b, y); } return [b - a, b]; };
  const still = tag(5, 0), mittel = tag(3, 1), sturm = tag(1, 4);
  assert.equal(still.r, 0); assert.ok(sturm.r > .9); assert.ok(mittel.r > still.r && mittel.r < sturm.r);
  assert.ok(hub(still)[0] < .04, 'stille See ist fast glatt');
  assert.ok(hub(sturm)[1] > 5 * hub(still)[1]);
  // auch ohne Berge, nur durch schlechte Stimmung, geht die See höher
  assert.ok(hub(tag(1, 0))[0] > 2 * hub(still)[0]);
});
test('Aufruhr: Beschwerden und schwere Gefühle zählen, gute Gefühle, Essen und Medizin nicht', () => {
  const D = globalThis.DATEN, e = (kind, x = {}) => ({ kind, ...x });
  assert.equal(D.last(e('symptom', { side: 'k', name: 'Test', level: 3 }), null), 3);
  assert.equal(D.last(e('symptom', { side: 'k', name: 'Test' }), null), 2);
  assert.equal(D.last(e('symptom', { side: 'g', name: 'Wut', level: 1 }), 5), 1);
  assert.equal(D.last(e('symptom', { side: 'g', name: 'Gut gelaunt', level: 3 }), 1), 0);
  for (const k of ['essen', 'med', 'stimmung', 'unslip']) assert.equal(D.last(e(k, { name: 'Test', level: 1 }), 1), 0, k);
  assert.equal(D.last(e('stuhl', { typ: 4 }), null), 0); assert.equal(D.last(e('stuhl', { typ: 7 }), null), 1);
  // ein eigenes Gefühl zählt nur, wenn die Stimmung des Tages nicht gut war
  assert.equal(D.last(e('symptom', { side: 'g', name: 'Erfunden' }), 5), 0); assert.equal(D.last(e('symptom', { side: 'g', name: 'Erfunden' }), 2), 1);
  for (const n of D.ruhig) assert.ok(D.gefuehl.includes(n), n);
  assert.equal(D.aufruhr([]), 0); assert.equal(D.aufruhr([e('stimmung', { level: 5 }), e('essen', { name: 'Brot' })]), 0);
  assert.ok(D.aufruhr([e('stimmung', { level: 1 })]) > D.aufruhr([e('stimmung', { level: 3 })]));
  const viel = Array.from({ length: 30 }, () => e('symptom', { side: 'k', name: 'Test', level: 3 }));
  assert.ok(D.aufruhr([e('stimmung', { level: 1 }), ...viel]) <= 1 && D.aufruhr(viel) > .95);
});
test('Was fast zur gleichen Zeit war, rückt nur ein wenig auseinander', () => {
  const l = Array.from({ length: 12 }, (_, i) => ({ id: 'k' + i, t: um('2026-04-01', '08:' + String(i * 4).padStart(2, '0')), kind: 'symptom', side: 'k', name: 'Test ' + i, level: 2 }));
  const x = Fahrt.baue(l).tage[0].lichter.map(q => q.x);
  for (let i = 1; i < x.length; i++) assert.ok(x[i] >= x[i - 1]);
  assert.ok(x[1] > x[0]); l.forEach((e, i) => assert.ok(Math.abs(x[i] - Fahrt.zeitX(e.t)) <= .0901, 'höchstens rund eine Stunde daneben'));
});
test('Eine lange Pause rückt die nächste Welle nur ein Stück weiter weg', () => {
  const { tage } = Fahrt.baue(LOG), lang = Fahrt.baue([{ id: 'x', t: um('2020-01-01', '08:00'), kind: 'essen', name: 'Brot' }, ...LOG]).tage;
  assert.ok(tage[2].s - tage[1].s > tage[1].s - tage[0].s);
  assert.ok(lang[3].s - lang[2].s < 2 * (tage[1].s - tage[0].s));
});
test('Marken stehen an ihrem Tag, auch wenn dort sonst nichts eingetragen ist', () => {
  const { tage } = Fahrt.baue(LOG, { '2026-03-05': 'Periode beginnt', '2026-03-09': 'Periode endet' });
  assert.deepEqual(tage.map(x => [x.t, x.marke]), [['2026-03-10', ''], ['2026-03-09', 'Periode endet'], ['2026-03-05', 'Periode beginnt'], ['2026-03-02', '']]);
});
test('Der Tag zur Stelle ist der, dessen Welle zuletzt erreicht wurde', () => {
  const { tage } = Fahrt.baue(LOG);
  assert.equal(Fahrt.tagBei(tage, 0).t, '2026-03-10');
  assert.equal(Fahrt.tagBei(tage, tage[1].s).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, tage[2].s - .01).t, '2026-03-09');
  assert.equal(Fahrt.tagBei(tage, 1e6).t, '2026-03-02');
});
test('Notizen stehen als Sterne über ihrem Tag, auch die an anderen Einträgen, und bleiben an ihrem Platz', () => {
  const n = [{ id: 'n1', t: um('2026-04-06', '20:00'), kind: 'notiz', note: 'Test' }, { id: 'n2', t: um('2026-04-06', '21:00'), kind: 'stimmung', level: 4, note: 'Test' }, { id: 'n3', t: um('2026-04-06', '22:00'), kind: 'essen', name: 'Brot' }];
  const [t] = Fahrt.baue(n).tage;
  assert.deepEqual(t.sterne.map(s => s.e.id), ['n1', 'n2']);
  assert.deepEqual(t.lichter.map(l => l.e.id), ['n3'], 'eine reine Notiz ist nur ein Stern');
  for (const s of t.sterne) assert.ok(Math.abs(s.x) >= .24 && Math.abs(s.x) <= .74, 'die Mitte bleibt frei für den Mond');
  const spaeter = Fahrt.baue([...n, { id: 'x', t: um('2026-04-08', '09:00'), kind: 'essen', name: 'Brot' }]).tage[1];
  assert.deepEqual(spaeter.sterne.map(s => [s.x, s.y]), t.sterne.map(s => [s.x, s.y]));
});
test('Mehrere Notizen an einem Tag sind einzeln zu sehen und zu treffen', () => {
  for (let d = 0; d < 365; d++) {
    const tag = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10), n = [9, 12, 13, 20].map(h => ({ id: 'n' + h, t: um(tag, String(h).padStart(2, '0') + ':00'), kind: 'notiz', note: 'Test' })), x = Fahrt.baue(n).tage[0].sterne.map(s => s.x).sort((a, b) => a - b);
    for (let i = 1; i < x.length; i++) assert.ok(x[i] - x[i - 1] >= .1, tag);
  }
  const stern = (id, x) => ({ d: { id, stern: true }, x, y: 100, b: 32, h: 44 }), l = [stern('a', 100), stern('b', 110)];
  assert.equal(Fahrt.getroffen(l, 116, 122).d.id, 'a'); assert.equal(Fahrt.getroffen(l, 126, 122).d.id, 'b');
  assert.equal(Fahrt.getroffen([...l, { d: { id: 'licht' }, x: 100, y: 100, b: 44, h: 58 }], 116, 122).d.id, 'licht'); assert.equal(Fahrt.getroffen(l, 300, 122), undefined);
});
test('Ohne Einträge gibt es keine Welle', () => assert.deepEqual(Fahrt.baue([]).tage, []));
test('Gleiches innerhalb einer Stunde steht nur einmal da, der schwerste Eintrag vertritt die Gruppe', () => {
  const s = (id, zeit, name, level, side = 'k') => ({ id, t: um('2026-04-05', zeit), kind: 'symptom', side, name, level });
  const t = Fahrt.baue([s('a', '07:00', 'Test eins', 1), s('b', '07:20', 'Test eins', 3), s('c', '07:40', 'Test eins', 2), s('d', '10:00', 'Test eins', 3), s('g', '13:00', 'Wut', 2, 'g'),
    { id: 'u1', t: um('2026-04-05', '14:00'), kind: 'unslip', name: 'Einheit eins' }, { id: 'u2', t: um('2026-04-05', '14:30'), kind: 'unslip', name: 'Einheit zwei' }, { id: 'm1', t: um('2026-04-05', '16:00'), kind: 'essen', name: 'Brot' }, { id: 'm2', t: um('2026-04-05', '19:00'), kind: 'essen', name: 'Brot' }]).tage[0];
  assert.deepEqual(t.lichter.map(l => l.es.map(e => e.id).join('')), ['abc', 'd', 'g', 'u1u2', 'm1', 'm2']);
  assert.equal(t.lichter[0].e.id, 'b'); assert.ok(t.lichter[0].hoch > t.lichter[1].hoch, 'öfter eingetragen hebt den Berg weiter');
});
// Ein übervoller Tag: alle 20 Minuten etwas anderes, Körper, Gefühl und Essen im Wechsel
const VOLL = Array.from({ length: 48 }, (_, i) => ({ id: 'v' + i, t: um('2026-04-07', String(6 + Math.floor(i / 3)).padStart(2, '0') + ':' + String(i % 3 * 20).padStart(2, '0')), ...(i % 3 === 2 ? { kind: 'essen', name: 'Brot ' + i } : { kind: 'symptom', side: i % 3 ? 'g' : 'k', name: 'Test ' + i, level: 1 + i % 3 }) }));
test('Auch ein übervoller Tag bleibt lesbar: höchstens sechs volle Punkte und zwei Namen, kein Eintrag geht verloren', () => {
  const t = Fahrt.baue(VOLL).tage[0], plan = [...Fahrt.ordne(t, null)], voll = plan.filter(([, z]) => z.a > .5);
  assert.equal(voll.length, 6); assert.equal(plan.filter(([, z]) => z.wort).length, 2);
  const da = plan.filter(([, z]) => z.a > 0).flatMap(([l, z]) => (z.bund || l.es).map(e => e.id));
  assert.deepEqual(da.sort(), VOLL.map(e => e.id).sort(), 'jeder Eintrag steckt in genau einem Punkt');
  for (const [, z] of plan) if (z.bund) assert.ok(new Date(z.bund.at(-1).t) - new Date(z.bund[0].t) <= 2.5 * 36e5, 'ein Punkt fasst nicht den halben Tag zusammen');
  // Zwei Einträge am Tag brauchen kein Bündel
  assert.deepEqual([...Fahrt.ordne(Fahrt.baue(LOG).tage[2], null).values()].map(z => z.bund), [null]);
});
test('Im Vergleich steht links und rechts, was zur Seite gehört, je Hälfte höchstens fünf Gipfel und zwei Namen', () => {
  const t = Fahrt.baue(VOLL).tage[0], plan = [...Fahrt.ordne(t, { id: 'x', l: 'essen', r: 'g' })], da = plan.filter(([, z]) => z.s);
  for (const [l, z] of da) assert.ok(l.art === 'essen' ? z.x < -.1 : l.art === 'g' && z.x > .1);
  for (const art of ['essen', 'g']) { const h = da.filter(([l]) => l.art === art); assert.equal(h.length, 5); assert.equal(h.filter(([, z]) => z.wort).length, 2); assert.equal(h.flatMap(([l, z]) => z.bund || l.es).length, 16); }
  for (const [l, z] of plan) if (l.art === 'k') assert.deepEqual([z.hoch, z.s, z.wort], [0, 0, false]);
  // Supplements kennt nur die App, sie sagt es mit bereich
  const [m] = Fahrt.baue([{ id: 'm', t: um('2026-04-08', '08:00'), kind: 'med', name: 'Test' }], {}, e => globalThis.DATEN.bereich(e, () => true)).tage; assert.equal(m.lichter[0].art, 'supp');
  // In Mind gibt es keine Berge, nur die Sterne
  assert.ok([...Fahrt.ordne(t, { id: 'mind' }).values()].every(z => !z.hoch && !z.wort));
});
test('Dicht beieinander türmt sich nichts endlos auf', () => {
  const n = z => Fahrt.baue(Array.from({ length: z }, (_, i) => ({ id: 'k' + i, t: um('2026-04-09', '1' + i % 3 + ':0' + i % 10), kind: 'symptom', side: 'k', name: 'Test ' + i, level: 3 }))).tage[0];
  const hoch = t => { let m = 0; for (let x = -1; x <= 1; x += .01) m = Math.max(m, Fahrt.hoehe(t, x)); return m; };
  assert.ok(hoch(n(30)) < .65); assert.ok(hoch(n(30)) < 2 * hoch(n(3)), 'zehnmal so viel ist nicht einmal doppelt so hoch');
});
test('Der ganze Tag steht als Text bereit, und die Drift lässt sich mit Tasten bedienen', () => {
  const js = readFileSync(new URL('../public/fahrt.js', import.meta.url), 'utf8'), app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /data-fliste>\$\{T`Tag als Liste`\}/); assert.match(js, /id="fsagt" role="status"/); assert.match(js, /ArrowUp: 1, ArrowDown: -1, PageUp: 7, PageDown: -7/);
  assert.match(app, /mond: meta\('start'\)\.driftmond !== false/); assert.match(app, /schalter\('data-driftmond', T`Mond in der Drift`/);
});
test('Die Fahrt wird geladen und für offline gemerkt', () => {
  for (const f of ['index.html', 'sw.js']) assert.ok(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/fahrt.js'), f);
});
test('Über der Fahrt stehen keine Spaltenköpfe wie in der Timeline', () => {
  assert.doesNotMatch(readFileSync(new URL('../public/fahrt.js', import.meta.url), 'utf8'), /class="spalten|T`(Körper|Gefühl)`/);
});
