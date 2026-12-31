import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { FASSUNG } from '../src/fassung.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';

// Echter Speicher der App (public/store.js) gegen den echten Server, ohne Browser. Ein Gerät ist ein localStorage mit eigenem Keks
const O = 'https://test.example', quelle = readFileSync(new URL('../public/store.js', import.meta.url), 'utf8');
const essen = n => ({ kind: 'essen', name: 'Test ' + n, t: new Date(Date.UTC(2026, 0, 1) + n * 6e4).toISOString() });
const gleich = (a, b, text) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, text); // Objekte aus vm haben einen anderen Prototyp
async function welt() {
  const env = { DB: d1() }, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  await worker.fetch(new Request(O + '/api/all'), env);
  for (const id of ['a', 'b']) env.DB.roh.prepare('INSERT INTO personen VALUES(?,?,?,0)').run(id, 'Test', '-');
  function geraet() {
    const g = { ls: new Map(), keks: '', rufe: [], stoere: null };
    g.oeffne = () => {
      const platz = { getItem: k => g.ls.get(k) ?? null, setItem(k, v) { if (g.voll) throw new Error('voll'); g.ls.set(k, String(v)); }, removeItem: k => { g.ls.delete(k); } };
      const localStorage = new Proxy(platz, { ownKeys: () => [...g.ls.keys()], getOwnPropertyDescriptor: (_, k) => g.ls.has(k) ? { value: g.ls.get(k), enumerable: true, configurable: true } : undefined });
      const w = { localStorage, navigator: {}, document: { addEventListener() {}, hidden: false }, addEventListener() {}, location: { reload() {} }, btoa, atob, AbortSignal: { timeout: () => undefined }, setTimeout: (f, ms) => { const u = setTimeout(f, ms); u.unref(); return u; }, clearTimeout, structuredClone,
        fetch: async (weg, o) => {
          const nr = g.rufe.push(o.method + ' ' + weg.slice(4)), st = g.stoere?.(nr, o.method + ' ' + weg.slice(4)); if (st === 'hin') throw new TypeError('kein Netz');
          const r = await worker.fetch(new Request(O + weg, { method: o.method, headers: { ...o.headers, origin: O, cookie: '__Host-s=' + g.keks + (g.wer ? '; __Host-w=' + g.wer : '') }, body: o.body }), env);
          if (st === 'zurueck') throw new TypeError('kein Netz');
          const k = r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/); if (k) g.keks = k[1]; return r;
        } };
      w.window = w; vm.runInNewContext(quelle, w); return g.db = w.Konto;
    };
    // Wie nach der Rückkehr von Google oder Apple: Der Keks ist da, dann übernimmt die App die Person
    g.melde = async id => { g.keks = await anmelden(env, id); await g.db.zurueck(); };
    g.rein = async id => { await g.melde(id); await g.db.sync(); };
    g.namen = () => Array.from(g.db.sammlung('log'), x => x.name).sort();
    g.oeffne(); return g;
  }
  return { env, sql, geraet, server: () => sql('SELECT path FROM eintraege ORDER BY path').map(x => x.path) };
}
const ruhe = async g => { for (let i = 0; i < 50 && g.db.offen(); i++) await g.db.sync(); await g.db.sync(); };

