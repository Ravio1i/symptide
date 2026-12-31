import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG } from '../src/fassung.js';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { NEU_JE_IP_TAG, JE_ADRESSE_STUNDE } from '../src/anmeldung.js';
import { leereLager } from '../src/oidc.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';

const O = 'https://test.example', b64 = p => Buffer.from(p).toString('base64url'), te = new TextEncoder();
const rsa = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const paar = await rsa(), fremd = await rsa(), jwk = { ...await crypto.subtle.exportKey('jwk', paar.publicKey), kid: 'k1' };
const p8 = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const apfel = Buffer.from(await crypto.subtle.exportKey('pkcs8', p8.privateKey)).toString('base64');
const AUD = { google: 'g-client', apple: 'a-client' }, ISS = { google: 'https://accounts.google.com', apple: 'https://appleid.apple.com' };
const MAIL = 'test@example.com', ANDERE = 'andere@example.com';

async function aufbau({ offen = true } = {}) {
  leereLager();
  const mails = [], z = { token: null, tausch: null, mailOk: true };
  const env = { DB: d1(), AUTH_SECRET: 'x'.repeat(40), SCW_SECRET_KEY: 's', SCW_PROJECT_ID: 'p', MAIL_FROM: 'code@example.com', ...(offen && { KONTEN_OFFEN: '1' }),
    GOOGLE_CLIENT_ID: AUD.google, GOOGLE_CLIENT_SECRET: 'g', APPLE_SERVICES_ID: AUD.apple, APPLE_TEAM_ID: 'T', APPLE_KEY_ID: 'K', APPLE_PRIVATE_KEY: apfel,
    HOLE: async (u, o) => {
      if (u.includes('scaleway')) { mails.push(JSON.parse(o.body)); return new Response('{}', { status: z.mailOk ? 200 : 500 }); }
      if (!o) return Response.json({ keys: [jwk] });
      z.tausch = Object.fromEntries(o.body); return Response.json({ id_token: z.token });
    } };
  const frage = (weg, { s, o, w, ip = '1', ...kopf } = {}, body) => { const [method, p] = weg.split(' '); return worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, 'cf-connecting-ip': ip, cookie: [s && '__Host-s=' + s, o && '__Host-o=' + o, w && '__Host-w=' + w].filter(Boolean).join('; '), ...kopf }, body }), env); };
  const keks = (r, n) => r.headers.getSetCookie().map(k => k.match(new RegExp(`^__Host-${n}=([\\w-]*)`))?.[1]).find(x => x !== undefined);
  const ruf = async (weg, body, k) => { const r = await frage(weg, k, weg.startsWith('GET') ? undefined : JSON.stringify(body ?? {})); return { st: r.status, o: await r.json(), s: keks(r, 's'), z: keks(r, 'o'), w: keks(r, 'w') }; };
  const code = async (email, k) => { const r = await ruf('POST /auth/email/start', { email }, k); return { st: r.st, challenge: r.o.challenge, code: mails.at(-1)?.subject.match(/\d{6}/)[0] }; };
  const perMail = async (email, k) => ruf('POST /auth/email/verify', await code(email, k), k);
  // Geht den ganzen Weg über den Anbieter. inhalt überschreibt Felder des ID-Tokens, s ist eine Sitzung, die nur verbinden will
  async function ueber(name, inhalt = {}, { s, key = paar.privateKey, keksWeg = false, ...k } = {}) {
    let ziel, o;
    if (s) { const r = await ruf('POST /wege/verbinden', { anbieter: name }, { s }); ziel = new URL(r.o.url); o = r.z; }
    else { const r = await frage(`GET /auth/${name}/start`); ziel = new URL(r.headers.get('location')); o = keks(r, 'o'); }
    const state = ziel.searchParams.get('state'), t = [{ alg: 'RS256', kid: 'k1' }, { iss: ISS[name], aud: AUD[name], sub: name + '-1', exp: Date.now() / 1000 + 600, nonce: ziel.searchParams.get('nonce'), email: MAIL, email_verified: true, ...inhalt }].map(x => b64(JSON.stringify(x))).join('.');
    z.token = t + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, te.encode(t)));
    const zurueck = new URLSearchParams({ code: 'c0de', state }), mit = { ...k, ...(!keksWeg && { o }) };
    // Beim Rückruf von Apple fehlt der Keks der Sitzung, und die Herkunft ist fremd
    const r = name === 'apple' ? await frage('POST /auth/apple/callback', { ...mit, origin: ISS.apple }, zurueck) : await frage('GET /auth/google/callback?' + zurueck, mit);
    return { st: r.status, ort: r.headers.get('location'), s: keks(r, 's'), w: keks(r, 'w'), ziel };
  }
  const wer = async s => (await ruf('GET /ich', null, { s })).o.ich, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  await ruf('GET /all');
  // Jemand von früher: von Hand angelegt, noch angemeldet, ohne einen verbundenen Weg
  const alt = async () => { env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run('alt', 'Test', '-'); return anmelden(env, 'alt'); };
  return { env, z, mails, ruf, code, perMail, ueber, wer, sql, alt };
}

