import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { FASSUNG } from '../src/fassung.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';

const O = 'https://test.example', KEY = 'k'.repeat(40), JA = { gesundheit: true, alter: true, fassung: FASSUNG };
async function aufbau() {
  const env = { DB: d1(), UNSLIP_KEY: KEY }, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  const ruf = async (weg, body, s, kopf = {}) => {
    const [method, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }), ...kopf }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env);
    return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
  };
  await ruf('GET /all');
  const rein = async id => { env.DB.roh.prepare('INSERT INTO personen(id, name, start, unslip) VALUES(?,?,?,?)').run(id, 'Test', '-', +(id === 'a')); return anmelden(env, id); };
  return { env, sql, ruf, a: await rein('a'), b: await rein('b') };
}
const eintrag = { path: 'log/eins', data: { kind: 'essen', t: '2026-12-27T10:00:00Z' } };

test('Ohne Einwilligung nimmt der Server keine Gesundheitsdaten an und gibt keine weiter', async () => {
  const { sql, ruf, a } = await aufbau();
  for (const weg of ['PUT /doc', 'POST /mahlzeit', 'POST /ton', 'POST /frei', 'POST /empfehlungen', 'POST /push', 'POST /oauth/antwort']) assert.deepEqual([(await ruf(weg, { ...eintrag, text: 'Pasta', ja: true }, a)).st, (await ruf(weg, { ...eintrag, ja: true }, a)).o.fehler], [403, 'einwilligung'], weg);
  assert.equal((await ruf('POST /unslip', { id: 'x', data: { kind: 'unslip', name: 'Einheit', t: eintrag.data.t } }, null, { authorization: 'Bearer ' + KEY })).st, 423);
  assert.equal(sql('SELECT * FROM eintraege').length, 0);
  const { st, o } = await ruf('GET /all', null, a); assert.deepEqual([st, o.ich.einwilligung], [200, false]); // Lesen und Herunterladen gehen trotzdem
});
test('Es braucht beide Haken und die aktuelle Fassung, danach geht es, aber nur für diese Person', async () => {
  const { env, sql, ruf, a, b } = await aufbau();
  for (const x of [{}, { ...JA, alter: false }, { ...JA, gesundheit: 'ja' }, { ...JA, fassung: FASSUNG - 1 }]) assert.equal((await ruf('POST /einwilligung', x, a)).st, 400);
  assert.equal((await ruf('POST /einwilligung', JA)).st, 401);
  assert.equal((await ruf('POST /einwilligung', JA, a)).st, 200); assert.equal((await ruf('PUT /doc', eintrag, a)).st, 200); assert.equal((await ruf('PUT /doc', eintrag, b)).st, 403);
  assert.equal((await ruf('GET /all', null, a)).o.ich.einwilligung, true); assert.ok(sql('SELECT t FROM einwilligungen')[0].t > 1e12);
  // Ein geänderter Text fragt neu
  env.DB.roh.exec('UPDATE einwilligungen SET fassung=0'); assert.equal((await ruf('PUT /doc', eintrag, a)).st, 403);
});
test('Konto löschen entfernt alles dieser Person aus jeder Tabelle und lässt andere in Ruhe', async () => {
  const { env, sql, ruf, a, b } = await aufbau(), voll = s => sql("SELECT name FROM sqlite_master WHERE type='table'").map(t => t.name).filter(t => JSON.stringify(sql(`SELECT * FROM ${t}`)).includes(s));
  for (const s of [a, b]) { await ruf('POST /einwilligung', JA, s); await ruf('PUT /doc', eintrag, s); }
  for (const n of ['a', 'b']) {
    env.DB.roh.prepare('INSERT INTO codes VALUES(?,?)').run(n, 'x'); // von früher
    env.DB.roh.prepare("INSERT INTO verbindungen VALUES(?,?,'unslip',1)").run('v' + n, n); env.DB.roh.prepare("INSERT INTO freigaben VALUES(?,?,'unslip','z','p',1)").run('f' + n, n);
    env.DB.roh.prepare('INSERT INTO passkeys VALUES(?,?,?,-7)').run('pk' + n, n, 'x'); env.DB.roh.prepare("INSERT INTO wege VALUES('google',?,?,NULL)").run('g' + n, n);
    env.DB.roh.prepare('INSERT INTO verbinden VALUES(?,?,?)').run('z' + n, n, 1); env.DB.roh.prepare('INSERT INTO premium_frei(nutzer) VALUES(?)').run(n); env.DB.roh.prepare('INSERT INTO betreiber VALUES(?)').run(n); env.DB.roh.prepare('INSERT INTO ki_test VALUES(?,1)').run(n); env.DB.roh.prepare("INSERT INTO ki_nutzung VALUES(?,'tipps','2026-12-28',1)").run(n); env.DB.roh.prepare("INSERT INTO kaeufe(id, nutzer, quelle, plan, betrag, stand, t) VALUES(?,?,'mollie','jahr','1.00','aktiv',0)").run('P-' + n, n); env.DB.roh.prepare("INSERT INTO push VALUES(?,?,'s','p','y','z',0,0)").run('https://push.example/' + n, n);
  }
  const alle = ['personen', 'codes', 'eintraege', 'sitzungen', 'passkeys', 'push', 'wege', 'verbinden', 'verbindungen', 'freigaben', 'einwilligungen', 'kaeufe', 'premium_frei', 'betreiber', 'ki_test', 'ki_nutzung'].sort();
  assert.deepEqual(voll('"b"').sort(), alle); // auch neue Tabellen mit nutzer fallen hier auf
  assert.equal((await ruf('POST /konto/loeschen', {}, a)).st, 400);
  const r = await ruf('POST /konto/loeschen', { sicher: 'ja' }, a); assert.deepEqual([r.st, r.s], [200, '']);
  assert.deepEqual(voll('"a"'), []); assert.deepEqual(voll('"b"').sort(), alle);
  assert.equal((await ruf('GET /all', null, a)).st, 401); assert.equal((await ruf('GET /all', null, b)).st, 200);
  // Jede Tabelle, die eine Person nennt, steht auch im Löschen
  const mit = sql("SELECT m.name FROM sqlite_master m, pragma_table_info(m.name) i WHERE m.type='table' AND i.name='nutzer'").map(t => t.name).sort();
  assert.deepEqual(mit, alle.filter(t => t !== 'personen'));
});
test('Die App zeigt die Fassung, die der Server verlangt', () => {
  assert.equal(+readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').match(/FASSUNG = (\d+)/)[1], FASSUNG);
});
test('Die Einwilligung nennt die KI für Mahlzeiten und den Ort, aber keinen Anbieter', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), text = js.match(/^function einwilligung\(\)[\s\S]*?^}/m)[0];
  assert.match(text, /Datenbank in der EU/); assert.match(text, /KI in Europa teilt den Text einer Mahlzeit/); assert.doesNotMatch(text, /Cloudflare|Mistral/);
  // Wer Sprechen oder Empfehlungen schon anhat, erfährt beim neuen Ja, dass es auch dafür gilt
  assert.match(text, /meta\('ki'\)\.frei \|\| meta\('ki'\)\.ton \|\| meta\('ki'\)\.tipps/);
});
test('Das Nötige für das Ja steht ohne Aufklappen da, der volle Text unter „Mehr dazu“', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), text = js.match(/^function einwilligung\(\)[\s\S]*?^}/m)[0];
  const [vorher, rest] = text.split('<details class="mehrdazu">'), [zu, danach] = rest.split('</details>');
  for (const r of [/speichert deine Einträge in der EU/, /Krankheiten, Zyklus und Sex/, /eine KI in Europa/, /schonKi \?[^}]*Aufnahme und Text gehen an dieselbe KI/, /Widerruf jederzeit in den Einstellungen/, /keine Medizin-[^`]*112/]) assert.match(vorher, r);
  for (const r of [/ausdrückliches Ja/, /schonKi \?[^}]*30 Tage/, /Was bis dahin passiert ist, bleibt erlaubt/, /hinweis\(\)/]) assert.match(zu, r);
  for (const r of [/'ja-daten', T`Ich willige ein[^`]*Gesundheit und mein Sexualleben/, /'ja-alter'/, /data-einwilligen disabled/, /rechtliches\(\)/]) assert.match(danach, r);
});
test('Ein neues Ja schützt die Einträge vor einem hängengebliebenen Widerruf, auch wenn es zu einer anderen Fassung gehört', async () => {
  const { env, sql, ruf, a } = await aufbau(), weg = () => ruf('DELETE /eintraege', { sicher: 'ja' }, a);
  await ruf('POST /einwilligung', JA, a); await ruf('PUT /doc', eintrag, a);
  for (const f of [FASSUNG - 1, FASSUNG, FASSUNG + 1]) { env.DB.roh.prepare('UPDATE einwilligungen SET fassung=?').run(f); assert.equal((await weg()).st, 409); assert.equal(sql('SELECT * FROM eintraege').length, 1); }
  await ruf('DELETE /einwilligung', { sicher: 'ja' }, a); assert.equal((await weg()).st, 200); assert.equal(sql('SELECT * FROM eintraege').length, 0);
});
