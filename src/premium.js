// Premium: hebt die Grenzen der KI-Funktionen auf (src/grenzen.js), alles andere ist kostenlos (ADR-0021). Gekauft wird über Mollie. Mollie erfährt Betrag,
// Vertragsnummer und was die Person dort selbst eingibt, nie Kennung, Adresse oder Einträge.
// Eine zweite Kaufquelle, etwa ein App Store, legt eigene Zeilen in kaeufe mit anderer quelle an. voll() fragt nicht, woher eine Zeile kommt.
import '../public/bedingungen.js';
import { Fehler, b64, unb64, hmac, adressHash, mailDa, sende, adresse, zahl, JE_ADRESSE_STUNDE, JE_IP_STUNDE } from './anmeldung.js';
import { brief } from './mail.js';

const TAG = 864e5, STUNDE = 36e5, B = globalThis.Bedingungen, te = new TextEncoder();
export const MONATE = { monat: 1, jahr: 12 };
// Eine Lastschrift braucht einige Tage, und Mollie versucht es bei einem Fehlschlag bis zu fünfmal. So lange bleibt das Monatsabo an
const KULANZ = 10 * TAG;
// Vierzehn Tage, der Tag des Vertrags zählt nicht mit. Ein Tag mehr, damit die Uhrzeit niemandem schadet
export const WIDERRUF = 15 * TAG;
// So kurz vor dem Ende lassen sich die nächsten 12 Monate schon kaufen, sie hängen sich an
const VORHER = 35 * TAG;

export const TABELLEN = [
  // Ein Vertrag je Zeile, id ist die Vertragsnummer. stand: offen (noch nicht bezahlt), aktiv, gekuendigt (läuft bis bis), widerrufen, beendet.
  // kunde ist die Kennung bei Mollie und steht nur da, solange dort etwas aufzuräumen ist. erstatten: Zahlung, die zurückgeht.
  // adresse ist ein HMAC, damit man auch nur mit der E-Mail kündigen kann. mail ist die verschlüsselte Adresse, bis die Bestätigung verschickt ist.
  // nutzer '' heißt: Das Konto ist gelöscht, die Zeile verschwindet bald (raeume)
  "CREATE TABLE IF NOT EXISTS kaeufe(id TEXT PRIMARY KEY, nutzer TEXT NOT NULL, quelle TEXT NOT NULL, plan TEXT NOT NULL, betrag TEXT NOT NULL, stand TEXT NOT NULL, t INTEGER NOT NULL, bis INTEGER NOT NULL DEFAULT 0, zum INTEGER, kunde TEXT, zahlung TEXT, abo TEXT, erstatten TEXT, adresse TEXT, mail TEXT, sprache TEXT NOT NULL DEFAULT 'de')",
  'CREATE INDEX IF NOT EXISTS kaeufe_nutzer ON kaeufe(nutzer)',
  'CREATE INDEX IF NOT EXISTS kaeufe_adresse ON kaeufe(adresse)',
  // Wer Premium ohne Kauf hat: von Anfang an dabei oder geschenkt (src/geschenk.js). Ohne bis gilt es dauerhaft
  'CREATE TABLE IF NOT EXISTS premium_frei(nutzer TEXT PRIMARY KEY, bis INTEGER, geschenk INTEGER NOT NULL DEFAULT 0)',
];

