import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG } from '../src/fassung.js';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { anmelden } from './hilfe/sitzung.mjs';
import { erinnere, gueltig, inhalt, neuFaellig, schluessel } from '../src/mitteilung.js';

const un = s => Buffer.from(s, 'base64url');
// Ein Gerät, das Mitteilungen bekommt und wieder entschlüsseln kann, nach RFC 8291 und unabhängig vom Code des Servers geschrieben
function geraet(name) {
  const k = createECDH('prime256v1'), auth = randomBytes(16); k.generateKeys();
  return { abo: { endpoint: 'https://fcm.googleapis.com/fcm/send/' + name, p256dh: k.getPublicKey('base64url'), auth: auth.toString('base64url'), zone: 'Europe/Berlin' },
    lies(b) {
      b = Buffer.from(b); const salz = b.subarray(0, 16), wir = b.subarray(21, 86), zu = b.subarray(86), h = (ikm, s, info, n) => Buffer.from(hkdfSync('sha256', ikm, s, info, n));
      const ikm = h(k.computeSecret(wir), auth, Buffer.concat([Buffer.from('WebPush: info\0'), k.getPublicKey(), wir]), 32);
      const d = createDecipheriv('aes-128-gcm', h(ikm, salz, 'Content-Encoding: aes128gcm\0', 16), h(ikm, salz, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(zu.subarray(-16));
      const klar = Buffer.concat([d.update(zu.subarray(0, -16)), d.final()]); return JSON.parse(klar.subarray(0, klar.lastIndexOf(2)));
    } };
}
function d1() {
  const s = new DatabaseSync(':memory:');
  const satz = (sql, w = []) => ({ bind: (...x) => satz(sql, x),
    lauf() { const p = s.prepare(sql); return /^\s*SELECT/i.test(sql) ? { results: p.all(...w), meta: {} } : { results: [], meta: { changes: Number(p.run(...w).changes) } }; },
    async all() { return this.lauf(); }, async run() { return this.lauf(); }, async first(k) { const z = this.lauf().results[0]; return z ? k ? z[k] : z : null; } });
  return { roh: s, prepare: sql => satz(sql), async batch(l) { return l.map(x => x.lauf()); } };
}
const O = 'https://test.example';
// Der Server legt die Tabellen nur einmal an, darum eine Datenbank für alle, jedes Mal geleert
const env = { DB: d1() };
async function neu() {
  const ruf = async (weg, body, s) => { const [m, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method: m, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }) }, body: m === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env); return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] }; };
  await ruf('GET /all'); for (const t of ['personen', 'codes', 'sitzungen', 'eintraege', 'push', 'schluessel', 'einwilligungen']) env.DB.roh.exec('DELETE FROM ' + t);
  env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run('test', 'Test', '-'); env.DB.roh.prepare('INSERT INTO einwilligungen VALUES(?,?,0)').run('test', FASSUNG);
  const rein = () => anmelden(env, 'test');
  // Uhrzeiten in Berlin, dort ist im Winter UTC+1. Das Gerät hat sich am Vortag angemeldet
  const um = (h, m = 0) => Date.UTC(2026, 11, 27, h - 1, m);
  const lauf = async (t, st = 201) => { const l = []; await erinnere(env, t, async (u, o) => { l.push({ u, ...o }); return new Response(null, { status: st }); }); return l; };
  const frueher = () => env.DB.roh.exec(`UPDATE push SET bis=${um(0)}`);
  return { env, ruf, rein, um, lauf, frueher };
}
const meta = x => ({ path: 'meta/erinnern', teil: { a: { um: '08:00', name: 'Testmittel', dose: '5 mg', ...x } } });

