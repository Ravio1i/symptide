import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { plus, verbuche, raeume, kuendige, status, voll, WIDERRUF } from '../src/premium.js';
import { FASSUNG } from '../src/fassung.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';
import { mistral } from './hilfe/ki.mjs';

const O = 'https://test.example', TAG = 864e5, MAIL = 'test@example.com', ANBIETER = 'Test Person\nTestweg 1\n12345 Teststadt\nladen@example.com';
// Ein Mollie im Speicher: Kunden, Zahlungen, Abos und Erstattungen
function mollie() {
  const m = { kunden: {}, zahlungen: {}, abos: {}, rufe: [], kaputt: false }; let n = 0;
  m.hol = async (u, o) => {
    const p = new URL(u).pathname.slice(3), b = o.body && JSON.parse(o.body), J = (x, s = 200) => Response.json(x, { status: s });
    m.rufe.push([o.method, p, b]); if (m.kaputt) return J({}, 500);
    assert.equal(o.headers.authorization, 'Bearer test_schluessel');
    const [, art, id, teil] = p.split('/');
    if (art === 'customers' && !id) { const k = 'cst_' + ++n; m.kunden[k] = 1; return J({ id: k }, 201); }
    if (art === 'customers' && !teil) { if (!m.kunden[id]) return J({}, 404); delete m.kunden[id]; for (const a of Object.values(m.abos)) if (a.kunde === id) a.status = 'canceled'; return new Response(null, { status: 204 }); }
    if (teil === 'subscriptions') {
      const da = Object.values(m.abos).filter(a => a.kunde === id && a.status === 'active');
      if (o.method === 'GET') return J({ _embedded: { subscriptions: da } });
      if (da.some(a => a.description === b.description)) return J({}, 422);
      const a = { id: 'sub_' + ++n, kunde: id, status: 'active', ...b }; m.abos[a.id] = a; return J(a, 201);
    }
    if (art === 'payments' && !id) { const z = { id: 'tr_' + ++n, status: 'open', sequenceType: 'oneoff', createdAt: new Date().toISOString(), ...b, _links: { checkout: { href: 'https://www.mollie.com/checkout/' + n } } }; m.zahlungen[z.id] = z; return J(z, 201); }
    const z = m.zahlungen[id]; if (!z) return J({}, 404);
    if (teil === 'refunds') { const r = (+z.amountRemaining.value - +b.amount.value).toFixed(2); if (r < 0) return J({}, 422); z.amountRemaining = { value: r }; z.amountRefunded = b.amount; return J({}, 201); }
    return J(z);
  };
  m.zahle = id => Object.assign(m.zahlungen[id], { status: 'paid', amountRemaining: { value: m.zahlungen[id].amount.value } });
  // Eine Abbuchung aus dem Abo
  m.bucht = (abo, t) => { const id = 'tr_' + ++n; m.zahlungen[id] = { id, status: 'open', sequenceType: 'recurring', createdAt: new Date(t).toISOString(), amount: abo.amount, metadata: abo.metadata, description: abo.description }; return id; };
  return m;
}
async function aufbau(mehr = {}) {
  const m = mollie(), mails = [], z = { mailOk: true };
  const env = { DB: d1(), PREMIUM: '1', PREMIUM_MONAT: '2.99', PREMIUM_JAHR: '24.99', MOLLIE_KEY: 'test_schluessel', ANBIETER, KI_GRENZEN: '{"tage":0,"mahlzeit":0}', AUTH_SECRET: 'x'.repeat(40), SCW_SECRET_KEY: 's', SCW_PROJECT_ID: 'p', MAIL_FROM: 'code@example.com',
    HOLE: async (u, o) => { if (u.includes('scaleway')) { if (z.mailOk) mails.push(JSON.parse(o.body)); return new Response('{}', { status: z.mailOk ? 200 : 500 }); } return m.hol(u, o); }, ...mehr };
  mistral(env, () => 'Pasta');
  const sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  const ruf = async (weg, body, s) => { const [method, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }) }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env); return { st: r.status, o: await r.json() }; };
  // So ruft Mollie auf: ohne Herkunft, als Formular
  const meldung = async id => (await worker.fetch(new Request(O + '/api/mollie', { method: 'POST', body: new URLSearchParams({ id }) }), env)).status;
  const person = async id => {
    env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run(id, 'Test', '-');
    const s = await anmelden(env, id);
    await ruf('POST /einwilligung', { gesundheit: true, alter: true, fassung: FASSUNG }, s); return s;
  };
  await ruf('GET /all'); const alt = await person('alt');
  await voll(env, 'alt'); // Premium geht an, alt war schon da
  const neu = await person('neu'), kaufe = (plan, s = neu, x = {}) => ruf('POST /premium/kaufen', { plan, email: MAIL, alter: true, preis: { monat: '2.99', jahr: '24.99' }[plan], ...x }, s);
  // Bestellt, bezahlt und meldet. Liefert die Zeile
  const fertig = async (plan, s) => { assert.equal((await kaufe(plan, s)).st, 200); const k = sql('SELECT * FROM kaeufe ORDER BY rowid DESC')[0]; m.zahle(k.zahlung); assert.equal(await meldung(k.zahlung), 200); return sql('SELECT * FROM kaeufe WHERE id=?', k.id)[0]; };
  return { env, m, mails, z, sql, ruf, meldung, alt, neu, kaufe, fertig, ki: async s => (await ruf('POST /mahlzeit', { text: 'Pasta' }, s)).st };
}