/* ---------- Einstellung ---------- */
const geldOk = x => /^\d{1,3}\.\d\d$/.test(x || '') && +x > 0;
export const preise = env => geldOk(env.PREMIUM_MONAT) && geldOk(env.PREMIUM_JAHR) ? { monat: env.PREMIUM_MONAT, jahr: env.PREMIUM_JAHR } : null;
// Name, Straße, Ort und E-Mail in vier Zeilen, wie das Secret IMPRESSUM der Webseite
export function anbieter(env) {
  const [name, strasse, ort, mail, ...rest] = (env.ANBIETER || '').split('\n').map(z => z.trim()).filter(Boolean);
  return mail?.includes('@') && !rest.length ? { name, strasse, ort, mail } : null;
}
// Erst wenn wirklich alles da ist, gibt es Grenzen. Sonst käme man an welche, ohne Premium kaufen zu können
export const an = env => env.PREMIUM === '1' && !!env.MOLLIE_KEY && !!preise(env) && !!anbieter(env) && mailDa(env);
// Wie viel KI es gibt, gezählt wird in src/grenzen.js. tage: Testphase. tipps: Rückblicke mit Empfehlungen je Woche. erzaehlen und mahlzeit: je Tag. Diese drei gelten nur in 'basis'.
// alles: Aufrufe je Tag in jeder Stufe, auch mit Premium, gegen Missbrauch
export const STANDARD = { tage: 14, tipps: 1, erzaehlen: 1, mahlzeit: 20, alles: 200 };
// Das Secret KI_GRENZEN ändert einzelne Zahlen, etwa {"erzaehlen":2}. Was keine brauchbare Zahl ist, bleibt beim Standard
export function grenzen(env) {
  let x; try { x = JSON.parse(env.KI_GRENZEN || '{}'); } catch (_) { console.error('KI_GRENZEN ist kein JSON'); }
  return Object.fromEntries(Object.entries(STANDARD).map(([k, v]) => [k, Number.isInteger(x?.[k]) && x[k] >= 0 && x[k] <= 1e4 ? x[k] : v]));
}
// Kündigen und Widerrufen gehen weiter, auch wenn der Verkauf wieder aus ist
export const kuendbar = env => !!env.MOLLIE_KEY && mailDa(env);

/* ---------- Mollie ---------- */
async function mollie(env, m, pfad, body, einmal) {
  const r = await (env.HOLE || fetch)('https://api.mollie.com/v2' + pfad, {
    method: m, headers: { authorization: 'Bearer ' + env.MOLLIE_KEY, ...(body && { 'content-type': 'application/json' }), ...(einmal && { 'idempotency-key': einmal }) },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) { console.error('Mollie:', m, pfad.split('/')[1], r.status); throw Object.assign(new Fehler(503, 'mollie'), { mollie: r.status }); } // nur der Status, nie Kennungen
  return r.status === 204 ? null : r.json();
}
const euro = value => ({ currency: 'EUR', value }), weg = e => { if (![404, 410].includes(e.mollie)) throw e; };

/* ---------- Zeit ---------- */
// n Monate weiter. Den 31. gibt es nicht überall, dann ist es der letzte Tag des Monats, so rechnet auch Mollie
export function plus(t, n) {
  const d = new Date(t), tag = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(tag, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return +d;
}
const datum = (t, en, uhr) => new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'long', ...(uhr && { timeStyle: 'long' }) }).format(t);

