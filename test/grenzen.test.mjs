import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { FASSUNG } from '../src/fassung.js';
import { grenzen, raeume as raeumeKauf, STANDARD, voll } from '../src/premium.js';
import { begrenzt, raeume, stand } from '../src/grenzen.js';
import { EINLOESBAR, erstelle, loeseEin, raeume as raeumeCodes } from '../src/geschenk.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';
import { mistral } from './hilfe/ki.mjs';

const O = 'https://test.example', TAG = 864e5;
async function aufbau(mehr = {}) {
  const env = { DB: d1(), PREMIUM: '1', PREMIUM_MONAT: '2.99', PREMIUM_JAHR: '24.99', MOLLIE_KEY: 'test_schluessel', ANBIETER: 'Test Person\nTestweg 1\n12345 Teststadt\nladen@example.com', AUTH_SECRET: 'x'.repeat(40), SCW_SECRET_KEY: 's', SCW_PROJECT_ID: 'p', MAIL_FROM: 'code@example.com', antwort: 'Pasta', ...mehr };
  mistral(env, () => { if (!env.antwort) throw new Error('aus'); return env.antwort; });
  const sql = (q, ...w) => env.DB.roh.prepare(q).all(...w).map(x => ({ ...x }));
  const ruf = async (weg, body, s) => { const [method, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }) }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env); return { st: r.status, o: await r.json() }; };
  const person = async (id, ja = true) => {
    env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run(id, 'Test', '-');
    const s = await anmelden(env, id);
    if (ja) { await ruf('POST /einwilligung', { gesundheit: true, alter: true, fassung: FASSUNG }, s); await ruf('PUT /doc', { path: 'meta/ki', data: { frei: true, ton: true, tipps: true } }, s); }
    return s;
  };
  await ruf('GET /all'); await voll(env, 'niemand');
  return { env, sql, ruf, person, neu: await person('NEU') };
}
const nichts = async () => ({}), t0 = Date.parse('2026-12-28T12:00:00Z'); // ein Montag
// Setzt den Beginn der Testphase zurück, damit sie vorbei ist
const nachTest = (a, wer = 'NEU') => a.env.DB.roh.prepare('INSERT OR REPLACE INTO ki_test VALUES(?,1)').run(wer);
const fehler = p => p.then(() => 'geht', e => e.status + ' ' + e.fehler);

