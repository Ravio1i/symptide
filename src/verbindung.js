// „Mit Symptide verbinden“ für andere Apps, siehe ADR-0025: OAuth 2.0 mit Einmalcode und PKCE. Die Person stimmt in Symptide zu,
// die App bekommt danach einen eigenen Schlüssel nur für diese Person. In der Datenbank stehen Code und Schlüssel nur als Prüfwert.
// Der Schlüssel darf allein, was POST /api/unslip kann: Einträge aus Unslip schreiben und löschen, nichts lesen.
import { hash, zufall, Fehler } from './anmeldung.js';

const MINUTE = 6e4, RECHT = 'eintraege:schreiben';
export const TABELLEN = [
  // Je Person und App höchstens eine Verbindung. schluessel ist der SHA-256 des Schlüssels
  'CREATE TABLE IF NOT EXISTS verbindungen(schluessel TEXT PRIMARY KEY, nutzer TEXT NOT NULL, app TEXT NOT NULL, seit INTEGER NOT NULL, UNIQUE(nutzer, app))',
  // Einmalcodes nach der Zustimmung, eine Minute gültig. pruefung ist die code_challenge der App
  'CREATE TABLE IF NOT EXISTS freigaben(code TEXT PRIMARY KEY, nutzer TEXT NOT NULL, app TEXT NOT NULL, ziel TEXT NOT NULL, pruefung TEXT NOT NULL, bis INTEGER NOT NULL)',
];
// Wohin es nach der Zustimmung zurückgeht, steht fest in wrangler.jsonc, je Umgebung genau eine Adresse. Ohne sie gibt es keine Verbindung
const ziel = (env, app) => app === 'unslip' && env.UNSLIP_ZIEL || null;
const CHALLENGE = /^[\w-]{43}$/, STATE = /^[\w.~-]{16,200}$/;
const zurueck = (adresse, felder) => { const u = new URL(adresse); for (const [k, v] of Object.entries(felder)) u.searchParams.set(k, v); return u.href; };

// Schritt 1, aufgerufen vom Browser: prüft die Anfrage und führt in die App, die nach der Zustimmung fragt. Stimmt die App oder die Rückkehradresse nicht,
// geht es nie dorthin zurück. Die Angaben stehen hinter dem #, so landen sie weder im Protokoll noch im Zwischenspeicher
export function anfrage(env, url) {
  const p = url.searchParams, app = p.get('client_id'), adresse = ziel(env, app), state = p.get('state') || '';
  if (!adresse || p.get('redirect_uri') !== adresse || !STATE.test(state)) return '/#verbinden=fehler';
  if (p.get('response_type') !== 'code') return zurueck(adresse, { error: 'unsupported_response_type', state });
  if (p.get('code_challenge_method') !== 'S256' || !CHALLENGE.test(p.get('code_challenge') || '')) return zurueck(adresse, { error: 'invalid_request', state });
  return '/#' + new URLSearchParams({ verbinden: app, state, challenge: p.get('code_challenge') });
}
// Schritt 2: Antwort der Person. Liefert die Adresse, zu der die App im Browser zurückgeht. Geprüft wird alles noch einmal, denn hierher kommt es aus dem Browser
function geprueft(env, { app, state, challenge }) {
  const adresse = ziel(env, app);
  if (!adresse || typeof state !== 'string' || !STATE.test(state) || typeof challenge !== 'string' || !CHALLENGE.test(challenge)) throw new Fehler(400, 'daten');
  return adresse;
}
export const lehneAb = (env, body) => ({ url: zurueck(geprueft(env, body), { error: 'access_denied', state: body.state }) });
export async function stimmeZu(env, ich, body, jetzt = Date.now()) {
  const adresse = geprueft(env, body), code = zufall(32);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM freigaben WHERE bis<? OR nutzer=? AND app=?').bind(jetzt, ich, body.app),
    env.DB.prepare('INSERT INTO freigaben VALUES(?,?,?,?,?,?)').bind(await hash(code), ich, body.app, adresse, body.challenge, jetzt + MINUTE),
  ]);
  return { url: zurueck(adresse, { code, state: body.state }) };
}
// Schritt 3, vom Server der App: tauscht den Code gegen den Schlüssel. Ein Code gilt einmal, auch ein falscher Versuch verbraucht ihn.
// Liefert [Status, Antwort] mit den Namen aus RFC 6749. Eine neue Verbindung ersetzt die alte
export async function tausche(env, p, jetzt = Date.now()) {
  const db = env.DB, code = p.get('code'), nein = error => [400, { error }];
  if (p.get('grant_type') !== 'authorization_code') return nein('unsupported_grant_type');
  if (!code || !/^[\w.~-]{43,128}$/.test(p.get('code_verifier') || '')) return nein('invalid_request');
  const id = await hash(code), z = await db.prepare('SELECT f.nutzer, f.app, f.ziel, f.pruefung, f.bis FROM freigaben f JOIN personen p ON p.id=f.nutzer WHERE f.code=?').bind(id).first();
  if (!z || (await db.prepare('DELETE FROM freigaben WHERE code=?').bind(id).run()).meta.changes !== 1) return nein('invalid_grant');
  if (z.bis <= jetzt || p.get('client_id') !== z.app || p.get('redirect_uri') !== z.ziel || await hash(p.get('code_verifier')) !== z.pruefung) return nein('invalid_grant');
  const schluessel = zufall(32);
  await db.batch([
    db.prepare('DELETE FROM verbindungen WHERE nutzer=? AND app=?').bind(z.nutzer, z.app),
    db.prepare('INSERT INTO verbindungen VALUES(?,?,?,?)').bind(await hash(schluessel), z.nutzer, z.app, jetzt),
    // Wer neu verbindet, will die Einträge auch sehen: Ein früher ausgeschalteter Schalter geht wieder an
    db.prepare("UPDATE eintraege SET data=json_set(data, '$.an', json('true')) WHERE nutzer=? AND path=?").bind(z.nutzer, 'meta/' + z.app),
  ]);
  return [200, { access_token: schluessel, token_type: 'Bearer', scope: RECHT }];
}
// Trennen von der anderen App aus. Die Antwort verrät nie, ob es den Schlüssel gab (RFC 7009)
export const widerrufe = async (db, schluessel) => { if (schluessel) await db.prepare('DELETE FROM verbindungen WHERE schluessel=?').bind(await hash(schluessel)).run(); };
// Trennen in Symptide. Danach nimmt der Server auch über den gemeinsamen Schlüssel von früher nichts mehr für diese Person an
export const trenne = (db, ich, app) => db.batch([...kontoWeg(db, ich, app), ...(app === 'unslip' ? [db.prepare('UPDATE personen SET unslip=0 WHERE id=?').bind(ich)] : [])]);
export const kontoWeg = (db, ich, app = null) => ['verbindungen', 'freigaben'].map(t => db.prepare(`DELETE FROM ${t} WHERE nutzer=?1 AND (?2 IS NULL OR app=?2)`).bind(ich, app));

export const wem = async (db, app, schluessel) => schluessel ? db.prepare('SELECT v.nutzer FROM verbindungen v JOIN personen p ON p.id=v.nutzer WHERE v.schluessel=? AND v.app=?').bind(await hash(schluessel), app).first('nutzer') : null;
export const seit = (db, ich, app) => db.prepare('SELECT seit FROM verbindungen WHERE nutzer=? AND app=?').bind(ich, app).first('seit');