/* ---------- Wer hat Premium ---------- */
const GILT = `stand IN ('aktiv','gekuendigt') AND bis + CASE WHEN stand='aktiv' AND plan='monat' THEN ${KULANZ} ELSE 0 END > ?2`;
// Beim ersten Mal, wenn Premium an ist, behalten alle die KI kostenlos und ohne Grenzen, die es bis dahin gab
export async function starte(db) {
  if (await db.prepare("SELECT 1 da FROM schluessel WHERE name='premium'").first('da')) return;
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO premium_frei(nutzer) SELECT id FROM personen WHERE NOT EXISTS(SELECT 1 FROM schluessel WHERE name='premium')"),
    db.prepare("INSERT OR IGNORE INTO schluessel VALUES('premium',?)").bind(new Date().toISOString()),
  ]);
}
export async function voll(env, ich, jetzt = Date.now()) {
  if (!an(env)) return true;
  await starte(env.DB);
  return !!await env.DB.prepare(`SELECT 1 da FROM (SELECT 1) WHERE EXISTS(SELECT 1 FROM premium_frei WHERE nutzer=?1 AND coalesce(bis, ?2+1)>?2) OR EXISTS(SELECT 1 FROM kaeufe WHERE nutzer=?1 AND ${GILT})`).bind(ich, jetzt).first('da');
}
// Bis wann Premium ohne Kauf gilt: 0 gar nicht, Infinity dauerhaft
const frei = (db, ich) => db.prepare('SELECT bis, geschenk FROM premium_frei WHERE nutzer=?').bind(ich).first();
export const freiBis = async (db, ich) => { const f = await frei(db, ich); return f ? f.bis ?? Infinity : 0; };
export const gueltige = async (db, ich, jetzt) => (await db.prepare(`SELECT * FROM kaeufe WHERE nutzer=?1 AND ${GILT} ORDER BY bis DESC`).bind(ich, jetzt).all()).results;
// Ein laufendes Monatsabo oder noch viel Zeit, auch geschenkte: Dann wäre ein zweiter Kauf doppelt bezahlt
const genug = (l, fb, jetzt) => fb > jetzt + VORHER || l.some(k => k.stand === 'aktiv' && k.plan === 'monat' || k.bis > jetzt + VORHER);
export async function status(env, ich, jetzt = Date.now()) {
  const l = await gueltige(env.DB, ich, jetzt), k = l[0], f = await frei(env.DB, ich), fb = f ? f.bis ?? Infinity : 0;
  return {
    kaufbar: an(env) && !genug(l, fb, jetzt), preise: preise(env), anbieter: anbieter(env),
    frei: fb > jetzt ? { geschenk: !!f.geschenk, bis: f.bis } : null,
    wartet: !!await env.DB.prepare("SELECT 1 da FROM kaeufe WHERE nutzer=? AND stand='offen' AND zahlung IS NOT NULL AND t>?").bind(ich, jetzt - STUNDE).first('da'),
    // Auch nach der Stunde, in der die App auf die Zahlung wartet, kann eine Bestellung noch bezahlt werden
    offen: !!await env.DB.prepare("SELECT 1 da FROM kaeufe WHERE nutzer=? AND stand='offen' LIMIT 1").bind(ich).first('da'),
    vertrag: k ? { nummer: k.id, plan: k.plan, stand: k.zum ? 'gekuendigt' : k.stand, bis: ende(k) } : null,
  };
}

/* ---------- Kaufen ---------- */
// Für die Bestätigung nach der Zahlung. Bis dahin liegt die Adresse nur verschlüsselt in der Datenbank
const mailSchluessel = async env => crypto.subtle.importKey('raw', unb64(await hmac(env, 'kaufmail')), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function verschliesse(env, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await mailSchluessel(env), te.encode(text))); }
async function oeffne(env, zu) { const [iv, x] = zu.split('.').map(unb64); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await mailSchluessel(env), x)); }
export const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', nummer = () => 'P-' + [...crypto.getRandomValues(new Uint8Array(10))].map(b => ZEICHEN[b & 31]).join('');
// Auf dem Kontoauszug steht nichts über die App
const zweck = (k, en) => k.plan === 'monat' ? `Premium ${en ? '1 month' : '1 Monat'} ${k.id}` : `Premium 12 ${en ? 'months' : 'Monate'} ${k.id}`;
// Aus der Bestellung wurde nichts. Daran, dass zahlung fehlt, erkennt gescheitert das später
const beende = (db, id) => db.prepare("UPDATE kaeufe SET stand='beendet', nutzer='', adresse=NULL, mail=NULL, zahlung=NULL WHERE id=? AND stand='offen'").bind(id).run();

