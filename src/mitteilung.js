// Mitteilungen zu fälligen Erinnerungen, über Web Push. Zugestellt werden sie vom Anbieter des Browsers (Apple, Google, Mozilla,
// Microsoft). Der Inhalt ist für das Gerät verschlüsselt, der Anbieter sieht nur, wann eine kommt. Warum so: ADR-0014
import '../public/zyklus.js';
import '../public/erinnern.js';

const te = new TextEncoder(), MIN = 6e4, FENSTER = 10 * MIN, LANG = 512;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, ES = { name: 'ECDSA', namedCurve: 'P-256' };

// Der Server schreibt nur an bekannte Zustelldienste, nie an eine beliebige Adresse
const DIENST = /^(?:[\w-]+\.push\.apple\.com|fcm\.googleapis\.com|(?:[\w-]+\.)?push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com)$/;
export function gueltig(x) {
  try {
    const u = new URL(x.endpoint), p = unb64(x.p256dh); new Intl.DateTimeFormat('en', { timeZone: x.zone });
    return typeof x.zone === 'string' && x.zone.length < 60 && x.endpoint.length < 1000 && u.protocol === 'https:' && !u.port && DIENST.test(u.hostname) && p.length === 65 && p[0] === 4 && unb64(x.auth).length === 16;
  } catch (_) { return false; }
}

