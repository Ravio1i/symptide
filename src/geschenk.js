// Geschenkcodes: Der Betreiber schaltet damit Premium frei, ohne Mollie und ohne Zahlungsdaten (ADR-0021).
// Erstellen darf nur, wer in der Tabelle betreiber steht. Das Recht gilt nur dafür: Es zeigt keine Personen, keine Einträge und
// auch nicht, ob ein Code eingelöst ist, denn das verriete, dass jemand Bestimmtes Symptide nutzt.
import { Fehler, hash } from './anmeldung.js';
import { an, freiBis, gueltige, starte, ZEICHEN } from './premium.js';

const TAG = 864e5;
// So lange lässt sich ein Code einlösen, und so viele darf es in dieser Zeit geben
export const EINLOESBAR = 30 * TAG, HOECHSTENS = 50;
export const DAUER = [30, 365, 0]; // Tage, 0 heißt dauerhaft
export const TABELLEN = [
  'CREATE TABLE IF NOT EXISTS betreiber(nutzer TEXT PRIMARY KEY)',
  // Vom Code nur der Hash. marke ist leer, bis er eingelöst ist, danach eine Zufallszahl, nie wer es war
  "CREATE TABLE IF NOT EXISTS geschenke(hash TEXT PRIMARY KEY, tage INTEGER NOT NULL, bis INTEGER NOT NULL, marke TEXT NOT NULL DEFAULT '')",
];

export const darfSchenken = async (env, ich) => an(env) && !!await env.DB.prepare('SELECT 1 da FROM betreiber WHERE nutzer=?').bind(ich).first('da');
const nurBetreiber = async (env, ich) => { if (!await darfSchenken(env, ich)) throw new Fehler(403, 'verboten'); };

export async function erstelle(env, ich, body, jetzt = Date.now()) {
  await nurBetreiber(env, ich);
  if (!DAUER.includes(body.tage)) throw new Fehler(400, 'daten');
  const code = [...crypto.getRandomValues(new Uint8Array(20))].map(b => ZEICHEN[b & 31]).join('');
  const r = await env.DB.prepare('INSERT INTO geschenke(hash, tage, bis) SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM geschenke WHERE bis>?4)<?5').bind(await hash(code), body.tage, jetzt + EINLOESBAR, jetzt, HOECHSTENS).run();
  if (!r.meta.changes) throw new Fehler(429, 'zu viele');
  return { code }; // nur dieses eine Mal
}
// Alle Codes, die noch niemand eingelöst hat, gelten nicht mehr. Die Antwort sagt nicht, wie viele das waren
export async function zieheZurueck(env, ich) {
  await nurBetreiber(env, ich);
  await env.DB.prepare("UPDATE geschenke SET marke='zurück' WHERE marke=''").run();
  return { ok: true };
}

export async function loeseEin(env, ich, body, jetzt = Date.now()) {
  if (!an(env)) throw new Fehler(503, 'aus');
  const db = env.DB, code = String(body.code || '').toUpperCase().replace(/[^A-Z2-9]/g, ''), h = await hash(code);
  await starte(db);
  const g = await db.prepare("SELECT tage FROM geschenke WHERE hash=? AND marke='' AND bis>?").bind(h, jetzt).first();
  if (!g) throw new Fehler(404, 'code');
  const frei = await freiBis(db, ich), l = await gueltige(db, ich, jetzt);
  if (frei === Infinity) throw new Fehler(409, 'schon da');
  // Sonst zahlte die Person neben dem Geschenk weiter
  if (l.some(k => k.stand === 'aktiv' && k.plan === 'monat')) throw new Fehler(409, 'abo');
  // Schon bezahlte oder geschenkte Zeit geht nicht verloren, das Geschenk hängt sich an
  const bis = g.tage ? Math.max(jetzt, frei, ...l.map(k => k.bis)) + g.tage * TAG : null, marke = crypto.randomUUID();
  // Beides zusammen oder gar nicht, und von zwei Versuchen zugleich gewinnt einer
  await db.batch([
    db.prepare("UPDATE geschenke SET marke=? WHERE hash=? AND marke='' AND bis>?").bind(marke, h, jetzt),
    db.prepare('INSERT INTO premium_frei(nutzer, bis, geschenk) SELECT ?1, ?2, 1 WHERE EXISTS(SELECT 1 FROM geschenke WHERE hash=?3 AND marke=?4) ON CONFLICT(nutzer) DO UPDATE SET bis=excluded.bis, geschenk=1').bind(ich, bis, h, marke),
  ]);
  if (!await db.prepare('SELECT 1 da FROM geschenke WHERE hash=? AND marke=?').bind(h, marke).first('da')) throw new Fehler(404, 'code');
}

export const kontoWeg = (db, ich) => [db.prepare('DELETE FROM betreiber WHERE nutzer=?').bind(ich)];
export async function raeume(env, jetzt = Date.now()) {
  if (Math.floor(jetzt / 6e4) % 60 === 0) await env.DB.prepare('DELETE FROM geschenke WHERE bis<?').bind(jetzt).run();
}