export async function kaufe(env, ich, body, origin, en, jetzt = Date.now()) {
  const db = env.DB, p = preise(env);
  if (!an(env)) throw new Fehler(503, 'aus');
  if (!Object.hasOwn(MONATE, body.plan) || body.alter !== true) throw new Fehler(400, 'daten');
  if (body.preis !== p[body.plan]) throw new Fehler(409, 'preis'); // Bestellt wird nur, was die Person gesehen hat
  const email = adresse(body.email);
  await starte(db);
  if (genug(await gueltige(db, ich, jetzt), await freiBis(db, ich), jetzt)) throw new Fehler(409, 'schon da');
  // Ein altes Monatsabo, bei dem die Zahlung ausblieb: bei Mollie beenden, sonst bucht es neben dem neuen weiter
  await db.prepare("UPDATE kaeufe SET stand='beendet' WHERE nutzer=? AND stand='aktiv' AND plan='monat'").bind(ich).run();
  const k = { id: nummer(), plan: body.plan, betrag: p[body.plan] };
  await db.prepare("INSERT INTO kaeufe(id, nutzer, quelle, plan, betrag, stand, t, adresse, mail, sprache) VALUES(?,?,'mollie',?,?,'offen',?,?,?,?)").bind(k.id, ich, k.plan, k.betrag, jetzt, await adressHash(env, email), await verschliesse(env, email), en ? 'en' : 'de').run();
  try {
    // Nur das Monatsabo braucht einen Kunden bei Mollie, daran hängt die Erlaubnis zum Abbuchen
    let kunde = null;
    if (k.plan === 'monat') { kunde = (await mollie(env, 'POST', '/customers', { metadata: { kauf: k.id } })).id; await db.prepare('UPDATE kaeufe SET kunde=? WHERE id=?').bind(kunde, k.id).run(); }
    const z = await mollie(env, 'POST', '/payments', {
      amount: euro(k.betrag), description: zweck(k, en), locale: en ? 'en_GB' : 'de_DE', redirectUrl: origin + '/?premium=' + k.id, webhookUrl: origin + '/api/mollie',
      metadata: { kauf: k.id }, ...(kunde && { customerId: kunde, sequenceType: 'first' }),
    }), url = z._links?.checkout?.href;
    if (!url) throw new Fehler(503, 'mollie');
    await db.prepare('UPDATE kaeufe SET zahlung=? WHERE id=?').bind(z.id, k.id).run();
    return { url };
  } catch (e) { await beende(db, k.id); throw e instanceof Fehler ? e : new Fehler(503, 'mollie'); }
}