// Mit diesem Schlüssel weist sich der Server beim Zustelldienst aus. Er entsteht beim ersten Mal selbst und liegt nur in der Datenbank
export async function schluessel(db) {
  const lies = () => db.prepare("SELECT wert FROM schluessel WHERE name='push'").first('wert');
  let w = await lies();
  if (!w) {
    const k = await crypto.subtle.generateKey(ES, true, ['sign', 'verify']);
    await db.prepare("INSERT OR IGNORE INTO schluessel VALUES('push',?)").bind(JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey))).run();
    w = await lies(); // zwei gleichzeitige Anfragen müssen denselben bekommen
  }
  const { kty, crv, x, y, d } = JSON.parse(w);
  return { jwk: { kty, crv, x, y, d }, offen: b64([4, ...unb64(x), ...unb64(y)]) };
}
async function ausweis({ jwk, offen }, endpoint) {
  const teil = o => b64(te.encode(JSON.stringify(o))), k = await crypto.subtle.importKey('jwk', jwk, ES, false, ['sign']);
  const t = teil({ typ: 'JWT', alg: 'ES256' }) + '.' + teil({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://github.com/trashures/symptide' });
  return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t)))}, k=${offen}`;
}

// RFC 8291: Nur das Gerät mit dem passenden Schlüssel kann lesen, was hier herauskommt.
async function verschluessle(text, { p256dh, auth }) {
  const paar = await crypto.subtle.generateKey(EC, true, ['deriveBits']), salz = crypto.getRandomValues(new Uint8Array(16));
  const ihr = unb64(p256dh), wir = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey));
  const geheim = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ihr, EC, false, []) }, paar.privateKey, 256);
  const hkdf = async (ikm, salt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
  const ikm = await hkdf(geheim, unb64(auth), new Uint8Array([...te.encode('WebPush: info\0'), ...ihr, ...wir]), 32);
  const cek = await hkdf(ikm, salz, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(ikm, salz, te.encode('Content-Encoding: nonce\0'), 12);
  // Aufgefüllt auf gleiche Länge, sonst verriete die Größe, ob ein Name darin steht
  const roh = te.encode(text), klar = new Uint8Array(Math.max(roh.length + 1, LANG)); klar.set(roh); klar[roh.length] = 2;
  const zu = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), klar));
  return new Uint8Array([...salz, 0, 0, 16, 0, wir.length, ...wir, ...zu]);
}

// Erinnerungen gelten in der Ortszeit des Geräts. wand macht aus einem Zeitpunkt die Uhrzeit, die dort an der Wand hängt.
// So rechnet erinnern.js hier genau wie in der App
const uhren = new Map();
function wand(t, zone) {
  if (!uhren.has(zone)) uhren.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const p = Object.fromEntries(uhren.get(zone).formatToParts(new Date(t)).map(x => [x.type, +x.value]));
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}
// seit: ab wann eine Erinnerung neu ist. Liefert null, wenn seitdem nichts dazukam, sonst alles, was gerade fällig ist
export function neuFaellig(meta, log, jetzt, seit, zone) {
  const w = t => t && wand(t, zone), m = Object.fromEntries(Object.entries(meta).filter(([, x]) => x).map(([id, x]) => [id, { ...x, ab: w(x.ab), heute: x.heute && { ...x.heute, bis: w(x.heute.bis) } }]));
  const l = globalThis.Erinnern.faellig(m, log.map(e => ({ ...e, t: w(e.t) })), w(jetzt)), von = w(seit);
  return l.some(x => x.seit > von) ? l : null;
}
const TEXT = { de: ['Du hast eine Erinnerung', 'Erinnerung', 'Erledigt'], en: ['You have a reminder', 'Reminder', 'Done'] };
// Ohne eigenes Einschalten steht nie ein Mittel in der Mitteilung
export function inhalt(l, offen, sprache) {
  const [neutral, titel, erledigt] = TEXT[sprache === 'en' ? 'en' : 'de'];
  // Der Knopf zum Abhaken kommt nur mit, wenn genau eine Erinnerung wartet und kein Eintrag dazugehört. Sein Wort
  // verrät nichts: „Erledigt“ passt auf ein Mittel wie auf alles andere (ADR-0014)
  // Kennung, Uhrzeit und Tag binden den Knopf an genau diese Erinnerung, ein späterer Tipp hakt keine andere ab
  const x = l[0], ja = l.length === 1 && !globalThis.Erinnern.istEintrag(x) && x.id && x.um && x.wann ? { ja: erledigt, id: String(x.id), um: x.um, tag: globalThis.Zyklus.tag(x.wann) } : {};
  if (!offen) return { titel: 'Symptide', text: neutral, ...ja };
  const text = l.map(x => x.name + (x.dose ? ' ' + x.dose : '')).join(', ');
  return { titel, text: text.length > 150 ? text.slice(0, 149) + '…' : text, ...ja };
}

// Verschlüsselt und schickt eine Mitteilung an ein Gerät. Liefert den Status des Zustelldienstes, 0 ohne Antwort
async function sende(db, p, was, hol) {
  let st = 0;
  try {
    const body = await verschluessle(JSON.stringify(was), p);
    st = (await hol(p.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), body, headers: { authorization: await ausweis(await schluessel(db), p.endpoint), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high' } })).status;
  } catch (e) { console.log('Mitteilung nicht gesendet', e?.name); }
  if (st === 404 || st === 410) await db.prepare('DELETE FROM push WHERE endpoint=?').bind(p.endpoint).run(); // das Gerät will keine mehr
  else if (st >= 300 && st !== 429 && st < 500) console.log('Mitteilung abgelehnt', st); // keine Adresse und kein Inhalt ins Protokoll
  return st;
}
// Testnachricht gleich nach dem Einschalten: So fällt sofort auf, wenn das Gerät nichts anzeigt. true heißt, der Zustelldienst hat sie angenommen
const TEST = { de: ['Es klappt', 'So sehen deine Erinnerungen aus.'], en: ['It works', 'This is what your reminders look like.'] };
export async function teste(db, nutzer, endpoint, hol = fetch) {
  const p = await db.prepare(`SELECT p.*, json_extract(m.data,'$.wert') sprache FROM push p LEFT JOIN eintraege m ON m.nutzer=p.nutzer AND m.path='meta/sprache' WHERE p.nutzer=? AND p.endpoint=?`).bind(nutzer, endpoint).first();
  if (!p) return false;
  const [titel, text] = TEST[p.sprache === 'en' ? 'en' : 'de'], st = await sende(db, p, { titel, text, art: 'test' }, hol);
  return st >= 200 && st < 300;
}

// Läuft jede Minute. Geschrieben wird nur, wenn wirklich etwas hinausgeht. Die Fassung der Einwilligung zählt hier absichtlich nicht: Nach einem neuen Text
// laufen Erinnerungen weiter, sonst fiele eine an ein Medikament still aus (Issue 141). Ein Widerruf löscht die Geräte aus push
export async function erinnere(env, jetzt = Date.now(), hol = fetch) {
  const db = env.DB;
  const { results } = await db.prepare(`SELECT p.*, e.data erinnern, json_extract(m.data,'$.wert') sprache FROM push p
    JOIN personen n ON n.id=p.nutzer JOIN sitzungen s ON s.id=p.sitzung AND s.nutzer=p.nutzer AND s.bis>?
    JOIN eintraege e ON e.nutzer=p.nutzer AND e.path='meta/erinnern' LEFT JOIN eintraege m ON m.nutzer=p.nutzer AND m.path='meta/sprache'`).bind(jetzt).all();
  const eins = async p => {
    const meta = JSON.parse(p.erinnern), seit = Math.max(p.bis, jetzt - FENSTER);
    if (!neuFaellig(meta, [], jetzt, seit, p.zone)) return; // spart fast immer den Blick in die Einträge
    const log = (await db.prepare("SELECT data FROM eintraege WHERE nutzer=? AND t>? AND path LIKE 'log/%' AND json_extract(data,'$.kind')='med'").bind(p.nutzer, new Date(jetzt - 26 * 36e5).toISOString()).all()).results.map(r => JSON.parse(r.data));
    const l = neuFaellig(meta, log, jetzt, seit, p.zone); if (!l) return;
    // Erst merken, dann senden: Laufen zwei Zeitpläne zugleich, kommt sie trotzdem nur einmal
    if (!(await db.prepare('UPDATE push SET bis=? WHERE endpoint=? AND bis=?').bind(jetzt, p.endpoint, p.bis).run()).meta.changes) return;
    const st = await sende(db, p, inhalt(l, p.offen, p.sprache), hol);
    if (!st || st === 429 || st >= 500) await db.prepare('UPDATE push SET bis=? WHERE endpoint=?').bind(p.bis, p.endpoint).run(); // in der nächsten Minute nochmal
  };
  await Promise.all(results.map(p => eins(p).catch(e => console.log('Mitteilung', e?.name))));
}
