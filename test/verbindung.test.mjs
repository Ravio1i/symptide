import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import worker from '../src/worker.js';
import { FASSUNG } from '../src/fassung.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';

const O = 'https://test.example', ZIEL = 'https://unslip.example/api/symptide/callback', ALT = 'k'.repeat(43), STATE = 's'.repeat(43), VER = 'v'.repeat(43);
const sha = x => createHash('sha256').update(x).digest('base64url'), t = '2026-12-28T10:00:00.000Z', einheit = { kind: 'unslip', name: 'Einheit', t };
const ANFRAGE = { client_id: 'unslip', redirect_uri: ZIEL, response_type: 'code', state: STATE, code_challenge: sha(VER), code_challenge_method: 'S256' }, JA = { app: 'unslip', state: STATE, challenge: sha(VER), ja: true };
async function aufbau(mehr = {}) {
  const env = { DB: d1(), UNSLIP_ZIEL: ZIEL, ...mehr }, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  const frage = (weg, body, kopf = {}) => { const [method, p] = weg.split(' '); return worker.fetch(new Request(O + '/api' + p, { method, headers: kopf, body }), env); };
  const ruf = async (weg, body, s, kopf) => { const r = await frage(weg, weg.startsWith('GET') ? undefined : JSON.stringify(body ?? {}), { origin: O, ...(s && { cookie: '__Host-s=' + s }), ...kopf }); return { st: r.status, o: await r.json() }; };
  // Wie der Server von Unslip: ohne Herkunft, als Formular
  const server = async (weg, felder) => { const r = await frage('POST /oauth/' + weg, new URLSearchParams(felder)); return { st: r.status, o: await r.json(), r }; };
  const autorisiere = async (mehr = {}) => (await frage('GET /oauth/authorize?' + new URLSearchParams({ ...ANFRAGE, ...mehr }))).headers.get('location');
  await ruf('GET /all');
  const rein = async id => { env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run(id, 'Test', '-'); env.DB.roh.prepare('INSERT INTO einwilligungen VALUES(?,?,0)').run(id, FASSUNG); return anmelden(env, id); };
  const code = async (s, x) => new URL((await ruf('POST /oauth/antwort', { ...JA, ...x }, s)).o.url).searchParams.get('code');
  const tausche = (code, x = {}) => server('token', { grant_type: 'authorization_code', client_id: 'unslip', redirect_uri: ZIEL, code, code_verifier: VER, ...x });
  const verbinde = async s => (await tausche(await code(s))).o.access_token;
  const sende = (key, body = { id: 'x', data: einheit }) => ruf('POST /unslip', body, null, { authorization: 'Bearer ' + key, origin: '' });
  const alle = async s => (await ruf('GET /all', null, s)).o;
  return { env, sql, frage, ruf, server, autorisiere, code, tausche, verbinde, sende, alle, a: await rein('a'), b: await rein('b') };
}