/* ---------- Was Mollie meldet ---------- */
const lies = (db, id) => db.prepare('SELECT * FROM kaeufe WHERE id=?').bind(String(id)).first();
const rest = p => p.amountRemaining ? +p.amountRemaining.value : +(p.amountRefunded?.value || 0) ? 0 : +p.amount.value;
async function erstatte(env, p) {
  if (rest(p) > 0) await mollie(env, 'POST', `/payments/${p.id}/refunds`, { amount: euro(rest(p).toFixed(2)), description: p.description }, 'zurueck-' + p.id);
}
// Mollie nennt nur die Kennung einer Zahlung, der Stand wird immer dort geholt. Darf beliebig oft für dieselbe Zahlung laufen.
// Ein Fehler heißt für Mollie: später nochmal
export async function verbuche(env, id, origin, jetzt = Date.now()) {
  if (!/^tr_\w{1,60}$/.test(id)) return;
  const db = env.DB, p = await mollie(env, 'GET', '/payments/' + id).catch(weg), k = p?.metadata?.kauf && await lies(db, p.metadata.kauf);
  if (!k) { if (p?.status === 'paid') console.error('Mollie: Zahlung ohne Kauf'); return; }
  const erste = p.sequenceType !== 'recurring', zu = () => db.prepare("UPDATE kaeufe SET stand='beendet', mail=NULL WHERE id=? AND stand<>'widerrufen'").bind(k.id).run();
  // Zurückgebucht, oder der Betreiber hat die erste Zahlung ganz erstattet: Dann ist auch Premium vorbei
  if (+(p.amountChargedBack?.value || 0) > 0 || p.status === 'paid' && erste && k.stand !== 'offen' && !rest(p)) return zu();
  if (['failed', 'expired', 'canceled'].includes(p.status)) return erste ? beende(db, k.id) : undefined;
  if (p.status !== 'paid') return;
  if (['widerrufen', 'beendet'].includes(k.stand)) return erstatte(env, p); // Geld für etwas, das es nicht mehr gibt
  if (!erste) return void await db.prepare('UPDATE kaeufe SET bis=max(bis, ?) WHERE id=?').bind(plus(p.createdAt, 1), k.id).run();
  if (k.stand === 'offen') {
    const l = await gueltige(db, k.nutzer, jetzt), fb = await freiBis(db, k.nutzer);
    if (genug(l, fb, jetzt)) { await zu(); return erstatte(env, p); } // zwei Bestellungen zugleich bezahlt, oder inzwischen geschenkt bekommen
    const bis = plus(Math.max(jetzt, fb, ...l.map(x => x.bis)), MONATE[k.plan]);
    // Nur einer gewinnt, wenn die Meldung doppelt kommt
    if ((await db.prepare("UPDATE kaeufe SET stand='aktiv', t=?, bis=? WHERE id=? AND stand='offen'").bind(jetzt, bis, k.id).run()).meta.changes !== 1) return;
    await bestaetige(env, await lies(db, k.id)).catch(() => {}); // sonst holt raeume es nach
    await melde(env, 'Neuer Kauf', `Vertrag ${k.id}: ${k.plan === 'monat' ? 'Monatsabo' : '12 Monate'} für ${geld(k)}, bezahlt bis ${datum(bis)}.`);
  }
  const n = await lies(db, k.id);
  if (n.plan === 'monat' && n.stand === 'aktiv' && !n.abo) await legeAboAn(env, n, origin);
}
async function legeAboAn(env, k, origin) {
  const pfad = `/customers/${k.kunde}/subscriptions`;
  const abo = await mollie(env, 'POST', pfad, { amount: euro(k.betrag), interval: '1 month', startDate: new Date(k.bis).toISOString().slice(0, 10), description: zweck(k, k.sprache === 'en'), webhookUrl: origin + '/api/mollie', metadata: { kauf: k.id } }, 'abo-' + k.id)
    // Gibt es das Abo schon, lehnt Mollie dieselbe Beschreibung ab. Dann ist es das vorhandene
    .catch(async e => { const da = [409, 422].includes(e.mollie) && (await mollie(env, 'GET', pfad))?._embedded?.subscriptions?.find(a => ['active', 'pending'].includes(a.status)); if (da) return da; throw e; });
  await env.DB.prepare('UPDATE kaeufe SET abo=? WHERE id=?').bind(abo.id, k.id).run();
}
// Nach der Rückkehr von Mollie sofort nachsehen, statt auf die Meldung zu warten
export async function pruefe(env, ich, origin, nr = '', jetzt = Date.now()) {
  const { results } = await env.DB.prepare("SELECT zahlung FROM kaeufe WHERE nutzer=? AND stand='offen' AND zahlung IS NOT NULL ORDER BY id=? DESC, t DESC LIMIT 3").bind(ich, typeof nr === 'string' ? nr : '').all();
  for (const { zahlung } of results) await verbuche(env, zahlung, origin, jetzt).catch(e => console.error('Premium prüfen:', e?.name));
}
// Ob aus dieser Bestellung nichts wurde, weil die Zahlung scheiterte, ablief oder abgebrochen wurde. So eine Zeile hinterlässt nur beende.
// Bezahlt und erstattet zählt nicht, auch nicht nach dem Löschen des Kontos
export const gescheitert = async (db, nr) => typeof nr === 'string' && !!await db.prepare("SELECT 1 da FROM kaeufe WHERE id=? AND stand='beendet' AND nutzer='' AND zahlung IS NULL").bind(nr).first('da');