test('Einstellung: einzelne Zahlen lassen sich ändern, Unbrauchbares bleibt beim Standard', () => {
  assert.deepEqual(grenzen({}), STANDARD);
  assert.deepEqual(grenzen({ KI_GRENZEN: '{"erzaehlen":3,"tipps":-1,"tage":"7","mahlzeit":1.5,"fremd":1}' }), { ...STANDARD, erzaehlen: 3 });
  for (const x of ['quatsch', 'null', '[]', '5']) assert.deepEqual(grenzen({ KI_GRENZEN: x }), STANDARD);
});
test('Die Testphase beginnt mit der Einwilligung, dauert 14 Tage, zählt keine Grenzen und endet von selbst', async () => {
  const a = await aufbau(), ohne = await a.person('OHNE', false);
  assert.deepEqual((await a.ruf('GET /all', null, ohne)).o.ich.ki, { stufe: 'test', grenzen: STANDARD }); assert.equal(a.sql("SELECT * FROM ki_test WHERE nutzer='OHNE'").length, 0);
  const { ki } = (await a.ruf('GET /all', null, a.neu)).o.ich; assert.equal(ki.stufe, 'test'); assert.ok(Math.abs(ki.bis - Date.now() - 14 * TAG) < 6e4);
  for (let i = 0; i < 25; i++) assert.equal((await a.ruf('POST /mahlzeit', { text: 'Pasta' }, a.neu)).st, 200);
  assert.equal((await stand(a.env, 'NEU', ki.bis - 1)).stufe, 'test');
  const s = await stand(a.env, 'NEU', ki.bis); assert.deepEqual([s.stufe, s.bis, s.rest], ['basis', ki.bis, { tipps: 1, erzaehlen: 1, mahlzeit: 20 }]); // was im Test war, zählt nicht mit
});
test('Danach: eine Woche beginnt am Montag, ein Tag um Mitternacht in Deutschland, auch mit Sommerzeit', async () => {
  const a = await aufbau(); nachTest(a); const nimm = (was, t) => fehler(begrenzt(a.env, 'NEU', was, nichts, undefined, t));
  assert.equal(await nimm('tipps', t0), 'geht'); assert.equal(await nimm('tipps', t0 + 6 * TAG), '402 grenze');
  const s = await stand(a.env, 'NEU', t0); assert.deepEqual([new Date(s.neu.tipps).toISOString(), new Date(s.neu.erzaehlen).toISOString(), s.rest.tipps], ['2027-01-03T23:00:00.000Z', '2026-12-28T23:00:00.000Z', 0]);
  assert.equal(await nimm('tipps', s.neu.tipps - 1), '402 grenze'); assert.equal(await nimm('tipps', s.neu.tipps), 'geht');
  assert.equal(new Date((await stand(a.env, 'NEU', Date.parse('2027-07-01T12:00:00Z'))).neu.mahlzeit).toISOString(), '2027-07-01T22:00:00.000Z');
  for (let i = 0; i < 20; i++) assert.equal(await nimm('mahlzeit', t0), 'geht'); assert.equal(await nimm('mahlzeit', t0), '402 grenze');
});
test('Was nicht klappt oder nichts bringt, zählt nicht', async () => {
  const a = await aufbau(); nachTest(a); const rest = async () => (await stand(a.env, 'NEU')).rest.tipps, hol = () => a.ruf('POST /empfehlungen', { zeilen: ['Kopfschmerzen: an 3 von 7 Tagen'] }, a.neu);
  a.env.antwort = ''; assert.deepEqual([(await hol()).st, await rest()], [503, 1]);
  a.env.antwort = 'nichts Passendes'; const leer = await hol(); assert.deepEqual([leer.st, leer.o.tipps, leer.o.ki.rest.tipps], [200, [], 1]);
  a.env.antwort = '1: Trink über den Tag verteilt genug Wasser.'; const r = await hol(); assert.deepEqual([r.st, r.o.tipps.length, r.o.ki.rest.tipps], [200, 1, 0]);
  const nein = await hol(); assert.deepEqual([nein.st, nein.o.fehler, nein.o.ki.rest.tipps], [402, 'grenze', 0]);
});
test('Einmal erzählen: sprechen und bis zu dreimal ausfüllen lassen, auch nur getippt', async () => {
  const a = await aufbau(); nachTest(a); const nimm = (was, t = t0) => fehler(begrenzt(a.env, 'NEU', was, nichts, undefined, t));
  assert.equal(await nimm('erzaehlen'), 'geht'); assert.equal(await nimm('erzaehlen'), '402 grenze');
  for (let i = 0; i < 3; i++) assert.equal(await nimm('ausfuellen'), 'geht'); assert.equal(await nimm('ausfuellen'), '402 grenze');
  const m = t0 + TAG; for (let i = 0; i < 3; i++) assert.equal(await nimm('ausfuellen', m), 'geht'); assert.deepEqual([await nimm('ausfuellen', m), await nimm('erzaehlen', m)], ['402 grenze', '402 grenze']);
  // Scheitert das Ausfüllen, ist auch das Erzählen noch da
  await assert.rejects(begrenzt(a.env, 'NEU', 'ausfuellen', async () => { throw new Error('ki'); }, undefined, m + TAG)); assert.equal((await stand(a.env, 'NEU', m + TAG)).rest.erzaehlen, 1);
});
test('Zwei Aufrufe zugleich bekommen nicht beide den letzten', async () => {
  const a = await aufbau(); nachTest(a);
  assert.deepEqual((await Promise.all([1, 2, 3].map(() => fehler(begrenzt(a.env, 'NEU', 'tipps', nichts))))).sort(), ['402 grenze', '402 grenze', 'geht']);
});
test('Die faire Obergrenze gilt in jeder Stufe und zählt auch gescheiterte Versuche', async () => {
  const a = await aufbau({ KI_GRENZEN: '{"alles":2}' }); a.env.DB.roh.exec("INSERT INTO premium_frei(nutzer) VALUES('NEU')");
  const ruf = () => a.ruf('POST /mahlzeit', { text: 'Pasta' }, a.neu); a.env.antwort = ''; assert.equal((await ruf()).st, 503); a.env.antwort = 'Pasta'; assert.equal((await ruf()).st, 200);
  const r = await ruf(); assert.deepEqual([r.st, r.o.fehler, r.o.ki.stufe], [429, 'genug', 'voll']);
});
test('Gespeichert werden nur Art, Zeitraum und Anzahl, und Altes verschwindet', async () => {
  const a = await aufbau(); await a.ruf('POST /mahlzeit', { text: 'Pasta' }, a.neu); assert.deepEqual(a.sql('SELECT nutzer, was, anzahl FROM ki_nutzung'), [{ nutzer: 'NEU', was: 'alles', anzahl: 1 }]);
  assert.deepEqual(a.sql("SELECT name FROM pragma_table_info('ki_nutzung')").map(x => x.name), ['nutzer', 'was', 'zeitraum', 'anzahl']);
  const spaeter = Math.ceil((Date.now() + 9 * TAG) / 36e5) * 36e5; await raeume(a.env, spaeter); assert.equal(a.sql('SELECT * FROM ki_nutzung').length, 0);
});