test('Solange nicht alles eingerichtet ist, bleibt die KI für alle offen und nichts lässt sich kaufen', async () => {
  for (const mehr of [{ PREMIUM: undefined }, { MOLLIE_KEY: '' }, { PREMIUM_JAHR: '24,99' }, { ANBIETER: 'Test' }, { SCW_SECRET_KEY: '' }]) {
    const a = await aufbau(mehr);
    assert.equal(await a.ki(a.neu), 200); assert.equal((await a.kaufe('monat')).st, 503);
    assert.ok(!('ki' in (await a.ruf('GET /all', null, a.neu)).o.ich)); assert.equal(a.sql('SELECT * FROM ki_nutzung').length, 0); assert.equal((await a.ruf('GET /premium', null, a.neu)).o.kaufbar, false);
  }
});
test('Wer schon da war, behält die KI ohne Grenzen. Neue haben sie, und ohne Rest sagt der Server das', async () => {
  const a = await aufbau();
  assert.equal(await a.ki(a.alt), 200); assert.equal((await a.kaufe('monat', a.alt)).st, 409);
  const r = await a.ruf('POST /mahlzeit', { text: 'Pasta' }, a.neu); assert.deepEqual([r.st, r.o.fehler, r.o.ki.stufe, r.o.ki.rest.mahlzeit], [402, 'grenze', 'basis', 0]);
  assert.deepEqual([(await a.ruf('GET /all', null, a.alt)).o.ich.ki.stufe, (await a.ruf('GET /all', null, a.neu)).o.ich.ki.stufe], ['voll', 'basis']);
  assert.equal((await a.ruf('PUT /doc', { path: 'log/x', data: { kind: 'essen' } }, a.neu)).st, 200); // Eintragen bleibt kostenlos
});
test('Bestellen: nur mit Einwilligung, Alter und dem gezeigten Preis', async () => {
  const a = await aufbau();
  assert.equal((await a.kaufe('monat', null)).st, 401);
  for (const [x, st] of [[{ alter: false }, 400], [{ preis: '1.99' }, 409], [{ email: 'quatsch' }, 400], [{ plan: 'toString' }, 400]]) assert.equal((await a.kaufe('monat', a.neu, x)).st, st, JSON.stringify(x));
  a.env.DB.roh.exec("DELETE FROM einwilligungen WHERE nutzer='neu'"); assert.equal((await a.kaufe('monat')).st, 403);
  assert.deepEqual([a.sql('SELECT * FROM kaeufe'), a.m.rufe], [[], []]);
});
test('Mollie bekommt nur Betrag und Vertragsnummer, keine Person und keinen Namen der App', async () => {
  const a = await aufbau(); await a.fertig('monat');
  const alles = JSON.stringify(a.m.rufe.map(r => [r[1], { ...r[2], redirectUrl: 0, webhookUrl: 0 }]));
  for (const x of [MAIL, 'neu', 'Test', 'ymptide', 'KI']) assert.ok(!alles.includes(x), x);
});
test('12 Monate: Erst die bezahlte Zahlung schaltet frei, einmal, ohne Abo', async () => {
  const a = await aufbau(); const r = await a.kaufe('jahr'); assert.match(r.o.url, /^https:\/\/www\.mollie\.com/);
  const k = a.sql('SELECT * FROM kaeufe')[0]; assert.ok(!JSON.stringify(k).includes(MAIL)); // auch vor der Zahlung nicht im Klartext
  assert.equal(await a.meldung(k.zahlung), 200); assert.equal(await a.ki(a.neu), 402); // gemeldet, aber noch offen
  a.m.zahle(k.zahlung); await a.meldung(k.zahlung); const bis = a.sql('SELECT bis FROM kaeufe')[0].bis;
  assert.equal(await a.ki(a.neu), 200); assert.ok(Math.abs(bis - plus(Date.now(), 12)) < 6e4);
  await a.meldung(k.zahlung); assert.deepEqual([a.sql('SELECT bis FROM kaeufe')[0].bis, a.mails.length, Object.keys(a.m.abos).length], [bis, 2, 0]);
  const [mail] = a.mails; assert.equal(mail.to[0].email, MAIL); assert.ok(mail.html.includes('href="https://app.sympti.de/kuendigen"'));
  for (const x of [k.id, '24,99 €', 'Testweg 1', 'Widerrufsrecht', '§ 19 UStG']) assert.ok(mail.text.includes(x) && mail.html.includes(x), x);
  assert.equal(a.sql('SELECT mail FROM kaeufe')[0].mail, null);
  assert.equal(await voll(a.env, 'neu', bis + 1), false); assert.equal((await a.kaufe('jahr')).st, 409);
  assert.equal((await status(a.env, 'neu', bis - 20 * TAG)).kaufbar, true);
});
test('Monatsabo: Mollie bucht ab dem nächsten Monat, jede Zahlung verlängert, ohne Zahlung ist nach der Kulanz Schluss', async () => {
  const a = await aufbau(), k = await a.fertig('monat'), [abo] = Object.values(a.m.abos);
  assert.deepEqual([abo.interval, abo.startDate, abo.amount.value, k.abo], ['1 month', new Date(k.bis).toISOString().slice(0, 10), '2.99', abo.id]);
  await a.meldung(k.zahlung); assert.equal(Object.keys(a.m.abos).length, 1);
  assert.deepEqual([await voll(a.env, 'neu', k.bis + 9 * TAG), await voll(a.env, 'neu', k.bis + 11 * TAG)], [true, false]);
  const id = a.m.bucht(abo, k.bis); await a.meldung(id); assert.equal(a.sql('SELECT bis FROM kaeufe')[0].bis, k.bis);
  a.m.zahle(id); await a.meldung(id); await a.meldung(id); assert.equal(a.sql('SELECT bis FROM kaeufe')[0].bis, plus(k.bis, 1));
  a.m.zahlungen[id].amountChargedBack = { value: '2.99' }; await a.meldung(id); assert.equal(await a.ki(a.neu), 402); // zurückgebucht
  await raeume(a.env); assert.equal(abo.status, 'canceled');
});
test('Fällt Mollie beim Anlegen des Abos aus, holt die nächste Meldung es nach, ohne doppeltes Abo', async () => {
  const a = await aufbau(); await a.kaufe('monat'); const k = a.sql('SELECT * FROM kaeufe')[0]; a.m.zahle(k.zahlung);
  const hol = a.env.HOLE; a.env.HOLE = async (u, o) => u.endsWith('/subscriptions') ? (await hol(u, o), new Response('{}', { status: 500 })) : hol(u, o); // angelegt, aber die Antwort ging verloren
  assert.equal(await a.meldung(k.zahlung), 503); a.env.HOLE = hol;
  assert.equal(await a.meldung(k.zahlung), 200); assert.equal(Object.keys(a.m.abos).length, 1); assert.equal(a.sql('SELECT abo FROM kaeufe')[0].abo, Object.keys(a.m.abos)[0]);
});
test('Abgebrochene Bestellungen verschwinden, zwei bezahlte zugleich ergeben eine Rückzahlung', async () => {
  const a = await aufbau(); await a.kaufe('monat'); await a.kaufe('jahr'); await a.kaufe('monat');
  const [x, y, w] = a.sql('SELECT * FROM kaeufe ORDER BY rowid');
  a.m.zahlungen[x.zahlung].status = 'expired'; await a.meldung(x.zahlung);
  for (const k of [y, w]) { a.m.zahle(k.zahlung); await a.meldung(k.zahlung); }
  assert.deepEqual(a.sql('SELECT stand, nutzer FROM kaeufe ORDER BY rowid').map(k => k.stand + k.nutzer), ['beendet', 'aktivneu', 'beendetneu']);
  assert.equal(a.m.zahlungen[w.zahlung].amountRefunded.value, '2.99'); assert.equal(a.m.zahlungen[y.zahlung].amountRefunded, undefined);
  await raeume(a.env); assert.deepEqual(a.m.kunden, {});
});
test('Kündigen ohne Anmeldung mit Nummer oder Adresse, Premium bleibt bis zum Ende, Mollie bucht nicht mehr ab', async () => {
  for (const wie of [k => ({ nummer: k.id.toLowerCase(), email: 'andere@example.com' }), k => ({ nummer: `Vertrag ${k.id} `, email: 'andere@example.com' }), () => ({ email: MAIL })]) {
    const a = await aufbau(), k = await a.fertig('monat'), r = await a.ruf('POST /kuendigen', { art: 'ordentlich', name: 'Test', ...wie(k) });
    assert.equal(r.st, 200); assert.ok(Date.parse(r.o.eingang)); assert.match(a.mails.at(-1).text, /ist gekündigt und endet am/);
    await raeume(a.env); assert.equal(Object.values(a.m.abos)[0].status, 'canceled'); assert.equal(await a.ki(a.neu), 200);
    assert.equal(await voll(a.env, 'neu', k.bis + 1), false);
  }
});
test('Kündigen verrät nicht, ob es einen Vertrag gibt. Was ein Mensch prüfen muss, geht an den Betreiber', async () => {
  const a = await aufbau(); await a.fertig('monat'); a.mails.length = 0;
  const [x, y] = [await a.ruf('POST /kuendigen', { art: 'ordentlich', email: MAIL }), await a.ruf('POST /kuendigen', { art: 'ordentlich', email: 'andere@example.com' })];
  assert.deepEqual([Object.keys(x.o), x.st, x.o.mail], [Object.keys(y.o), y.st, y.o.mail]);
  assert.deepEqual(a.mails.map(m => m.to[0].email), [MAIL, 'laden@example.com', 'andere@example.com', 'laden@example.com']);
  await a.ruf('POST /kuendigen', { art: 'wichtig', email: MAIL, grund: 'geheimer Grund' }); assert.match(a.mails.at(-1).text, /geheimer Grund/); assert.equal(a.mails.at(-1).to[0].email, 'laden@example.com');
  for (const { name } of a.sql("SELECT name FROM sqlite_master WHERE type='table'")) assert.doesNotMatch(JSON.stringify(a.sql(`SELECT * FROM ${name}`)), /geheimer Grund|@example/, name);
  assert.equal((await a.ruf('POST /kuendigen', { art: 'constructor', email: MAIL })).st, 400);
});
test('Mails: Text und HTML sagen dasselbe, Eingaben bleiben Text, nichts wird nachgeladen', async () => {
  const a = await aufbau(); await a.fertig('monat');
  await a.ruf('POST /kuendigen', { art: 'wichtig', email: MAIL, name: '<img src="https://example.com/x">', grund: 'Zeile 1\nA & B </td><script>' });
  const klar = h => h.replace(/^[\s\S]*<\/h1>/, '').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)), worte = t => t.replace(/https:\/\/|:(?=\s|$)/g, '').split(/\s+/).filter(Boolean).join(' ');
  assert.equal(a.mails.length, 4);
  for (const { text, html } of a.mails) {
    assert.equal(worte(klar(html)), worte(text));
    assert.doesNotMatch(html, /<img|<script|<link|url\(|<[^>]*\ssrc=/i);
  }
  assert.ok(a.mails.at(-1).html.includes('Zeile 1<br>A &#38; B &#60;/td&#62;'));
});
test('Der Betreiber erfährt von Kauf, Kündigung und Widerruf, aber nicht, wer es war', async () => {
  const a = await aufbau(), k = await a.fertig('monat'), ich = () => a.mails.filter(m => m.to[0].email === 'laden@example.com').map(m => [m.subject, m.text]);
  await a.meldung(k.zahlung); const tag = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'long' }).format(k.bis);
  for (const art of ['ordentlich', 'ordentlich', 'widerruf']) await a.ruf('POST /kuendigen', { art, name: 'Test Name', email: MAIL });
  assert.deepEqual(ich(), [['Premium: Neuer Kauf', `Vertrag ${k.id}: Monatsabo für 2,99 €, bezahlt bis ${tag}.`], ['Premium: Kündigung', `Vertrag ${k.id} ist gekündigt und endet am ${tag}.`], ['Premium: Widerruf', `Vertrag ${k.id} ist widerrufen. 2,99 € gehen von selbst zurück.`]]); // zweimal kündigen meldet einmal
  assert.doesNotMatch(JSON.stringify(ich()), /Test Name|test@example/);
});
test('Kündigen zu einem späteren Tag: Das Abo läuft bis zum Ende des Monats, in dem er liegt', async () => {
  const a = await aufbau(), k = await a.fertig('monat'), zum = plus(k.bis, 1) - 5 * TAG;
  await kuendige(a.env, { art: 'ordentlich', email: MAIL, zum: new Date(zum).toISOString().slice(0, 10) }, '1');
  await raeume(a.env); const [abo] = Object.values(a.m.abos); assert.equal(abo.status, 'active');
  assert.deepEqual((await status(a.env, 'neu')).vertrag, { nummer: k.id, plan: 'monat', stand: 'gekuendigt', bis: plus(k.bis, 1) });
  const id = a.m.bucht(abo, k.bis); a.m.zahle(id); await verbuche(a.env, id, O); await raeume(a.env);
  assert.equal(abo.status, 'canceled'); assert.equal(a.sql('SELECT stand FROM kaeufe')[0].stand, 'gekuendigt');
});
test('Widerruf: in der Frist volles Geld zurück und Schluss, danach zählt er als Kündigung', async () => {
  const a = await aufbau(), k = await a.fertig('jahr');
  await kuendige(a.env, { art: 'widerruf', email: MAIL }, '1', k.t + 14 * TAG);
  assert.equal(await a.ki(a.neu), 402); a.m.kaputt = true; await raeume(a.env); assert.ok(a.sql('SELECT erstatten FROM kaeufe')[0].erstatten); // Mollie fällt aus, es bleibt vorgemerkt
  a.m.kaputt = false; await raeume(a.env); await raeume(a.env); await a.meldung(k.zahlung);
  assert.equal(a.m.zahlungen[k.zahlung].amountRefunded.value, '24.99'); assert.equal(a.m.rufe.filter(r => r[1].endsWith('/refunds') && r[2]).length, 1);
  const b = await aufbau(), l = await b.fertig('jahr'); await kuendige(b.env, { art: 'widerruf', email: MAIL }, '1', l.t + WIDERRUF + 1);
  assert.match(b.mails.findLast(m => m.to[0].email === MAIL).text, /Widerrufsfrist von 14 Tagen ist vorbei/); await raeume(b.env); assert.equal(b.m.zahlungen[l.zahlung].amountRefunded, undefined); assert.equal(await b.ki(b.neu), 200);
});
test('Konto löschen beendet das Abo auch dann, wenn Mollie gerade nicht antwortet, und eine späte Zahlung geht zurück', async () => {
  const a = await aufbau(), k = await a.fertig('monat'), [abo] = Object.values(a.m.abos); a.m.kaputt = true;
  assert.equal((await a.ruf('POST /konto/loeschen', { sicher: 'ja' }, a.neu)).st, 200);
  assert.deepEqual(a.sql('SELECT nutzer, adresse, mail, stand FROM kaeufe').map(x => ({ ...x })), [{ nutzer: '', adresse: null, mail: null, stand: 'beendet' }]);
  await raeume(a.env); assert.equal(abo.status, 'active'); a.m.kaputt = false; await raeume(a.env); assert.equal(abo.status, 'canceled');
  const id = a.m.bucht(abo, k.bis); a.m.zahle(id); await a.meldung(id); assert.equal(a.m.zahlungen[id].amountRefunded.value, '2.99');
  await raeume(a.env, Date.now() + 61 * TAG); assert.equal(a.sql('SELECT * FROM kaeufe').length, 0);
});
test('Klappt die Bestätigung nicht, gilt der Kauf trotzdem, und die Mail kommt später', async () => {
  const a = await aufbau(); a.z.mailOk = false; const k = await a.fertig('jahr'); assert.equal(await a.ki(a.neu), 200); assert.equal(a.mails.length, 0);
  a.z.mailOk = true; const viertel = Math.ceil(Date.now() / 9e5) * 9e5; await raeume(a.env, viertel); await raeume(a.env, viertel); assert.equal(a.mails.length, 1); assert.ok(a.mails[0].text.includes(k.id));
});
test('Nach der Rückkehr sieht die App selbst nach, und Mollie bekommt auf Unbekanntes ein Ja', async () => {
  const a = await aufbau(); await a.kaufe('jahr'); const k = a.sql('SELECT * FROM kaeufe')[0];
  assert.equal((await a.ruf('POST /premium/pruefen', {}, a.neu)).o.wartet, true);
  const spaet = await status(a.env, 'neu', Date.now() + 2 * 36e5); assert.deepEqual([spaet.wartet, spaet.offen], [false, true]); a.m.zahle(k.zahlung);
  const { o } = await a.ruf('POST /premium/pruefen', {}, a.neu); assert.deepEqual([o.wartet, o.offen, o.vertrag.nummer], [false, false, k.id]);
  for (const id of ['', 'tr_gibtesnicht', '../customers']) assert.equal(await a.meldung(id), 200);
});
test('Zurück von Mollie: Scheitert die Zahlung, sagt der Server das, sonst nicht', async () => {
  const a = await aufbau(), letzte = () => a.sql('SELECT * FROM kaeufe ORDER BY rowid DESC')[0], sieh = async nr => (await a.ruf('POST /premium/pruefen', { nr }, a.neu)).o.gescheitert;
  for (const [status, frueher] of [['failed', false], ['canceled', false], ['expired', true]]) { // frueher: Mollies Meldung war schneller als die Rückkehr
    await a.kaufe('jahr'); const k = letzte(); assert.equal(new URL(a.m.zahlungen[k.zahlung].redirectUrl).searchParams.get('premium'), k.id);
    assert.equal(await sieh(k.id), false); a.m.zahlungen[k.zahlung].status = status; if (frueher) await a.meldung(k.zahlung);
    assert.equal(await sieh(k.id), true, status);
  }
  // Die älteste von vier offenen Bestellungen: Gefragt wird zuerst nach ihr
  await a.kaufe('jahr'); const alt = letzte(); for (let i = 0; i < 3; i++) await a.kaufe('jahr'); a.sql('UPDATE kaeufe SET t=t-1000 WHERE id=?', alt.id);
  a.m.zahlungen[alt.zahlung].status = 'failed'; assert.equal(await sieh(alt.id), true);
  const k = await a.fertig('jahr'); assert.equal(await sieh(k.id), false);
  // Konto gelöscht, danach doch noch bezahlt: Das Geld geht zurück, gescheitert ist die Zahlung nicht
  const b = await aufbau(); await b.kaufe('jahr'); const w = b.sql('SELECT * FROM kaeufe')[0]; await b.ruf('POST /konto/loeschen', { sicher: 'ja' }, b.neu);
  b.m.zahle(w.zahlung); await b.meldung(w.zahlung); assert.equal(b.m.zahlungen[w.zahlung].amountRefunded.value, '24.99');
  assert.equal((await b.ruf('POST /premium/pruefen', { nr: w.id }, b.alt)).o.gescheitert, false);
  for (const nr of [undefined, 'zurueck', { a: 1 }]) assert.equal(await sieh(nr), false);
});
test('Monate rechnen: den 31. gibt es nicht überall', () => {
  const p = (d, n) => new Date(plus(Date.parse(d + 'T10:00:00Z'), n)).toISOString().slice(0, 10);
  assert.deepEqual([p('2027-01-31', 1), p('2026-12-31', 2), p('2028-02-29', 12), p('2026-12-15', 1)], ['2027-02-28', '2027-02-28', '2029-02-28', '2027-01-15']);
});