test('Ohne Konto geht nichts an den Server, und alles übersteht das Schließen', async () => {
  const { geraet } = await welt(), g = geraet();
  g.db.ohneKonto(); assert.equal(await g.db.start(() => assert.fail('abgemeldet')), true);
  for (let i = 0; i < 4; i++) g.db.setze('log/x' + i, essen(i));
  g.db.setze('log/x1', essen(9)); g.db.loesche('log/x2'); g.db.ergaenze('meta/ki', { a: 1, b: { c: 1 } }); g.db.ergaenze('meta/ki', { a: null, b: { d: 2 } }); await g.db.sync();
  g.oeffne(); assert.equal(await g.db.start(() => assert.fail('abgemeldet')), true); await g.db.sync();
  assert.deepEqual(g.namen(), ['Test 0', 'Test 3', 'Test 9']); gleich(g.db.sammlung('meta'), [{ id: 'ki', b: { c: 1, d: 2 } }]);
  gleich((await g.db.sicherung()).docs['log/x1'], essen(9));
  assert.deepEqual([g.rufe, g.db.offen(), g.db.lokal()], [[], 0, true]);
  assert.equal([...g.ls.keys()].filter(k => k.startsWith('tide-w-')).length, 5); // je Stelle eine Änderung
  // Voller Speicher wird gemeldet und nimmt nichts mit
  g.voll = true; g.db.setze('log/x7', essen(7)); assert.equal(g.db.voll(), true); g.voll = false; g.oeffne(); assert.equal(g.namen().length, 3);
});
test('Anmelden allein überträgt nichts, erst die Einwilligung. Was der Server schon hat, bleibt', async () => {
  const { geraet, server } = await welt(), a = geraet(), b = geraet();
  await b.rein('a'); await b.db.einwilligen(FASSUNG); b.db.setze('log/b', essen(1)); await ruhe(b);
  a.db.ohneKonto(); a.db.setze('log/a', essen(2)); await a.rein('a'); await a.db.sync();
  assert.deepEqual(server(), ['log/b']); assert.deepEqual(a.namen(), ['Test 2']);
  await a.db.einwilligen(FASSUNG); await ruhe(a);
  assert.deepEqual([server(), a.namen(), a.db.lokal()], [['log/a', 'log/b'], ['Test 1', 'Test 2'], false]);
});
test('Lokal angemeldet bleibt angemeldet: Konto und spätere Einträge sind nach dem Neuladen noch da, der Server bekommt nichts', async () => {
  const { geraet, server } = await welt(), a = geraet();
  a.db.ohneKonto(); a.db.setze('log/1', essen(1)); await a.melde('a'); a.db.setze('log/2', essen(2)); await a.db.sync();
  a.oeffne(); await a.db.start(() => assert.fail('abgemeldet')); await a.db.sync();
  assert.deepEqual([a.db.ich().id, a.db.lokal(), a.namen(), server()], ['a', true, ['Test 1', 'Test 2'], []]);
});
test('Auch die Anmeldung mit Passkey setzt sofort das Konto', () => {
  const drin = quelle.match(/const drin = async r => \{[\s\S]*?return anders; \};/)[0];
  assert.match(drin, /ich \?\?= \{ id: r\.ich \}; merke\(ICH, ich\);/); assert.match(quelle, /return drin\(await ruf\('POST', '\/login'/);
});
test('Ausschalten holt alles auf das Gerät und leert den Server, andere Geräte behalten ihren Stand', async () => {
  const { env, sql, geraet, server } = await welt(), a = geraet(), b = geraet(), viele = 5100;
  await a.rein('a'); await a.db.einwilligen(FASSUNG);
  const rein = env.DB.roh.prepare("INSERT INTO eintraege VALUES('a',?,?,?)"); for (let i = 0; i < viele; i++) rein.run('log/v' + i, JSON.stringify(essen(i)), essen(i).t);
  env.DB.roh.prepare("INSERT INTO eintraege VALUES('b','log/fremd','{}',NULL)").run();
  await a.db.sync(); assert.equal(a.namen().length, 5000); await b.rein('a');
  await a.db.nurLokal(); assert.deepEqual([server(), a.namen().length, sql('SELECT * FROM einwilligungen').length], [['log/fremd'], viele, 0]);
  a.oeffne(); await a.db.start(() => {}); assert.equal(a.namen().length, viele);
  // Das andere Gerät merkt es, verliert nichts und schickt danach nichts mehr
  await b.db.sync(); assert.deepEqual([b.db.lokal(), b.namen().length], [true, 5000]);
  b.db.setze('log/neu', essen(9000)); const n = b.rufe.length; b.oeffne(); await b.db.start(() => {}); await b.db.sync(); assert.deepEqual([b.rufe.length, b.namen().length], [n, 5001]);
  // Wieder einschalten: alles zurück auf den Server, samt dem, was inzwischen gelöscht oder neu ist
  a.db.loesche('log/v0'); await a.db.einwilligen(FASSUNG); await ruhe(a); assert.equal(server().length, viele); assert.ok(!server().includes('log/v0'));
  assert.equal(b.db.lokal(), true); await b.db.einwilligen(FASSUNG); await ruhe(b); assert.ok(server().includes('log/neu'));
});
test('Bricht das Umschalten an irgendeiner Stelle ab, fehlt danach nichts', async () => {
  const soll = ['Test 1', 'Test 2', 'Test 3'];
  for (const art of ['hin', 'zurueck']) for (const richtung of ['aus', 'an']) for (let stelle = 1; stelle <= 7; stelle++) {
    const { geraet, server } = await welt(), a = geraet(), text = `${richtung}, Aufruf ${stelle}, ${art}`;
    await a.rein('a'); await a.db.einwilligen(FASSUNG); a.db.setze('log/1', essen(1)); a.db.setze('log/2', essen(2)); await ruhe(a);
    if (richtung === 'an') { await a.db.nurLokal(); a.db.setze('log/3', essen(3)); } else { a.db.setze('log/3', essen(3)); }
    const ab = a.rufe.length; a.stoere = nr => nr >= ab + stelle && art; // ab hier ist das Netz weg
    await (richtung === 'aus' ? a.db.nurLokal() : a.db.einwilligen(FASSUNG)).catch(() => {});
    a.oeffne(); assert.deepEqual(a.namen(), soll, text + ', ohne Netz');
    a.stoere = null; a.oeffne(); await a.db.start(() => assert.fail(text)); await ruhe(a); assert.deepEqual(a.namen(), soll, text);
    if (a.db.lokal() && richtung === 'aus') assert.deepEqual(server(), [], text); // Aufgeschobenes Löschen wird nachgeholt
    // Ein zweiter Versuch bringt es zu Ende
    await (richtung === 'aus' ? a.db.nurLokal() : a.db.einwilligen(FASSUNG)); await ruhe(a);
    assert.deepEqual([a.namen(), server()], [soll, richtung === 'aus' ? [] : ['log/1', 'log/2', 'log/3']], text);
  }
});
test('Alles löschen ohne verbundenen Weg: Das Gerät bleibt angemeldet und lädt das leere Konto', async () => {
  const { geraet, server } = await welt(), a = geraet();
  await a.rein('a'); await a.db.einwilligen(FASSUNG); a.db.setze('log/1', essen(1)); await ruhe(a);
  assert.equal(await a.db.allesLoeschen(), true); assert.equal(await a.db.start(() => {}), true);
  assert.deepEqual([a.namen(), a.db.ich().id, server()], [[], 'a', []]);
});
test('Lokale Einträge überstehen Abmelden und eine fremde Anmeldung', async () => {
  const { geraet, server } = await welt(), a = geraet();
  await a.rein('a'); await a.db.einwilligen(FASSUNG); a.db.setze('log/1', essen(1)); await ruhe(a); await a.db.nurLokal(); a.db.setze('log/2', essen(2));
  await assert.rejects(a.melde('b'), /fremd/); assert.deepEqual([a.namen(), a.db.ich().id, a.keks], [['Test 1', 'Test 2'], 'a', '']);
  await a.rein('a'); await a.db.abmelden(); a.oeffne(); assert.deepEqual([a.namen(), a.db.ich().id, a.db.lokal()], [['Test 1', 'Test 2'], undefined, true]);
  await a.db.allesLoeschen(); a.oeffne(); assert.deepEqual([a.namen(), a.db.lokal(), a.ls.size, server()], [[], false, 0, []]);
});
test('Wer ohne Konto startet, sieht nichts von der Person, die vorher hier war', async () => {
  const { geraet } = await welt(), a = geraet();
  await a.rein('a'); await a.db.einwilligen(FASSUNG); await ruhe(a); a.stoere = () => 'hin'; a.db.setze('log/1', essen(1)); a.stoere = null; a.keks = ''; await a.db.sync();
  a.db.ohneKonto(); assert.deepEqual(a.namen(), []); a.oeffne(); assert.deepEqual(a.namen(), []);
});
test('Der Server löscht nur ohne gültiges Ja und überschreibt beim Nachreichen nichts', async () => {
  const { env, sql } = await welt(), ruf = async (weg, body, s) => { const [method, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, cookie: '__Host-s=' + s }, body: JSON.stringify(body) }), env); return { st: r.status, s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] }; };
  const s = await anmelden(env, 'a'), docs = { 'log/1': essen(1), 'meta/zyklus': { an: true } }, sicher = { sicher: 'ja' };
  assert.equal((await ruf('POST /docs', { docs }, s)).st, 403); assert.equal((await ruf('POST /docs', { docs })).st, 401);
  await ruf('POST /einwilligung', { gesundheit: true, alter: true, fassung: FASSUNG }, s); await ruf('PUT /doc', { path: 'log/1', data: essen(5) }, s);
  for (const d of [undefined, {}, [], { 'x/1': {} }, { 'log/1': 'text' }]) assert.equal((await ruf('POST /docs', { docs: d }, s)).st, 400);
  assert.equal((await ruf('POST /docs', { docs }, s)).st, 200);
  assert.deepEqual(sql('SELECT path, data, t FROM eintraege ORDER BY path').map(x => ({ ...x })), [{ path: 'log/1', data: JSON.stringify(essen(5)), t: essen(5).t }, { path: 'meta/zyklus', data: '{"an":true}', t: null }]);
  assert.equal((await ruf('DELETE /eintraege', sicher, s)).st, 409); assert.equal(sql('SELECT * FROM eintraege').length, 2);
  assert.equal((await ruf('DELETE /einwilligung', {}, s)).st, 400); assert.equal((await ruf('DELETE /einwilligung', sicher, s)).st, 200);
  assert.equal((await ruf('PUT /doc', { path: 'log/2', data: essen(2) }, s)).st, 403); assert.equal((await ruf('DELETE /eintraege', {}, s)).st, 400);
  assert.equal((await ruf('DELETE /eintraege', sicher, s)).st, 200); assert.equal(sql('SELECT * FROM eintraege').length, 0);
});
test('Adresse der Bestellung: nur auf dem Gerät, beim Kündigen eingesetzt, nach dem Abmelden weg', async () => {
  const { geraet } = await welt(), g = geraet(), K = 'tide-kaufmail', mail = '"test"&x@example.com';
  const seite = () => {
    const main = { innerHTML: '', addEventListener() {} }, w = { document: { querySelector: () => main }, location: { search: '?nr=P-TEST' }, localStorage: { getItem: k => g.ls.get(k) ?? null }, URLSearchParams, T: (s, ...x) => String.raw({ raw: s }, ...x), Sprachen: { ist: () => 'de' } };
    vm.runInNewContext(readFileSync(new URL('../public/kuendigen.js', import.meta.url), 'utf8'), w); return main.innerHTML.match(/name="email"[^>]*? value="([^"]*)"/)[1];
  };
  await g.rein('a'); assert.equal(seite(), '');
  const vorher = g.rufe.length; g.db.merkeKaufmail(mail); assert.equal(g.rufe.length, vorher);
  assert.equal(seite(), '&#34;test&#34;&#38;x@example.com');
  g.db.merkeKaufmail(null); assert.equal(g.ls.has(K), false);
  for (const f of [() => g.db.abmelden(), () => g.db.kontoLoeschen()]) { await g.rein('a'); g.db.merkeKaufmail(mail); await f(); assert.equal(g.ls.has(K), false); }
  await g.rein('b'); g.ls.set(K, 'kaputt'); assert.equal(seite(), '');
});
test('Angemeldet als: Die Adresse bleibt auf dem Gerät, gehört zur Person und ist nach dem Abmelden weg', async () => {
  const { env, geraet } = await welt(), g = geraet(), K = 'tide-wer', mail = 'test@example.com', wer = btoa(mail).replace(/=+$/, '');
  await g.rein('a'); assert.equal(g.db.wer(), ''); // nach einem Passkey kennt das Gerät keine Adresse
  for (const f of [() => g.db.abmelden(), () => g.db.kontoLoeschen()]) {
    env.DB.roh.prepare("INSERT OR IGNORE INTO personen VALUES('a','Test','-',0)").run();
    g.wer = wer; await g.rein('a'); g.wer = ''; assert.equal(g.db.wer(), mail); g.oeffne(); assert.equal(g.db.wer(), mail);
    assert.equal(g.rufe.some(r => r.includes('example')), false); await f(); assert.equal(g.ls.has(K), false); assert.equal(g.db.wer(), '');
  }
  // Meldet sich jemand anderes an oder läuft die Anmeldung ab, verschwindet sie auch
  g.wer = wer; await g.rein('b'); g.wer = ''; assert.equal(g.db.wer(), mail);
  env.DB.roh.prepare("INSERT OR IGNORE INTO personen VALUES('a','Test','-',0)").run(); await g.rein('a'); assert.equal(g.db.wer(), '');
  g.wer = wer; await g.rein('a'); g.wer = ''; env.DB.roh.prepare('DELETE FROM sitzungen').run(); await g.db.start(() => {}); await g.db.sync(); assert.equal(g.ls.has(K), false);
  g.ls.set(K, JSON.stringify({ ich: 'fremd', mail })); g.oeffne(); assert.equal(g.db.wer(), '');
});
test('Angemeldet als: Beim Code per Mail merkt sich das Gerät die Adresse erst, wenn der Code stimmt', async () => {
  const ls = new Map(), w = { localStorage: { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: k => ls.delete(k) }, navigator: {}, document: { addEventListener() {} }, addEventListener() {}, AbortSignal: { timeout() {} }, setTimeout: () => 0, clearTimeout() {} }; let ok = false;
  w.window = w; w.fetch = async () => Response.json(ok ? { ich: 'a' } : { fehler: 'code' }, { status: ok ? 200 : 400 }); vm.runInNewContext(quelle, w);
  await assert.rejects(w.Konto.mailLogin('c', '000000', 'test@example.com')); assert.equal(ls.has('tide-wer'), false);
  ok = true; await w.Konto.mailLogin('c', '123456', 'test@example.com'); assert.equal(w.Konto.wer(), 'test@example.com');
});
test('Seite Premium löscht die gemerkte Adresse nur ohne Vertrag und offene Bestellung oder ohne Anmeldung', async () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), f = app.match(/async function ladePremium\([\s\S]*?\n}/)[0];
  const nach = async antwort => { let weg = false; await vm.runInNewContext(`let kPrem = null, kVertrag = null, kUnklar = false, vertragLauf = 0, B = null, kSeite = ''; ${f}; ladePremium(antwort)`, { antwort, db: { merkeKaufmail: x => { weg = x === null; } }, blatt: { open: false } }); return weg; };
  const wirf = status => async () => { throw Object.assign(new Error('x'), { status }); };
  assert.deepEqual(await Promise.all([async () => ({ vertrag: null, offen: false }), async () => ({ vertrag: null, wartet: false, offen: true }), async () => ({ vertrag: { nummer: 'P-TEST' }, offen: false }), wirf(401), wirf(503), wirf()].map(nach)), [true, false, false, true, false, false]);
});
test('Auf einem anderen Gerät widerrufen: Auch wer nur Krankheiten eingetragen hat, behält sie hier', async () => {
  const { geraet, server, sql } = await welt(), a = geraet(), b = geraet(), krank = { x: { name: 'Test', von: '2026-01-01' } };
  await a.rein('a'); await a.db.einwilligen(FASSUNG); a.db.ergaenze('meta/krank', krank); await ruhe(a); await b.rein('a');
  sql('DELETE FROM einwilligungen'); await b.db.sync(); assert.equal(b.db.ich().einwilligung, false); // b gleicht ab, bevor der Server leer ist
  sql('DELETE FROM eintraege'); await b.db.sync();
  assert.deepEqual([server(), b.db.lokal()], [[], true]); gleich(b.db.sammlung('meta'), [{ id: 'krank', ...krank }]);
});
// b gleicht ab, wenn schon kein Ja mehr gilt, der Server aber noch nicht leer ist, und danach noch einmal
const widerrufen = async (docs, grund = 'DELETE FROM einwilligungen') => {
  const { geraet, server, sql } = await welt(), a = geraet(), b = geraet();
  await a.rein('a'); await a.db.einwilligen(FASSUNG); for (const p in docs) a.db.ergaenze(p, docs[p]); await ruhe(a); await b.rein('a');
  const vorher = JSON.parse(JSON.stringify(b.db.stand())); assert.deepEqual(Object.keys(vorher).sort(), Object.keys(docs).sort());
  sql(grund); await b.db.sync(); assert.deepEqual([b.db.ich().einwilligung, b.db.lokal()], [false, false]);
  await a.db.nurLokal(); await b.db.sync(); assert.deepEqual(server(), []);
  b.oeffne(); await b.db.start(() => assert.fail('abgemeldet')); return { b, vorher };
};
const INHALT = {
  'meta/perioden': { '2026-01-01': { ende: '2026-01-05' } }, 'meta/schwanger': { lauf: { termin: '2026-10-01' } }, 'meta/krank': { x: { name: 'Test', von: '2026-01-01' } }, 'meta/erinnern': { x: { name: 'Test', um: '08:00' } },
  'meta/eigene': { Test: 'k' }, 'meta/supplemente': { test: true }, 'meta/vorlage-x': { name: 'Test', text: 'Test' }, 'meta/kommtnoch': { x: 1 },
};
const EINSTELLUNGEN = { 'meta/sprache': { wert: 'de' }, 'meta/ki': { tipps: true }, 'meta/start': { mond: false }, 'meta/nacht': { art: 'an' }, 'meta/seiten': { essen: false }, 'meta/aus': { sex: true }, 'meta/unslip': { an: false }, 'meta/zyklus': { an: true } };
test('Auf einem anderen Gerät widerrufen: Was jemand eingetragen hat, bleibt hier, egal welcher Art', async () => {
  for (const [p, x] of Object.entries(INHALT)) { const { b, vorher } = await widerrufen({ [p]: x, ...EINSTELLUNGEN }); assert.equal(b.db.lokal(), true, p); gleich(b.db.stand(), vorher, p); }
  // Eine laufende Periode ohne Ende steht als leeres Objekt da, der Tag ist die ganze Angabe
  const { b } = await widerrufen({ 'meta/perioden': { '2026-01-01': { ende: null } } }); assert.equal(b.db.lokal(), true); gleich(b.db.stand(), { 'meta/perioden': { '2026-01-01': {} } });
});
test('Neue Fassung der Einwilligung, und ein anderes Gerät sagt Nein: Perioden bleiben auch hier', async () => {
  const { b, vorher } = await widerrufen({ 'meta/perioden': INHALT['meta/perioden'] }, 'UPDATE einwilligungen SET fassung=fassung-1'); assert.equal(b.db.lokal(), true); gleich(b.db.stand(), vorher);
});
test('Nur Einstellungen oder schon Gelöschtes schalten ein Konto nicht auf lokal', async () => {
  for (const docs of [EINSTELLUNGEN, { 'meta/perioden': { '2026-01-01': null } }]) { const { b } = await widerrufen(docs); assert.equal(b.db.lokal(), false); gleich(b.db.stand(), {}); }
  const { geraet, server } = await welt(), neu = geraet(); // neues Konto: Die App merkt sich die Sprache schon vor der Einwilligung
  await neu.rein('a'); neu.db.ergaenze('meta/sprache', { wert: 'de' }); await neu.db.sync(); await neu.db.sync();
  assert.deepEqual([neu.db.lokal(), server()], [false, []]);
});
test('Dimensionen zurück auf den Vorschlag und dann eine umschalten: Das Alte kommt nach dem Neuladen nicht wieder', async () => {
  for (const f of ['zyklus', 'daten']) await import(`../public/${f}.js`);
  const { dimLeer, dim } = globalThis.DATEN, eigen = { an: true, l: 'g', nr: 5, r: 'essen' };
  const { b: g } = await widerrufen({ 'meta/krank': INHALT['meta/krank'], 'meta/seiten': { dim: { mittel: { nr: 0, r: 'g' }, neu: eigen } } }); assert.equal(g.db.lokal(), true);
  const lies = () => JSON.parse(JSON.stringify(g.db.stand()['meta/seiten']));
  assert.ok(dim(lies()).some(x => x.id === 'neu'));
  g.db.ergaenze('meta/seiten', { dim: dimLeer(lies()) }); g.db.ergaenze('meta/seiten', { dim: { mittel: { an: false } } });
  const soll = dim({ dim: { mittel: { an: false } } });
  assert.deepEqual(dim(lies()), soll); g.oeffne(); assert.deepEqual(dim(lies()), soll);
});
test('Vertrag nachsehen: Klappt es nicht, weiß die App das, und nach dem Abmelden zählt eine späte Antwort nicht mehr', async () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), f = app.match(/async function ladeVertrag\([\s\S]*?\n}/)[0], v = { nummer: 'P-TEST' };
  const nach = (premium, w = { kuendbar: true }, davor = '') => vm.runInNewContext(`let kVertrag = null, kUnklar = false, vertragLauf = 0, vertragT = 0, B = null, kSeite = ''; ${f}; (async () => { const p = ladeVertrag(true); ${davor}; await p; return JSON.stringify([kVertrag, kUnklar]); })()`, { db: { ich: () => ({ id: 'a' }), premium }, Anmelden: { anbieter: async () => w }, blatt: { open: false } });
  const kaputt = async () => { throw new Error('x'); }, da = async () => ({ vertrag: v });
  assert.deepEqual((await Promise.all([nach(da), nach(kaputt), nach(kaputt, null), nach(kaputt, { kuendbar: false }), nach(da, undefined, 'vertragLauf++')])).map(x => JSON.parse(x)), [[v, false], [null, true], [null, true], [null, false], [null, false]]);
});
test('Abmelden vergisst den Vertrag, auch wenn die Einträge auf dem Gerät bleiben', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /await db\.abmelden\(\); vergissMuster\(\); vertragWeg\(\); if \(!db\.lokal\(\)\) return tuer\(\);/); assert.match(app, /kWege = null; vertragWeg\(\);/);
  assert.match(app, /function vertragWeg\(\) \{ kVertrag = kPrem = null; kUnklar = false; vertragT = 0; vertragLauf\+\+; \}/);
});
test('Ist Premium an, steht in den Einstellungen ein Haken statt eines Satzes, vorgelesen wird es weiter', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), f = app.match(/const premAn = .*/)[0];
  const t = vm.runInNewContext(`const T = s => s[0], icon = n => '<svg data-i="' + n + '"/>'; ${f} premAn()`);
  assert.match(t, /data-konto="premium"/); assert.match(t, /<span class="vh">, Ist an<\/span>/); assert.match(t, /data-i="erledigt"/); assert.doesNotMatch(t, /class="cap"/);
  assert.match(app, /ki\(\)\.stufe === 'voll' \? premAn\(\) : ez\('data-konto="premium"'/);
});