test('Der ganze Weg: anfragen, zustimmen, Schlüssel holen, schreiben, nur im eigenen Konto', async () => {
  const { sql, autorisiere, ruf, tausche, sende, alle, a, b } = await aufbau();
  assert.equal(await autorisiere(), '/#' + new URLSearchParams({ verbinden: 'unslip', state: STATE, challenge: sha(VER) }));
  assert.equal((await alle(a)).ich.unslip, false);
  const url = new URL((await ruf('POST /oauth/antwort', JA, a)).o.url), code = url.searchParams.get('code');
  assert.equal(url.origin + url.pathname, ZIEL); assert.equal(url.searchParams.get('state'), STATE);
  const { st, o, r } = await tausche(code);
  assert.equal(st, 200); assert.deepEqual({ ...o, access_token: '' }, { access_token: '', token_type: 'Bearer', scope: 'eintraege:schreiben' }); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal((await sende(o.access_token)).st, 200);
  assert.deepEqual((await alle(a)).docs['log/unslip-x'], einheit); assert.deepEqual((await alle(b)).docs, {});
  const { ich } = await alle(a); assert.equal(ich.unslip, true); assert.ok(ich.unslipSeit > 1e12); assert.equal((await alle(b)).ich.unslip, false);
  // Code und Schlüssel stehen nirgends im Klartext
  const db = sql("SELECT name FROM sqlite_master WHERE type='table'").map(t => JSON.stringify(sql(`SELECT * FROM ${t.name}`))).join(); assert.ok(!db.includes(o.access_token) && !db.includes(code)); assert.ok(db.includes(sha(o.access_token)));
});
test('Zwei Personen haben zwei Schlüssel, jeder schreibt nur ins eigene Konto', async () => {
  const { verbinde, sende, alle, a, b } = await aufbau(), ka = await verbinde(a), kb = await verbinde(b);
  await sende(ka); await sende(kb, { id: 'y', data: einheit }); await sende(kb, { id: 'x', data: null });
  assert.deepEqual([Object.keys((await alle(a)).docs), Object.keys((await alle(b)).docs)], [['log/unslip-x'], ['log/unslip-y']]);
});
test('Der Schlüssel kann nichts lesen und nichts anderes', async () => {
  const { verbinde, frage, a } = await aufbau(), k = await verbinde(a);
  for (const weg of ['GET /all', 'GET /ich', 'GET /wege', 'PUT /doc', 'DELETE /doc', 'POST /loeschen', 'POST /konto/loeschen', 'POST /oauth/antwort'])
    assert.equal((await frage(weg, weg.startsWith('GET') ? undefined : JSON.stringify({ sicher: 'ja', ja: true }), { origin: O, authorization: 'Bearer ' + k })).status, 401, weg);
});
test('Eine fremde App oder Rückkehradresse führt nie dorthin zurück', async () => {
  const { env, autorisiere, ruf, a } = await aufbau();
  for (const x of [{ client_id: 'boese' }, { client_id: 'constructor' }, { redirect_uri: 'https://boese.example/' }, { redirect_uri: ZIEL + '/' }, { redirect_uri: ZIEL + '?x=1' }, { state: 'kurz' }, { state: STATE + '"<' }]) assert.equal(await autorisiere(x), '/#verbinden=fehler', JSON.stringify(x));
  for (const [x, error] of [[{ response_type: 'token' }, 'unsupported_response_type'], [{ code_challenge_method: 'plain' }, 'invalid_request'], [{ code_challenge: '' }, 'invalid_request']]) assert.equal(await autorisiere(x), `${ZIEL}?error=${error}&state=${STATE}`);
  for (const ja of [true, false]) for (const x of [{ app: 'boese' }, { app: null }, { state: '' }, { state: 5 }, { challenge: 'x' }]) assert.equal((await ruf('POST /oauth/antwort', { ...JA, ...x, ja }, a)).st, 400);
  delete env.UNSLIP_ZIEL; assert.equal(await autorisiere(), '/#verbinden=fehler'); assert.equal((await ruf('POST /oauth/antwort', JA, a)).st, 400);
});
test('Zustimmen kann nur die angemeldete Person auf der eigenen Seite, ablehnen geht auch ohne Anmeldung', async () => {
  const { sql, ruf, a } = await aufbau();
  assert.equal((await ruf('POST /oauth/antwort', JA)).st, 401);
  assert.equal((await ruf('POST /oauth/antwort', JA, a, { origin: 'https://boese.example' })).st, 403);
  assert.equal((await ruf('POST /oauth/antwort', JA, a, { 'x-ich': 'b' })).st, 409);
  assert.equal((await ruf('POST /oauth/antwort', { ...JA, ja: false })).o.url, `${ZIEL}?error=access_denied&state=${STATE}`);
  assert.equal(sql('SELECT * FROM freigaben').length, 0);
});
test('Ein Code gilt einmal, eine Minute und nur mit dem passenden Gegenstück', async () => {
  const { env, sql, code, tausche, server, a } = await aufbau();
  for (const x of [{ code_verifier: 'w'.repeat(43) }, { redirect_uri: ZIEL + '/' }, { client_id: 'boese' }]) {
    const c = await code(a), r = await tausche(c, x); assert.deepEqual([r.st, r.o.error], [400, 'invalid_grant'], JSON.stringify(x));
    assert.equal((await tausche(c)).st, 400); // auch ein falscher Versuch verbraucht ihn
  }
  const einmal = await code(a); assert.equal((await tausche(einmal)).st, 200); assert.equal((await tausche(einmal)).o.error, 'invalid_grant');
  const zugleich = await code(a); assert.deepEqual((await Promise.all([tausche(zugleich), tausche(zugleich)])).map(r => r.st).sort(), [200, 400]);
  const alt = await code(a); env.DB.roh.exec('UPDATE freigaben SET bis=1'); assert.equal((await tausche(alt)).o.error, 'invalid_grant');
  const erster = await code(a); await code(a); assert.equal((await tausche(erster)).st, 400); // nur der neueste
  assert.equal((await tausche(await code(a), { code_verifier: 'kurz' })).o.error, 'invalid_request'); assert.equal((await server('token', { grant_type: 'password' })).o.error, 'unsupported_grant_type');
  assert.equal(sql('SELECT * FROM verbindungen').length, 1);
});
test('Trennen, von beiden Seiten, neu verbinden und widerrufen beenden den alten Schlüssel sofort, Einträge bleiben', async () => {
  const { env, sql, verbinde, sende, server, ruf, alle, a, b } = await aufbau({ UNSLIP_KEY: ALT }); env.DB.roh.exec("UPDATE personen SET unslip=1 WHERE id='a'");
  const kb = await verbinde(b), k1 = await verbinde(a); await sende(k1); const k2 = await verbinde(a);
  assert.deepEqual([(await sende(k1)).st, (await sende(k2)).st], [401, 200]);
  assert.equal((await ruf('DELETE /verbindung', { app: 'unslip' }, a)).st, 200);
  // auch der gemeinsame Schlüssel von früher kommt danach nicht mehr in dieses Konto
  assert.deepEqual([(await sende(k2)).st, (await sende(ALT)).st, (await sende(kb)).st], [401, 401, 200]);
  assert.ok((await alle(a)).docs['log/unslip-x']); assert.equal((await alle(a)).ich.unslip, false);
  const k3 = await verbinde(a); assert.deepEqual([(await server('revoke', { token: k3 })).st, (await server('revoke', { token: 'unbekannt' })).st, (await server('revoke', {})).st], [200, 200, 200]); assert.equal((await sende(k3)).st, 401);
  const k4 = await verbinde(a); await ruf('DELETE /einwilligung', { sicher: 'ja' }, a); assert.equal((await sende(k4)).st, 401);
  assert.deepEqual(sql('SELECT nutzer FROM verbindungen').map(x => x.nutzer), ['b']);
});
test('Der gemeinsame Schlüssel von früher gilt neben den neuen weiter', async () => {
  const { env, verbinde, sende, alle, a, b } = await aufbau({ UNSLIP_KEY: ALT }); env.DB.roh.exec("UPDATE personen SET unslip=1 WHERE id='a'");
  const kb = await verbinde(b); assert.deepEqual([(await sende(ALT)).st, (await sende(kb, { id: 'y', data: einheit })).st], [200, 200]);
  assert.deepEqual([Object.keys((await alle(a)).docs), Object.keys((await alle(b)).docs)], [['log/unslip-x'], ['log/unslip-y']]);
  delete env.UNSLIP_KEY; assert.deepEqual([(await sende(ALT)).st, (await sende('')).st, (await sende(kb)).st], [401, 401, 200]);
});
test('Ausgeschaltet nimmt der Server nichts an, neu verbinden schaltet wieder ein', async () => {
  const { verbinde, sende, ruf, a } = await aufbau(), k = await verbinde(a);
  await ruf('PUT /doc', { path: 'meta/unslip', teil: { an: false } }, a); assert.equal((await sende(k)).st, 423);
  assert.equal((await sende(await verbinde(a))).st, 200);
});
test('Gescheiterte Versuche werden gebremst, gelungene nicht', async () => {
  const { env, code, tausche, a } = await aufbau(); env.BREMSE = { limit: async ({ key }) => ({ success: !key.startsWith('oauth-') }) };
  assert.equal((await tausche('falsch')).st, 429); assert.equal((await tausche(await code(a))).st, 200);
});