/* ---------- Geschenkcodes ---------- */
const mitBetreiber = async () => { const a = await aufbau(), chef = await a.person('CHEF'); a.env.DB.roh.exec("INSERT INTO betreiber VALUES('CHEF')"); return { ...a, chef, code: async (tage = 0) => (await a.ruf('POST /geschenke', { tage }, chef)).o.code, ein: (code, s = a.neu) => a.ruf('POST /premium/code', { code }, s) }; };
test('Codes erstellt und zieht nur der Betreiber zurück, und nur er sieht, dass es das gibt', async () => {
  const a = await mitBetreiber();
  for (const weg of ['POST /geschenke', 'DELETE /geschenke']) { assert.equal((await a.ruf(weg, { tage: 0 }, a.neu)).st, 403); assert.equal((await a.ruf(weg, { tage: 0 })).st, 401); }
  assert.deepEqual([(await a.ruf('GET /all', null, a.neu)).o.ich.betreiber, (await a.ruf('GET /all', null, a.chef)).o.ich.betreiber], [undefined, true]);
  for (const tage of [1, '0', -1, null]) assert.equal((await a.ruf('POST /geschenke', { tage }, a.chef)).st, 400);
});
test('Ein Code geht genau einmal, steht nirgends im Klartext und verrät nicht, wer ihn eingelöst hat', async () => {
  const a = await mitBetreiber(), code = await a.code(), zwei = await a.person('ZWEI'); assert.match(code, /^[A-Z2-9]{20}$/);
  const r = await a.ein(code.toLowerCase().match(/.{5}/g).join('-')); assert.deepEqual([r.st, r.o.frei, r.o.kaufbar, r.o.ki.stufe], [200, { geschenk: true, bis: null }, false, 'voll']);
  assert.deepEqual([(await a.ein(code, zwei)).st, (await a.ein('FALSCH', zwei)).st, (await a.ein(code)).st], [404, 404, 404]);
  for (const { name } of a.sql("SELECT name FROM sqlite_master WHERE type='table'")) assert.ok(!JSON.stringify(a.sql(`SELECT * FROM ${name}`)).includes(code), name);
  assert.doesNotMatch(JSON.stringify(a.sql('SELECT * FROM geschenke')), /NEU|CHEF/);
  // Der Betreiber bekommt auf Zurückziehen immer dieselbe Antwort
  assert.deepEqual((await a.ruf('DELETE /geschenke', {}, a.chef)).o, { ok: true }); assert.equal(await voll(a.env, 'NEU'), true);
});
test('Zwei lösen denselben Code zugleich ein: Nur eine Person bekommt Premium', async () => {
  const a = await mitBetreiber(), zwei = await a.person('ZWEI'), code = await a.code();
  assert.deepEqual((await Promise.all([a.ein(code), a.ein(code, zwei)])).map(r => r.st).sort(), [200, 404]); assert.equal(a.sql('SELECT * FROM premium_frei WHERE geschenk=1').length, 1);
});
test('Zeitlich begrenzt geschenkt: endet von selbst, ein zweiter Code hängt sich an', async () => {
  const a = await mitBetreiber(); await loeseEin(a.env, 'NEU', { code: await a.code(30) }, Date.now()); const [{ bis }] = a.sql('SELECT bis FROM premium_frei WHERE geschenk=1');
  assert.deepEqual([await voll(a.env, 'NEU', bis - 1), await voll(a.env, 'NEU', bis + 1)], [true, false]);
  const r = await a.ein(await a.code(365)); assert.equal(r.o.frei.bis, bis + 365 * TAG); assert.equal(r.o.kaufbar, false);
});
test('Verfallene und zurückgezogene Codes gelten nicht, und es gibt eine Obergrenze', async () => {
  const a = await mitBetreiber(), alt = await a.code(), weg = await a.code();
  assert.equal(await fehler(loeseEin(a.env, 'NEU', { code: alt }, Date.now() + EINLOESBAR + 1)), '404 code');
  await a.ruf('DELETE /geschenke', {}, a.chef); assert.equal((await a.ein(weg)).st, 404);
  for (let i = 2; i < 50; i++) await a.code(); assert.equal(await fehler(erstelle(a.env, 'CHEF', { tage: 0 })), '429 zu viele');
  await raeumeCodes(a.env, Math.ceil((Date.now() + EINLOESBAR) / 36e5) * 36e5 + 36e5); assert.equal(a.sql('SELECT * FROM geschenke').length, 0);
});
test('Wer gerade ein Monatsabo zahlt, muss es erst kündigen. Der Code bleibt dabei gültig', async () => {
  const a = await mitBetreiber(), code = await a.code(), bis = Date.now() + 20 * TAG;
  a.env.DB.roh.prepare("INSERT INTO kaeufe(id, nutzer, quelle, plan, betrag, stand, t, bis) VALUES('P-1','NEU','mollie','monat','2.99','aktiv',1,?)").run(bis);
  const r = await a.ein(code); assert.deepEqual([r.st, r.o.fehler], [409, 'abo']); a.env.DB.roh.exec("UPDATE kaeufe SET stand='gekuendigt'"); assert.equal((await a.ein(code)).st, 200);
  await raeumeKauf(a.env); assert.equal(await voll(a.env, 'NEU', bis + TAG), true);
});

test('Aufnahmen haben ihre eigene Obergrenze, auch mit Premium, alles andere geht weiter', async () => {
  const a = await aufbau({ KI_GRENZEN: '{"ton":2}' }); a.env.DB.roh.exec("INSERT INTO premium_frei(nutzer) VALUES('NEU')");
  const ton = () => fehler(begrenzt(a.env, 'NEU', 'erzaehlen', nichts, () => true, t0, true)); // auch Stille zählt, sie kostet genauso
  assert.deepEqual([await ton(), await ton(), await ton()], ['geht', 'geht', '429 genug']);
  assert.equal(await fehler(begrenzt(a.env, 'NEU', 'erzaehlen', nichts, undefined, t0)), 'geht'); assert.equal(await fehler(begrenzt(a.env, 'NEU', 'erzaehlen', nichts, undefined, t0 + TAG, true)), 'geht');
});