/* ---------- Mails ---------- */
const SEITE = 'https://app.sympti.de/kuendigen';
// Kurze Nachricht an den Betreiber über Kauf, Kündigung und Widerruf, ohne Name und Adresse der Person. Kommt sie nicht an, geht alles trotzdem weiter
const geld = k => k.betrag.replace('.', ',') + ' €';
const melde = async (env, titel, ...teile) => { const a = anbieter(env); if (a) await sende(env, a.mail, `Premium: ${titel}`, ...brief('de', titel, teile)).catch(() => {}); };
async function bestaetige(env, k) {
  if (!k.mail) return;
  const a = anbieter(env), en = k.sprache === 'en'; if (!a) throw new Fehler(503, 'aus');
  // Es gilt der Preis dieser Bestellung, auch wenn er sich inzwischen geändert hat
  const p = { ...preise(env), [k.plan]: k.betrag }, bis = datum(k.bis, en);
  const X = (d, e) => en ? e : d;
  await sende(env, await oeffne(env, k.mail), X(`Deine Bestellung ${k.id}`, `Your order ${k.id}`), ...brief(X('de', 'en'), 'Symptide Premium', [
    X('Danke, deine Zahlung ist da.', 'Thank you, your payment has arrived.'),
    { zeilen: [[X('Vertragsnummer', 'Contract number'), k.id], ['Symptide Premium', B.preis(k.plan, p, en)], [X('Bestellt am', 'Ordered on'), datum(k.t, en)],
      [k.plan === 'monat' ? X('Nächste Zahlung', 'Next payment') : X('Läuft bis', 'Runs until'), bis]] },
    B.kurz(k.plan, en),
    { satz: X('Heb diese Mail auf. Mit der Vertragsnummer oder dieser E-Mail-Adresse kannst du ohne Anmeldung kündigen oder widerrufen', 'Keep this email. With the contract number or this email address you can cancel or withdraw without signing in'), link: SEITE },
    { abschnitte: B.text(a, p, en, grenzen(env).alles) },
  ]));
  await env.DB.prepare('UPDATE kaeufe SET mail=NULL WHERE id=?').bind(k.id).run();
}

