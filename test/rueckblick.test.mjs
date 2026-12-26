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
  assert.deepEqual(r.zeilen, ['Kopfschmerzen: an 3 Tagen, 1 davon stark (Woche davor: 1)', 'Müdigkeit: an 3 Tagen (Woche davor: 0)', 'Kopfschmerzen und Müdigkeit: an 3 Tagen zusammen', 'Stimmung: im Schnitt Ok, niedriger als in der Woche davor']);
  assert.deepEqual(r.hier, ['Ibuprofen: an 1 Tag genommen']); // Medikamente gehen nie an die KI
  assert.deepEqual([r.aktiv, r.n, r.hinweise.length], [4, 7, 0]);
});
test('Sex steht nie im Rückblick und geht damit nie an die KI', () => {
  const l = ['2026-12-18', '2026-12-19', '2026-12-20'].flatMap(t => [s(t, 'Müdigkeit'), e(t, { kind: 'sex', schutz: 'ja', lust: 3, weh: 3, note: 'geheim' })]);
  for (const art of ['woche', 'zyklus']) assert.deepEqual(R(l, { '2026-12-16': {} }, H, art, ST), R(l.filter(x => x.kind !== 'sex'), { '2026-12-16': {} }, H, art, ST));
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
