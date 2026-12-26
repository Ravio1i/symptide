import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

// Kleiner Ersatz für D1 im Speicher, mit den Methoden, die der Server nutzt
function d1() {
  const s = new DatabaseSync(':memory:');
  const satz = (sql, w = []) => ({
    bind: (...x) => satz(sql, x),
    lauf() { const p = s.prepare(sql); return /^\s*SELECT/i.test(sql) ? { results: p.all(...w), meta: {} } : { results: [], meta: { changes: Number(p.run(...w).changes) } }; },
    async all() { return this.lauf(); }, async run() { return this.lauf(); },
    async first(k) { const z = this.lauf().results[0]; return z ? k ? z[k] : z : null; },
  });
  return { roh: s, prepare: sql => satz(sql), async batch(l) { s.exec('BEGIN'); try { const r = l.map(x => x.lauf()); s.exec('COMMIT'); return r; } catch (e) { s.exec('ROLLBACK'); throw e; } } };
}
const O = 'https://test.example', sha = c => createHash('sha256').update(c).digest('base64url');
const env = { DB: d1() }, person = (id, name, code) => env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run(id, name, sha(code));
async function ruf(weg, body, { s, ...kopf } = {}) {
  const [m, p] = weg.split(' ');
  const r = await worker.fetch(new Request(O + '/api' + p, { method: m, headers: { origin: O, ...(s ? { cookie: '__Host-s=' + s } : {}), ...kopf }, body: m === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env);
  return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
}
// Eigene Codes, sonst würde der Startcode beim ersten Mal ersetzt
await ruf('GET /all');
person('erste', 'A', 'AAAA'); person('zweite', 'B', 'BBBB');
for (const [n, c] of [['erste', 'AAAA'], ['zweite', 'BBBB']]) env.DB.roh.prepare('INSERT INTO codes VALUES(?,?)').run(n, sha(c));
const rein = async c => (await ruf('POST /code', { code: c })).s;

test('Ohne Anmeldung und von fremder Herkunft geht nichts', async () => {
  assert.equal((await ruf('GET /all')).st, 401);
  assert.equal((await ruf('POST /code', { code: 'AAAA' }, { origin: 'https://boese.example' })).st, 403);
  assert.equal((await ruf('POST /code', { code: 'ZZZZ' })).st, 401);
  assert.equal((await ruf('POST /code', null)).st, 401);
});
test('Personen sind getrennt, ein altes Fenster schreibt nicht ins falsche Konto', async () => {
  const a = await rein('AAAA'), b = await rein('BBBB');
  await ruf('PUT /doc', { path: 'log/eins', data: { kind: 'essen', t: '2026-12-23T10:00:00Z' } }, { s: a });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
  assert.deepEqual((await ruf('GET /all', null, { s: b })).o.docs, {});
  assert.equal((await ruf('PUT /doc', { path: 'log/zwei', data: { kind: 'essen' } }, { s: b, 'x-ich': 'erste' })).st, 409);
  await ruf('DELETE /doc', { path: 'log/eins' }, { s: b });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
});
test('Einstellungen werden feldweise ergänzt, Einträge nicht', async () => {
  const s = await rein('AAAA'), teil = (path, teil) => ruf('PUT /doc', { path, teil }, { s });
  await teil('meta/zeiten', { bug: { mal: 8 } }); await teil('meta/zeiten', { bug: { halt: 5 }, baer: { mal: 6 } }); await teil('meta/zeiten', { baer: null });
  assert.deepEqual((await ruf('GET /all', null, { s })).o.docs['meta/zeiten'], { bug: { mal: 8, halt: 5 } });
  assert.equal((await teil('log/x', { a: 1 })).st, 400);
});
test('Neuer Code ersetzt den alten, andere Geräte lassen sich abmelden', async () => {
  const a = await rein('AAAA'), b = await rein('AAAA'), f = await rein('BBBB'), { code } = (await ruf('POST /code/neu', {}, { s: a })).o;
  assert.match(code, /^[A-Z2-9]{20}$/);
  assert.equal((await ruf('POST /code', { code: 'AAAA' })).st, 401);
  assert.equal((await ruf('POST /code', { code: code.toLowerCase().match(/.{5}/g).join('-') })).st, 200);
  await ruf('POST /abmelden/andere', {}, { s: a });
  assert.deepEqual([(await ruf('GET /all', null, { s: a })).st, (await ruf('GET /all', null, { s: b })).st, (await ruf('GET /all', null, { s: f })).st], [200, 401, 200]);
});
test('Alles löschen trifft nur die eigene Person und braucht die Bestätigung', async () => {
  const a = env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste'").get().n, s = await rein('BBBB');
  await ruf('PUT /doc', { path: 'log/f', data: { kind: 'essen' } }, { s });
  assert.equal((await ruf('POST /loeschen', {}, { s })).st, 400);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, { s })).st, 200);
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
  assert.deepEqual([env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='zweite'").get().n, env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste'").get().n], [0, a]);
});
test('Wer nicht mehr in personen steht, kommt nicht mehr hinein, auch nicht mit Sitzung oder eigenem Code', async () => {
  person('gast', 'G', 'GGGG');
  const { s, o } = await ruf('POST /code', { code: 'GGGG' });
  assert.deepEqual((await ruf('GET /all', null, { s })).o.ich, { id: 'gast', name: 'G', unslip: false });
  env.DB.roh.exec("DELETE FROM personen WHERE id='gast'");
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
  assert.equal((await ruf('POST /code', { code: o.code })).st, 401);
});
test('Zu viele Anmeldeversuche werden gebremst', async () => {
  env.BREMSE = { limit: async () => ({ success: false }) };
  assert.equal((await ruf('POST /code', { code: 'BBBB' })).st, 429);
  delete env.BREMSE;
});
test('Der Startcode geht genau einmal und wird durch einen eigenen ersetzt', async () => {
  person('dritte', 'C', 'CCCC');
  const a = await ruf('POST /code', { code: 'CCCC' });
  assert.equal(a.st, 200); assert.match(a.o.code, /^[A-Z2-9]{20}$/);
  assert.equal((await ruf('POST /code', { code: 'CCCC' })).st, 401);
  const b = await ruf('POST /code', { code: a.o.code });
  assert.equal(b.st, 200); assert.equal(b.o.code, undefined);
});
test('Mahlzeit: nur angemeldet, nur Belegtes, Ausfall wird gemeldet', async () => {
  assert.equal((await ruf('POST /mahlzeit', { text: 'Pasta mit Pesto' })).st, 401);
  const s = await rein('BBBB'), frag = text => ruf('POST /mahlzeit', { text }, { s });
  assert.equal((await frag('Pasta mit Pesto')).st, 503); // ohne KI
  env.AI = { run: async () => ({ response: '- Pasta\nPesto\n2 Scheiben Brot\nPasta\nDas kann ich nicht.\n-' }) };
  assert.deepEqual((await frag('pasta mit pesto und zwei scheiben brot')).o, { teile: ['Pasta', 'Pesto', '2 Scheiben Brot'] });
  assert.equal((await frag(' ')).st, 400);
  assert.equal((await frag('x'.repeat(501))).st, 400);
  env.AI = { run: async () => { throw new Error('Kontingent'); } };
  assert.equal((await frag('Pasta mit Pesto')).st, 503);
});
test('Empfehlungen: erst nach eigenem Einschalten, ohne Zahlen und Medizinisches', async () => {
  const a = await rein('BBBB'), frag = (zeilen, s = a) => ruf('POST /empfehlungen', { zeilen }, { s });
  let bekam = ''; env.AI = { run: async (_, o) => { bekam = o.messages.at(-1).content; return { response: '1: Mach heute eine Pause.\n1: Doppelt.\n2: Nimm eine Tablette.\n3: Trink 3 Liter.\n9: Gibt es nicht.\nOhne Nummer.' }; } };
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { tipps: true } }, { s: a });
  assert.deepEqual((await frag(['Wut: an 3 Tagen', 'Krämpfe: an 2 Tagen', 'Müdigkeit: an 2 Tagen'])).o, { tipps: [{ zu: 0, text: 'Mach heute eine Pause.' }] });
  assert.equal(bekam, '1: Wut: an 3 Tagen\n2: Krämpfe: an 2 Tagen\n3: Müdigkeit: an 2 Tagen');
  // In der Schwangerschaft gesperrt, danach wieder frei
  await ruf('PUT /doc', { path: 'meta/schwanger', teil: { lauf: { termin: '2027-07-08' } } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  await ruf('PUT /doc', { path: 'meta/schwanger', teil: { lauf: null, vorbei: { '2026-10-01': { ende: '2026-12-25' } } } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 200);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { tipps: false } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  assert.equal((await frag(['a\nb'])).st, 400);
  assert.equal((await frag([])).st, 400);
});
test('Frei sprechen: erst nach eigenem Einschalten, nur Belegtes, nichts Verneintes', async () => {
  const s = await rein('BBBB'), frag = text => ruf('POST /frei', { text }, { s }), sagt = response => { env.AI = { run: async () => ({ response }) }; };
  assert.equal((await ruf('POST /frei', { text: 'Kopfschmerzen' })).st, 401);
  sagt('-');
  assert.equal((await frag('Kopfschmerzen')).st, 403);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, { s });
  assert.deepEqual((await frag('Kopfschmerzen')).o, { eintraege: [] });

  sagt("Körper | Kopfschmerzen | leicht | - | Kopfschmerzen leicht\nEssen | ? | - | - | hab das gesessen\nStimmung | Gut | - | - | mir geht's gut");
  assert.deepEqual((await frag('ich habe Kopfschmerzen leicht und hab das gesessen mir geht’s gut')).o.eintraege, [
    { kind: 'symptom', name: 'Kopfschmerzen', side: 'k', level: 1 }, { kind: 'essen', teile: [] }, { kind: 'stimmung', level: 4 }]);

  // Übersieht das Modell die Mahlzeit ohne Namen, fragt die App trotzdem nach
  sagt("Stimmung | Gut | - | - | mir geht's gut");
  assert.deepEqual((await frag("hab das gesessen mir geht's gut")).o.eintraege, [{ kind: 'stimmung', level: 4 }, { kind: 'essen', teile: [] }]);
  assert.equal((await frag("hab nichts gegessen mir geht's gut")).o.eintraege.length, 1);

  // Der genannte Tag gilt weiter, auch wenn das Modell ihn weglässt
  sagt('Essen | Käsebrot | - | gestern um halb neun | käsebrot\nEssen | Suppe | - | gestern um eins | suppe\nKörper | Krämpfe | - | abends | krämpfe\nKörper | Müdigkeit | - | heute früh | müde');
  assert.deepEqual((await frag('gestern um halb neun käsebrot und um eins suppe abends krämpfe und heute früh müde')).o.eintraege.map(x => x.wann), ['gestern um halb neun', 'gestern um eins', 'gestern abends', 'heute früh']);

  // Erfundenes: Stärke, Zeit, Dosis, Lebensmittel und Zitat ohne Beleg im Text
  sagt(['Körper | Müdigkeit | stark | gestern | bin müde', 'Körper | Kopfschmerzen | - | - | kopfschmerzen', 'Körper | Fieber | - | - | bin müde', 'Gefühl | Traurig | - | - | sehr traurig',
    'Medikament | Buscopan | 2 | vor zwei stunden | zwei buscopan', 'Medikament | Buscopan | 400 mg | - | buscopan', 'Medikament | Aspirin | - | - | buscopan', 'Essen | Apfel, Banane | - | - | apfel', 'Verdauung | normal | - | - | klo normal', 'Hier ein Gedicht.'].join('\n'));
  assert.deepEqual((await frag('keine kopfschmerzen aber bin müde vor zwei stunden zwei buscopan und ein apfel klo normal')).o.eintraege, [
    { kind: 'symptom', name: 'Müdigkeit', side: 'k' }, { kind: 'med', name: 'Buscopan', dose: '2', wann: 'vor zwei stunden' }, { kind: 'med', name: 'Buscopan' }, { kind: 'essen', teile: ['Apfel'] }, { kind: 'stuhl', worte: 'klo normal' }]);

  assert.equal((await frag('x'.repeat(1501))).st, 400);
  env.AI = { run: async () => { throw new Error('Kontingent'); } };
  assert.equal((await frag('Kopfschmerzen')).st, 503);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: false } }, { s });
  assert.equal((await frag('Kopfschmerzen')).st, 403);
});
test('Unslip: Schlüssel schreibt nur eigene Einträge einer Person', async () => {
  const s = await rein('BBBB'), key = 'k'.repeat(43), sende = (body, k = key, origin = '') => ruf('POST /unslip', body, { authorization: 'Bearer ' + k, origin });
  const alle = async () => (await ruf('GET /all', null, { s })).o.docs, t = '2026-12-25T10:00:00.000Z', einheit = { kind: 'unslip', name: 'Einheit Beweglich', t, tags: ['etwa 12 Min.'] };
  assert.equal((await sende({ id: 'a', data: einheit })).st, 401); // ohne Secret ist der Zugang zu
  env.UNSLIP_KEY = key;
  assert.equal((await sende({ id: 'a', data: einheit })).st, 401); // noch niemand dafür freigegeben
  env.DB.roh.exec("UPDATE personen SET unslip=1 WHERE id='zweite'");
  for (const k of ['', 'falsch', key + 'x']) assert.equal((await sende({ id: 'a', data: einheit }, k)).st, 401);
  assert.equal((await sende({ id: 'a', data: { ...einheit, boese: 1 } })).st, 200);
  assert.deepEqual((await alle())['log/unslip-a'], einheit);
  // Spätere Änderung: ein Eintrag bleibt ein Eintrag, die eigene Notiz bleibt stehen
  await ruf('PUT /doc', { path: 'log/unslip-a', data: { ...einheit, note: 'meine' } }, { s });
  await sende({ id: 'a', data: { ...einheit, tags: ['danach besser'] } });
  assert.deepEqual((await alle())['log/unslip-a'], { ...einheit, tags: ['danach besser'], note: 'meine' });
  await sende({ id: 'b', data: { kind: 'symptom', name: 'Rückenschmerzen', level: 2, t } });
  assert.deepEqual((await alle())['log/unslip-b'], { kind: 'symptom', side: 'k', name: 'Rückenschmerzen', level: 2, t });
  for (const b of [{ id: '../x', data: einheit }, { id: 'c', data: { ...einheit, kind: 'med' } }, { id: 'c', data: { ...einheit, t: 'x' } }, { id: 'c', data: { ...einheit, tags: [1] } }, { id: 'c', data: { ...einheit, kind: 'symptom', level: 4 } }, { id: 'c' }, null]) assert.equal((await sende(b)).st, 400);
  await ruf('PUT /doc', { path: 'log/eigener', data: { kind: 'med', name: 'X', t } }, { s });
  // Ausgeschaltet nimmt der Server nichts an, Löschen geht weiter
  const schalte = an => ruf('PUT /doc', { path: 'meta/unslip', teil: { an } }, { s });
  await schalte(false); assert.equal((await sende({ id: 'd', data: einheit })).st, 423); assert.ok(!(await alle())['log/unslip-d']);
  await schalte(true); assert.equal((await sende({ id: 'd', data: einheit })).st, 200); await schalte(false); assert.equal((await sende({ id: 'd', data: null })).st, 200); assert.ok(!(await alle())['log/unslip-d']);
  assert.equal((await ruf('GET /all', null, { s })).o.ich.unslip, true);
  await sende({ id: 'b', data: null }); await sende({ id: 'eigener', data: null });
  assert.ok((await alle())['log/eigener'] && !(await alle())['log/unslip-b']);
  assert.equal(env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste' AND path LIKE 'log/unslip-%'").get().n, 0);
  assert.equal((await ruf('GET /all', null, { authorization: 'Bearer ' + key })).st, 401); // lesen geht damit nicht
});