test('Fällige Erinnerung kommt einmal, verschlüsselt, voreingestellt ohne das Mittel', async () => {
  const { env, ruf, rein, um, lauf, frueher } = await neu(), s = await rein(), g = geraet('a');
  await ruf('PUT /doc', meta(), s); assert.equal((await ruf('POST /push', g.abo, s)).st, 200); frueher();
  assert.equal((await lauf(um(7, 59))).length, 0);
  const [p, ...rest] = await lauf(um(8, 0) + 5000); assert.equal(rest.length, 0);
  assert.equal(p.u, g.abo.endpoint); assert.deepEqual(g.lies(p.body), { titel: 'Symptide', text: 'Du hast eine Erinnerung', ja: 'Erledigt', id: 'a', um: '08:00', tag: '2026-12-27' });
  assert.equal((await lauf(um(8, 1))).length, 0);
  // Der Ausweis passt zum öffentlichen Schlüssel, den die App bekommt
  const [, t, k] = p.headers.authorization.match(/^vapid t=(.+), k=(.+)$/), [a, b, sig] = t.split('.'), { offen, jwk } = await schluessel(env.DB);
  assert.equal(k, (await ruf('GET /push', null, s)).o.k); assert.equal(k, offen); assert.equal(JSON.parse(un(b)).aud, 'https://fcm.googleapis.com');
  assert.ok(verify('sha256', Buffer.from(a + '.' + b), { key: createPublicKey({ key: { ...jwk, d: undefined }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, un(sig)));
  // Mit Namen, gleich lang wie ohne, auf Englisch
  await ruf('POST /push', { ...g.abo, offen: true }, s); await ruf('PUT /doc', { path: 'meta/sprache', teil: { wert: 'en' } }, s); frueher();
  const [q] = await lauf(um(8, 5)); assert.deepEqual(g.lies(q.body), { titel: 'Reminder', text: 'Testmittel 5 mg', ja: 'Done', id: 'a', um: '08:00', tag: '2026-12-27' }); assert.equal(q.body.length, p.body.length);
});
test('Schon genommen, Heute nicht und Später gelten auch für Mitteilungen', async () => {
  const { ruf, rein, um, lauf, frueher } = await neu(), s = await rein(), heute = x => ruf('PUT /doc', { path: 'meta/erinnern', teil: { a: { heute: x } } }, s);
  await ruf('PUT /doc', meta(), s); await ruf('POST /push', geraet('a').abo, s); frueher();
  await ruf('PUT /doc', { path: 'log/x', data: { kind: 'med', name: 'testmittel', t: new Date(um(7, 30)).toISOString() } }, s); assert.equal((await lauf(um(8))).length, 0);
  await ruf('DELETE /doc', { path: 'log/x' }, s); await heute({ tag: '2026-12-27', aus: true }); assert.equal((await lauf(um(8))).length, 0);
  await heute({ aus: null, bis: new Date(um(9, 2) + 7000).toISOString() });
  assert.deepEqual([(await lauf(um(8))).length, (await lauf(um(9, 2))).length, (await lauf(um(9, 3))).length, (await lauf(um(9, 4))).length], [0, 0, 1, 0]);
});
test('Erinnerungen laufen bei veralteter Einwilligung weiter und enden mit dem Widerruf', async () => {
  const { env, ruf, rein, um, lauf, frueher } = await neu(), s = await rein();
  await ruf('PUT /doc', meta(), s); await ruf('POST /push', geraet('a').abo, s); frueher();
  env.DB.roh.exec('UPDATE einwilligungen SET fassung=' + (FASSUNG - 1)); assert.equal((await ruf('PUT /doc', meta(), s)).st, 403); assert.equal((await lauf(um(8))).length, 1);
  assert.equal((await ruf('DELETE /einwilligung', { sicher: 'ja' }, s)).st, 200); frueher(); assert.equal((await lauf(um(8))).length, 0);
  assert.equal(env.DB.roh.prepare('SELECT count(*) n FROM push').get().n, 0);
});
test('Kommt der Widerruf während der Anmeldung eines Geräts, bleibt keines stehen', async () => {
  const { env, ruf, rein } = await neu(), s = await rein(), echt = env.DB.prepare;
  env.DB.prepare = sql => { if (/^INSERT INTO push/.test(sql)) env.DB.roh.exec('DELETE FROM einwilligungen'); return echt(sql); };
  try { assert.equal((await ruf('POST /push', geraet('a').abo, s)).st, 403); } finally { env.DB.prepare = echt; }
  assert.equal(env.DB.roh.prepare('SELECT count(*) n FROM push').get().n, 0);
});
test('Nach langem Ausfall kommt nichts Altes, nach einem Fehler ein neuer Versuch, ein weggefallenes Gerät verschwindet', async () => {
  const { env, ruf, rein, um, lauf, frueher } = await neu(), s = await rein(), da = () => env.DB.roh.prepare('SELECT count(*) n FROM push').get().n;
  await ruf('PUT /doc', meta(), s); await ruf('POST /push', geraet('a').abo, s); frueher();
  assert.equal((await lauf(um(8, 11))).length, 0);
  assert.equal((await lauf(um(8), 503)).length, 1); assert.equal((await lauf(um(8, 1), 201)).length, 1); assert.equal((await lauf(um(8, 2))).length, 0);
  frueher(); await lauf(um(8), 410); assert.equal(da(), 0);
});
test('Abgemeldete Geräte bekommen nichts mehr', async () => {
  const { env, ruf, rein, um, lauf, frueher } = await neu(), s = await rein(), t = await rein(), a = geraet('a'), b = geraet('b'), da = () => env.DB.roh.prepare('SELECT endpoint e FROM push').all().map(x => x.e.at(-1)).join();
  await ruf('PUT /doc', meta(), s); await ruf('POST /push', a.abo, s); await ruf('POST /push', b.abo, t); frueher();
  await ruf('POST /logout', {}, s); assert.equal(da(), 'b'); assert.equal((await lauf(um(8))).length, 1);
  await ruf('DELETE /push', { endpoint: b.abo.endpoint }, t); assert.equal(da(), '');
  await ruf('POST /push', b.abo, t); frueher(); env.DB.roh.exec('UPDATE sitzungen SET bis=0'); assert.equal((await lauf(um(8))).length, 0);
});
test('Nur Adressen bekannter Zustelldienste, nur vollständige Schlüssel', async () => {
  const { abo } = geraet('a'), { ruf, rein } = await neu();
  for (const e of ['https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-by3p.notify.windows.com/w/?token=x']) assert.ok(gueltig({ ...abo, endpoint: e }), e);
  for (const x of [{ endpoint: 'https://boese.example/x' }, { endpoint: 'http://fcm.googleapis.com/x' }, { endpoint: 'https://fcm.googleapis.com.boese.example/x' }, { endpoint: 'https://fcm.googleapis.com:8443/x' }, { endpoint: null }, { auth: 'AAAA' }, { p256dh: 'AAAA' }, { zone: 'Nirgends/Wo' }, { zone: undefined }]) assert.ok(!gueltig({ ...abo, ...x }), JSON.stringify(x));
  assert.equal((await ruf('POST /push', { ...abo, endpoint: 'https://boese.example/x' }, await rein())).st, 400); assert.equal((await ruf('POST /push', abo)).st, 401);
});
test('Es gilt die Ortszeit des Geräts, und mehrere stehen in einer Mitteilung', () => {
  const m = { a: { um: '08:00', name: 'A' }, b: { um: '08:10', name: 'B' } }, t = Date.UTC(2026, 11, 27, 13, 0); // 8 Uhr in New York
  assert.equal(neuFaellig(m, [], t, t - 6e4, 'Europe/Berlin'), null); assert.deepEqual(neuFaellig(m, [], t, t - 6e4, 'America/New_York').map(x => x.name), ['A']);
  const l = neuFaellig(m, [], t + 6e5, t + 54e4, 'America/New_York'); assert.equal(inhalt(l, 1, 'de').text, 'A, B'); assert.equal(inhalt(l, 0, 'de').text, 'Du hast eine Erinnerung');
  // Der Knopf „Erledigt“ kommt nur bei genau einer Erinnerung ohne Eintrag mit, sein Wort nennt nie ein Mittel
  assert.equal(inhalt(l, 0, 'de').ja, undefined);
  // Kennung, Uhrzeit und Tag binden ihn an genau diese Erinnerung. Fehlt davon etwas, kommt er nicht mit
  const eine = [{ id: 'r1', name: 'A', art: 'med', um: '08:00', wann: new Date(2026, 11, 28, 8) }];
  assert.deepEqual(inhalt(eine, 0, 'de'), { titel: 'Symptide', text: 'Du hast eine Erinnerung', ja: 'Erledigt', id: 'r1', um: '08:00', tag: '2026-12-28' }); assert.equal(inhalt(eine, 1, 'en').ja, 'Done');
  assert.equal(inhalt([{ ...eine[0], name: 'Wie geht es dir?', art: 'frei' }], 0, 'de').ja, undefined); assert.equal(inhalt([{ name: 'A', art: 'med' }], 0, 'de').ja, undefined);
  assert.doesNotMatch(JSON.stringify(inhalt(eine, 0, 'de')), /"A"/);
});
test('Testnachricht geht nur an das eigene, angemeldete Gerät und verrät nichts', async t => {
  const { ruf, rein, env } = await neu(), s = await rein(), g = geraet('a'), raus = []; let st = 201;
  t.mock.method(globalThis, 'fetch', async (u, o) => { raus.push({ u, ...o }); return new Response(null, { status: st }); });
  await ruf('PUT /doc', meta(), s); const test = x => ruf('POST /push/test', { endpoint: g.abo.endpoint }, x);
  assert.equal((await test(s)).o.ok, false); assert.equal((await test()).st, 401); assert.equal(raus.length, 0);
  await ruf('POST /push', { ...g.abo, offen: true }, s); assert.equal((await test(s)).o.ok, true);
  assert.equal(raus[0].u, g.abo.endpoint); assert.deepEqual(g.lies(raus[0].body), { titel: 'Es klappt', text: 'So sehen deine Erinnerungen aus.', art: 'test' });
  env.DB.roh.exec("UPDATE push SET nutzer='andere'"); assert.equal((await test(s)).o.ok, false); assert.equal(raus.length, 1);
  env.DB.roh.exec("UPDATE push SET nutzer='test'"); st = 403; assert.equal((await test(s)).o.ok, false);
  st = 410; assert.equal((await test(s)).o.ok, false); assert.equal(env.DB.roh.prepare('SELECT count(*) n FROM push').get().n, 0);
});
test('Beim Öffnen bleibt die Mitteilung stehen, solange etwas dran ist', async () => {
  let zu = 0; const abo = { toJSON: () => ({ endpoint: 'x', keys: {} }) }, w = {};
  const navigator = { serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => abo }, getNotifications: async () => [{ close: () => zu++ }] }) } };
  const Notification = { permission: 'granted' }; Object.assign(w, { PushManager: 1, Notification });
  new Function('window', 'navigator', 'localStorage', 'Notification', 'Konto', readFileSync(new URL('../public/melden.js', import.meta.url), 'utf8'))(w, navigator, { getItem: () => '{"offen":false}' }, Notification, { pushAn: async () => {} });
  await w.Melden.frische(true); assert.equal(zu, 0); await w.Melden.frische(false); assert.equal(zu, 1);
});