/* ---------- Kündigen und Widerrufen, ohne Anmeldung ---------- */
// Wann der Vertrag endet: am Ende des bezahlten Zeitraums, oder dessen, in dem der gewünschte Tag liegt
function ende(k) { let b = k.bis; if (k.plan === 'monat' && k.zum) for (let n = 1; b < k.zum; n++) b = plus(k.bis, n); return b; }
const ARTEN = { ordentlich: ['Ordentliche Kündigung', 'Ordinary cancellation'], wichtig: ['Kündigung aus wichtigem Grund', 'Cancellation for good cause'], widerruf: ['Widerruf', 'Withdrawal'] };
// Wer die Nummer mit dem Wort davor kopiert („Vertrag P-…“), meint trotzdem die Nummer
const NUMMER = new RegExp(`\\bP-[${ZEICHEN}]{10}\\b`);
// Die Antwort ist immer gleich, ob es den Vertrag gibt oder nicht. Was daraus wird, steht nur in der Mail an die angegebene Adresse:
// Sonst könnte jeder ausprobieren, wer Symptide nutzt. Name und Grund werden nicht gespeichert
export async function kuendige(env, body, ip, jetzt = Date.now()) {
  if (!kuendbar(env)) throw new Fehler(503, 'aus');
  const db = env.DB, en = body.sprache === 'en', text = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '', art = body.art;
  if (!Object.hasOwn(ARTEN, art)) throw new Fehler(400, 'daten');
  const email = adresse(body.email), wer = await adressHash(env, email), ipHash = await hmac(env, 'ip|' + ip), roh = text(body.nummer, 40).toUpperCase(), nr = roh.match(NUMMER)?.[0] || roh, name = text(body.name, 100), grund = art === 'wichtig' ? text(body.grund, 1000) : '';
  const wunsch = art === 'ordentlich' && /^\d{4}-\d\d-\d\d$/.test(body.zum || '') ? Date.parse(body.zum) || 0 : 0, zum = wunsch < plus(jetzt, 60) ? wunsch : 0;
  if (await zahl(db, 'e|' + wer, jetzt - STUNDE) >= JE_ADRESSE_STUNDE || await zahl(db, 'i|' + ipHash, jetzt - STUNDE) >= JE_IP_STUNDE) throw new Fehler(429, 'zu oft');
  await db.batch(['e|' + wer, 'i|' + ipHash].map(w => db.prepare('INSERT INTO zaehler VALUES(?,?)').bind(w, jetzt)));
  const LAEUFT = "stand IN ('aktiv','gekuendigt')", k = nr && await db.prepare(`SELECT * FROM kaeufe WHERE id=? AND ${LAEUFT}`).bind(nr).first() || await db.prepare(`SELECT * FROM kaeufe WHERE adresse=? AND ${LAEUFT} ORDER BY t DESC LIMIT 1`).bind(wer).first();
  let was, info; // info: für den Betreiber, nur wenn sich etwas geändert hat. Rückzahlung und Ende bei Mollie erledigt raeume innerhalb einer Minute
  if (!k) was = en ? 'We did not find a running contract with these details. We will check it and get back to you.' : 'Mit diesen Angaben haben wir keinen laufenden Vertrag gefunden. Wir prüfen das und melden uns.';
  else if (art === 'widerruf' && jetzt < k.t + WIDERRUF) {
    await db.prepare(`UPDATE kaeufe SET stand='widerrufen', erstatten=zahlung WHERE id=? AND ${LAEUFT}`).bind(k.id).run();
    info = ['Widerruf', `Vertrag ${k.id} ist widerrufen. ${geld(k)} gehen von selbst zurück.`];
    was = en ? `Contract ${k.id} is withdrawn, Premium has ended. We pay back the full amount the way you paid.` : `Der Vertrag ${k.id} ist widerrufen, Premium ist beendet. Du bekommst den vollen Betrag auf dem Weg zurück, auf dem du gezahlt hast.`;
  } else {
    const spaeter = k.plan === 'monat' && k.stand === 'aktiv' && zum > k.bis;
    await db.prepare(`UPDATE kaeufe SET ${spaeter ? 'zum=?2' : "stand='gekuendigt', zum=NULL"} WHERE id=?1 AND ${LAEUFT}`).bind(...(spaeter ? [k.id, zum] : [k.id])).run();
    const bis = ende({ ...k, zum: spaeter ? zum : 0 }), tag = datum(bis, en);
    if (spaeter ? zum !== k.zum : k.stand === 'aktiv') info = ['Kündigung', `Vertrag ${k.id} ist gekündigt und endet am ${datum(bis)}.`];
    was = (art === 'widerruf' ? en ? 'The withdrawal period of 14 days is over, so we treat this as a cancellation. ' : 'Die Widerrufsfrist von 14 Tagen ist vorbei, darum behandeln wir das als Kündigung. ' : '')
      + (en ? `Contract ${k.id} is cancelled and ends on ${tag}. Premium stays on until then.` : `Der Vertrag ${k.id} ist gekündigt und endet am ${tag}. Bis dahin bleibt Premium an.`)
      + (art === 'wichtig' ? en ? ' We will check your reason and get back to you.' : ' Deinen Grund prüfen wir und melden uns.' : '');
  }
  const titel = ARTEN[art][+en], betreff = en ? `Confirmation: ${titel}` : `Bestätigung: ${titel}`;
  const zeilen = [[en ? 'Received on' : 'Eingegangen am', datum(jetzt, en, true)], [en ? 'Type' : 'Art', titel], ['Name', name], [en ? 'Contract number' : 'Vertragsnummer', nr], [en ? 'End requested' : 'Gewünschtes Ende', zum && datum(zum, en)], [en ? 'Reason' : 'Grund', grund]].filter(z => z[1]);
  let mail = true;
  try { await sende(env, email, betreff, ...brief(en ? 'en' : 'de', betreff, [was, { titel: en ? 'Your statement' : 'Deine Erklärung', zeilen }])); } catch (_) { mail = false; }
  // Was ein Mensch ansehen muss, geht mit allen Angaben an den Betreiber, sonst nur, dass sich etwas geändert hat
  if (!k || art === 'wichtig') await melde(env, ARTEN[art][0], was, { zeilen: [...zeilen, ['E-Mail', email]] }); else if (info) await melde(env, ...info);
  return { eingang: new Date(jetzt).toISOString(), mail };
}