test('Code per Mail: neues Konto, danach dasselbe, Betreff ohne den Namen der App', async () => {
  const { mails, perMail, wer, sql } = await aufbau();
  const a = await perMail(MAIL), b = await perMail('  TEST@example.com ');
  assert.deepEqual([a.st, b.st], [200, 200]); assert.equal(await wer(a.s), await wer(b.s)); assert.equal(sql('SELECT * FROM personen').length, 1);
  assert.match(mails[0].subject, /^Dein Code: \d{6}$/); assert.deepEqual(mails[0].to, [{ email: MAIL }]);
});
test('Code per Mail: als Text und gestaltet, auf Deutsch und Englisch, ohne etwas nachzuladen', async () => {
  const { mails, ruf } = await aufbau();
  for (const [sprache, anfang, frist] of [['de', 'Dein Code zum Anmelden bei Symptide:', 'Er gilt 10 Minuten.'], ['en', 'Your code to sign in to Symptide:', 'It is valid for 10 minutes.']]) {
    assert.equal((await ruf('POST /auth/email/start', { email: MAIL, sprache })).st, 200);
    const { subject, text, html } = mails.at(-1), code = subject.match(/\d{6}$/)[0];
    assert.ok(text.startsWith(`${anfang} ${code}\n\n${frist}`), text); assert.ok(!text.includes('<'));
    assert.ok(html.includes(`<html lang="${sprache}">`)); for (const x of [anfang, frist]) assert.ok(html.includes(x), x);
    assert.equal(html.split(`>${code}<`).length, 2); // ein Stück Text, so lässt er sich kopieren
    // Kein Zählpixel, kein Link, keine fremde Schrift, und die Adresse steht nur im Umschlag
    assert.doesNotMatch(html, /https?:|\/\/|url\(|src=|href=|<(img|link|script|style|a)\b/i); assert.ok(!html.includes(MAIL));
  }
});
test('Nach Google oder Apple bekommt das Gerät die Adresse genau einmal, für die Anzeige „Angemeldet als“', async () => {
  const { env, ueber, ruf, perMail, sql } = await aufbau();
  for (const name of ['google', 'apple']) {
    const a = await ueber(name, { email: 'tést@example.com' }), r = await ruf('GET /ich', null, a);
    assert.equal(r.o.mail, 'tést@example.com'); assert.equal(r.w, ''); // gelesen heißt gelöscht
    assert.equal('mail' in (await ruf('GET /ich', null, { s: a.s })).o, false);
  }
  // Eine unbestätigte Adresse, ein kaputter Keks und eine alte Anmeldung zeigen nichts
  const u = await ueber('google', { sub: 'google-2', email: ANDERE, email_verified: false }); assert.equal(u.w, ''); assert.ok(u.s);
  assert.equal('mail' in (await ruf('GET /ich', null, { s: u.s, w: '_' })).o, false);
  const b = await ueber('google'); env.DB.roh.prepare('UPDATE sitzungen SET bis=bis-61000').run(); assert.equal('mail' in (await ruf('GET /ich', null, b)).o, false);
  // Wer nur einen Weg verbindet, und wer per Mail kommt, bekommt keinen solchen Keks
  const c = await perMail(ANDERE); assert.equal(c.w, undefined); assert.equal((await ueber('google', { sub: 'google-3', email: 'neu@example.com' }, { s: c.s })).w, undefined);
  assert.ok(sql('SELECT * FROM wege').length); assert.doesNotMatch(JSON.stringify(sql('SELECT * FROM wege')), /example/);
});
test('Adresse und Kennung stehen nirgends im Klartext in der Datenbank', async () => {
  const { perMail, ueber, code, sql } = await aufbau();
  await perMail(MAIL); await ueber('google'); await ueber('apple', { email: ANDERE }); await code(MAIL);
  const alles = sql("SELECT name FROM sqlite_master WHERE type='table'").map(t => JSON.stringify(sql(`SELECT * FROM ${t.name}`))).join();
  assert.doesNotMatch(alles, /example\.com|google-1|apple-1/); assert.match(alles, /google/);
});
test('Ein Code gilt einmal, zehn Minuten und fünf Versuche', async () => {
  const { env, ruf, code } = await aufbau(), pruefe = x => ruf('POST /auth/email/verify', x);
  const a = await code(MAIL), falsch = { ...a, code: a.code === '000000' ? '000001' : '000000' };
  for (let i = 0; i < 5; i++) assert.equal((await pruefe(falsch)).st, 401);
  assert.equal((await pruefe(a)).st, 401);
  const b = await code(MAIL); assert.equal((await pruefe(b)).st, 200); assert.equal((await pruefe(b)).st, 401);
  const c = await code(MAIL); env.DB.roh.exec('UPDATE mailcodes SET bis=1'); assert.equal((await pruefe(c)).st, 401);
});
test('Grenzen: Mails je Adresse und neue Konten je Anschluss', async () => {
  const { code, perMail, sql } = await aufbau();
  for (let i = 0; i < JE_ADRESSE_STUNDE; i++) assert.equal((await code(MAIL, { ip: 'a' + i })).st, 200);
  assert.equal((await code(MAIL, { ip: 'z' })).st, 429);
  for (let i = 0; i < NEU_JE_IP_TAG; i++) assert.equal((await perMail(`t${i}@example.com`, { ip: 'b' })).st, 200);
  assert.equal((await perMail('zuviel@example.com', { ip: 'b' })).st, 429); assert.equal(sql('SELECT * FROM personen').length, NEU_JE_IP_TAG);
});
test('Mailversand gescheitert oder nicht eingerichtet: klare Antwort, kein Code bleibt liegen', async () => {
  const { env, z, ruf, code, sql } = await aufbau();
  z.mailOk = false; assert.equal((await code(MAIL)).st, 503); assert.equal(sql('SELECT * FROM mailcodes').length, 0);
  assert.equal((await ruf('POST /auth/email/start', { email: 'keine' })).st, 400);
  assert.deepEqual((await ruf('GET /auth/providers')).o, { email: true, google: true, apple: true });
  delete env.AUTH_SECRET; assert.deepEqual((await ruf('GET /auth/providers')).o, { email: false, google: false, apple: false }); assert.equal((await code(MAIL)).st, 503);
});
test('Google und Apple: anmelden, gefragt wird nur nach der Adresse', async () => {
  const { z, ueber, wer, sql } = await aufbau(), g = await ueber('google'), a = await ueber('apple');
  assert.deepEqual([g.st, g.ort, a.st, a.ort], [302, '/?login=ok', 302, '/?login=ok']);
  assert.deepEqual([g.ziel.searchParams.get('scope'), a.ziel.searchParams.get('scope')], ['openid email', 'email']);
  assert.equal(g.ziel.searchParams.get('redirect_uri'), O + '/api/auth/google/callback');
  assert.equal(z.tausch.client_secret.split('.').length, 3); // Apple bekommt ein signiertes Token
  assert.equal(await wer(g.s), await wer(a.s)); assert.equal(sql('SELECT * FROM personen').length, 1);
});
test('Dieselbe bestätigte Adresse führt immer zum selben Konto, eine unbestätigte nie', async () => {
  const { perMail, ueber, wer } = await aufbau(), g = await ueber('google'), m = await perMail(MAIL);
  assert.equal(await wer(g.s), await wer(m.s));
  const u = await ueber('apple', { email_verified: false }); assert.notEqual(await wer(u.s), await wer(m.s));
  // Die Kennung zählt zuerst: Eine neue Adresse bei Google ändert nichts am Konto
  assert.equal(await wer((await ueber('google', { email: ANDERE })).s), await wer(g.s));
});
test('Egal in welcher Reihenfolge: Mail, Google und Apple mit derselben Adresse ergeben ein Konto', async () => {
  for (const folge of [['email', 'google', 'apple'], ['email', 'apple', 'google'], ['google', 'email', 'apple'], ['google', 'apple', 'email'], ['apple', 'email', 'google'], ['apple', 'google', 'email']]) {
    const { perMail, ueber, wer, sql } = await aufbau(), konten = new Set();
    for (const n of folge) konten.add(await wer((n === 'email' ? await perMail(MAIL) : await ueber(n)).s));
    assert.deepEqual([konten.size, sql('SELECT * FROM personen').length, sql('SELECT * FROM wege').length], [1, 1, 3], folge.join());
  }
});
test('Gefälschte oder fremde Antworten melden nicht an', async () => {
  const { ueber, sql } = await aufbau();
  for (const [inhalt, k] of [[{}, { key: fremd.privateKey }], [{ aud: 'andere' }], [{ iss: 'https://boese.example' }], [{ nonce: 'x' }], [{ exp: 1 }], [{ sub: '' }], [{}, { keksWeg: true }]]) {
    const r = await ueber('google', inhalt, k); assert.deepEqual([r.ort, r.s], ['/?login=fehler', undefined]);
  }
  assert.equal(sql('SELECT * FROM personen').length, 0);
});
test('Solange Konten geschlossen sind, kommt nur hinein, wer schon eines hat', async () => {
  const { alt, perMail, ueber, wer, sql, ruf } = await aufbau({ offen: false }), s = await alt();
  assert.equal((await ruf('GET /auth/providers')).o.kontenZu, true); // die App sagt es schon vor dem Versuch
  assert.equal((await perMail(MAIL)).st, 403); assert.equal((await ueber('google')).ort, '/?login=kein-konto');
  assert.equal((await ueber('google', {}, { s })).ort, '/?login=verbunden');
  // Verbunden ist Google, damit gehört auch der Code an dieselbe Adresse zum Konto
  assert.equal(await wer((await ueber('google')).s), 'alt'); assert.equal(await wer((await perMail(MAIL)).s), 'alt'); assert.equal(sql('SELECT * FROM personen').length, 1);
});
test('Verbinden: Apple ohne Sitzungskeks, Vergebenes bleibt beim anderen Konto, je Anbieter eines', async () => {
  const { alt, ruf, code, perMail, ueber } = await aufbau(), s = await alt(), b = await perMail(ANDERE);
  assert.equal((await ueber('apple', {}, { s })).ort, '/?login=verbunden');
  assert.equal((await ueber('google', { email: ANDERE }, { s })).ort, '/?login=vergeben');
  assert.equal((await ueber('apple', { sub: 'apple-2' }, { s })).ort, '/?login=schon-da');
  assert.equal((await ruf('POST /wege/email', await code(ANDERE), { s })).o.fehler, 'vergeben');
  assert.deepEqual((await ruf('POST /wege/email', await code(MAIL), { s })).o, { wege: ['apple', 'email'] });
  assert.deepEqual((await ruf('GET /wege', null, { s: b.s })).o, { wege: ['email'] });
  assert.equal((await ruf('POST /wege/verbinden', { anbieter: 'constructor' }, { s })).st, 404); assert.equal((await ruf('GET /wege')).st, 401);
});
test('Der letzte Weg lässt sich nicht trennen', async () => {
  const { alt, ruf, ueber, perMail } = await aufbau(), s = await alt(), weg = anbieter => ruf('DELETE /wege', { anbieter }, { s });
  await ueber('google', {}, { s }); assert.deepEqual([(await weg('google')).st, (await weg('google')).o.fehler], [409, 'letzter']);
  await ueber('apple', {}, { s }); assert.deepEqual((await weg('google')).o, { wege: ['apple'] }); assert.equal((await weg('apple')).st, 409);
  const neu = await perMail(ANDERE); assert.equal((await ruf('DELETE /wege', { anbieter: 'email' }, { s: neu.s })).o.fehler, 'letzter');
});
test('Wer noch keinen Weg verbunden hat, erfährt es, aber nur, wenn es hier welche gibt', async () => {
  const { env, alt, ruf, ueber } = await aufbau({ offen: false }), s = await alt(), ohne = async () => (await ruf('GET /all', null, { s })).o.ich.ohneWeg;
  assert.equal(await ohne(), true); await ueber('google', {}, { s }); assert.equal(await ohne(), undefined);
  env.DB.roh.exec('DELETE FROM wege'); delete env.AUTH_SECRET; assert.equal(await ohne(), undefined);
});
test('Alle Einträge löschen sperrt niemanden aus, der noch keinen Weg verbunden hat', async () => {
  const { alt, ruf, ueber, sql } = await aufbau({ offen: false }), s = await alt(), alles = () => ruf('POST /loeschen', { sicher: 'ja' }, { s });
  await ruf('POST /einwilligung', { gesundheit: true, alter: true, fassung: FASSUNG }, { s }); assert.equal((await ruf('PUT /doc', { path: 'log/a', data: { kind: 'essen' } }, { s })).st, 200);
  const r = await alles(); assert.deepEqual([r.st, r.o.bleibt, r.s, sql('SELECT * FROM eintraege').length], [200, true, undefined, 0]);
  assert.equal((await ruf('GET /all', null, { s })).st, 200);
  await ueber('google', {}, { s }); const r2 = await alles(); assert.deepEqual([r2.o.bleibt, r2.s], [undefined, '']);
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
});
test('Wer aus personen gelöscht ist, kommt auch über verbundene Wege nicht mehr hinein', async () => {
  const { env, alt, ueber } = await aufbau({ offen: false }), s = await alt();
  await ueber('google', {}, { s }); env.DB.roh.exec("DELETE FROM personen WHERE id='alt'");
  assert.equal((await ueber('google')).ort, '/?login=kein-konto');
});
test('Die Sperre öffnet nur nach einer gerade erst geprüften Anmeldung', async () => {
  const { env, ruf, perMail } = await aufbau(), { s } = await perMail(MAIL), eben = async () => (await ruf('GET /ich', null, { s, 'x-ich': 'jemand-anderes' })).o.eben;
  assert.equal(await eben(), true); env.DB.roh.exec('UPDATE sitzungen SET bis=bis-120000'); assert.equal(await eben(), false);
});
test('Wer für den Code zur Mail wechselt, findet beim Zurückkommen das Feld noch vor', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /await db\.start\(abgemeldet\)/); // läuft bei jedem 401 des Abgleichs, auch nach einem Tabwechsel
  const quelle = js.match(/const abgemeldet = (\(\) => \{.*\});/)[1];
  const neuGezeichnet = (da, steht) => { let n = 0; new Function('S', '$', 'tuer', `(${quelle})()`)({ da }, wahl => wahl.split(', ').includes(steht), () => { n++; }); return n === 1; };
  assert.equal(neuGezeichnet(false, '.tor form'), false, 'die Tür steht schon da');
  assert.equal(neuGezeichnet(false, '[data-lokalstart]'), false, 'Start ohne Konto steht da');
  assert.equal(neuGezeichnet(false, ''), true, 'nach „Kein Netz“ kommt die Tür');
  assert.equal(neuGezeichnet(true, ''), true, 'unterwegs abgemeldet kommt die Tür');
});