/* ---------- Aufräumen ---------- */
// Beim Löschen des Kontos: Die Zeile verliert sofort jeden Bezug zur Person und bleibt nur, bis bei Mollie alles beendet ist
export const kontoWeg = (db, ich, jetzt = Date.now()) => [
  db.prepare("UPDATE kaeufe SET nutzer='', adresse=NULL, mail=NULL, stand=CASE WHEN stand='widerrufen' THEN stand ELSE 'beendet' END, t=? WHERE nutzer=?").bind(jetzt, ich),
  db.prepare('DELETE FROM premium_frei WHERE nutzer=?').bind(ich),
];
// Läuft jede Minute und holt nach, was bei Mollie oder an Mails noch aussteht. Klappt etwas nicht, kommt es wieder dran
export async function raeume(env, jetzt = Date.now()) {
  if (!env.MOLLIE_KEY) return;
  const db = env.DB, je = async (sql, w, f) => { for (const k of (await db.prepare(sql).bind(...w).all()).results) await f(k).catch(e => console.error('Premium:', e?.name, e?.fehler || '')); };
  await db.batch([
    db.prepare("UPDATE kaeufe SET stand='gekuendigt' WHERE stand='aktiv' AND zum<=bis"),
    db.prepare("UPDATE kaeufe SET stand='beendet', nutzer='', adresse=NULL, mail=NULL WHERE stand='offen' AND t<?").bind(jetzt - 30 * TAG),
    // So lange kann von Mollie noch eine Zahlung zu einem gelöschten Konto kommen, die zurückmuss. t ist dort der Tag der Löschung
    db.prepare("DELETE FROM kaeufe WHERE nutzer='' AND kunde IS NULL AND erstatten IS NULL AND t<?").bind(jetzt - 60 * TAG),
    db.prepare("UPDATE kaeufe SET mail=NULL WHERE mail IS NOT NULL AND stand<>'offen' AND t<?").bind(jetzt - 2 * TAG),
  ]);
  // Mit dem Kunden enden bei Mollie auch sein Abo und die Erlaubnis zum Abbuchen
  await je("SELECT id, kunde FROM kaeufe WHERE kunde IS NOT NULL AND stand IN ('gekuendigt','widerrufen','beendet') LIMIT 20", [], async k => {
    await mollie(env, 'DELETE', '/customers/' + k.kunde).catch(weg); await db.prepare('UPDATE kaeufe SET kunde=NULL WHERE id=?').bind(k.id).run();
  });
  await je('SELECT id, erstatten FROM kaeufe WHERE erstatten IS NOT NULL LIMIT 20', [], async k => {
    await erstatte(env, await mollie(env, 'GET', '/payments/' + k.erstatten)); await db.prepare('UPDATE kaeufe SET erstatten=NULL WHERE id=?').bind(k.id).run();
  });
  if (Math.floor(jetzt / 6e4) % 15 === 0) await je("SELECT * FROM kaeufe WHERE mail IS NOT NULL AND stand<>'offen' LIMIT 20", [], k => bestaetige(env, k));
}
