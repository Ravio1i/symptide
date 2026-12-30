// Wie viel KI eine Person nutzen darf (ADR-0021). Drei Stufen: 'test' die ersten Tage mit Konto, danach 'basis' mit kleinen Mengen,
// 'voll' mit Premium. Gezählt wird nur, was die Stufe braucht: Art, Zeitraum und Anzahl, nie etwas über den Inhalt.
// Solange Premium nicht verkauft wird, gibt es keine Grenzen und es wird nichts gezählt
import { Fehler } from './anmeldung.js';
import { an, grenzen, voll } from './premium.js';

const TAG = 864e5, STUNDE = 36e5;
export const TABELLEN = [
  // Je Art nur der laufende Zeitraum. zeitraum ist sein erster Tag, etwa 2026-12-28
  'CREATE TABLE IF NOT EXISTS ki_nutzung(nutzer TEXT NOT NULL, was TEXT NOT NULL, zeitraum TEXT NOT NULL, anzahl INTEGER NOT NULL, PRIMARY KEY(nutzer, was))',
  // Seit wann die Testphase läuft
  'CREATE TABLE IF NOT EXISTS ki_test(nutzer TEXT PRIMARY KEY, ab INTEGER NOT NULL)',
];

/* ---------- Zeit ---------- */
// Ein Tag beginnt um Mitternacht in Deutschland, eine Woche am Montag
const FORM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
const tagVon = t => FORM.format(t), weiter = (tag, n) => new Date(Date.parse(tag) + n * TAG).toISOString().slice(0, 10);
const montag = tag => weiter(tag, -((new Date(tag).getUTCDay() + 6) % 7));
// Mitternacht liegt in Deutschland eine Stunde vor der in UTC, im Sommer zwei
const beginn = tag => { const t = Date.parse(tag); return tagVon(t - 2 * STUNDE) === tag ? t - 2 * STUNDE : t - STUNDE; };
const zeitraum = (was, jetzt) => was === 'tipps' ? montag(tagVon(jetzt)) : tagVon(jetzt);

/* ---------- Stufe und Rest ---------- */
export async function stufe(env, ich, jetzt = Date.now()) {
  if (await voll(env, ich, jetzt)) return { stufe: 'voll' };
  // Die Testphase beginnt, sobald die KI überhaupt etwas bekommen darf, also mit der Einwilligung
  const lies = () => env.DB.prepare('SELECT ab FROM ki_test WHERE nutzer=?').bind(ich).first('ab');
  let ab = await lies();
  if (ab == null) { await env.DB.prepare('INSERT OR IGNORE INTO ki_test(nutzer, ab) SELECT ?1, ?2 WHERE EXISTS(SELECT 1 FROM einwilligungen WHERE nutzer=?1)').bind(ich, jetzt).run(); ab = await lies(); }
  const bis = (ab ?? jetzt) + grenzen(env).tage * TAG;
  return bis > jetzt ? { stufe: 'test', ...(ab != null && { bis }) } : { stufe: 'basis' };
}
// Was die App anzeigt: Stufe, Grenzen, was übrig ist und wann es wieder von vorn beginnt. null, solange es keine Grenzen gibt
export async function stand(env, ich, jetzt = Date.now()) {
  if (!an(env)) return null;
  const s = await stufe(env, ich, jetzt), g = grenzen(env); if (s.stufe !== 'basis') return { ...s, grenzen: g };
  const { results } = await env.DB.prepare('SELECT was, zeitraum, anzahl FROM ki_nutzung WHERE nutzer=?').bind(ich).all();
  const rest = was => Math.max(0, g[was] - (results.find(r => r.was === was && r.zeitraum === zeitraum(was, jetzt))?.anzahl || 0));
  const morgen = beginn(weiter(tagVon(jetzt), 1));
  return { ...s, grenzen: g, rest: { tipps: rest('tipps'), erzaehlen: rest('erzaehlen'), mahlzeit: rest('mahlzeit') }, neu: { tipps: beginn(weiter(montag(tagVon(jetzt)), 7)), erzaehlen: morgen, mahlzeit: morgen } };
}

/* ---------- Zählen ---------- */
// Prüfen und Zählen in einem Schritt, damit zwei Aufrufe zugleich nicht beide den letzten bekommen
const nimm = async (db, ich, was, z, max) => max > 0 && (await db.prepare(`INSERT INTO ki_nutzung(nutzer, was, zeitraum, anzahl) VALUES(?1,?2,?3,1) ON CONFLICT(nutzer, was) DO UPDATE SET
  anzahl=CASE WHEN zeitraum=excluded.zeitraum THEN anzahl+1 ELSE 1 END, zeitraum=excluded.zeitraum WHERE zeitraum<>excluded.zeitraum OR anzahl<?4`).bind(ich, was, z, max).run()).meta.changes === 1;
const zurueck = (db, ich, was, z) => db.prepare('UPDATE ki_nutzung SET anzahl=anzahl-1 WHERE nutzer=? AND was=? AND zeitraum=? AND anzahl>0').bind(ich, was, z).run();
// Einmal erzählen heißt: sprechen oder tippen und bis zu so oft ausfüllen lassen, damit man den Text noch verbessern kann
const AUSFUELLEN = 3;
async function buche(db, ich, was, z, g) {
  if (was !== 'ausfuellen') return await nimm(db, ich, was, z, g[was]) && [was];
  const schon = await db.prepare("SELECT anzahl FROM ki_nutzung WHERE nutzer=? AND was='erzaehlen' AND zeitraum=?").bind(ich, z).first('anzahl') || 0;
  if (await nimm(db, ich, was, z, AUSFUELLEN * schon)) return [was];
  if (!await nimm(db, ich, 'erzaehlen', z, g.erzaehlen)) return false;
  await nimm(db, ich, was, z, AUSFUELLEN * (schon + 1)); return [was, 'erzaehlen'];
}
// Führt f aus, wenn noch etwas übrig ist. Schlägt es fehl oder kommt nichts heraus (leer), zählt es nicht.
// was: 'tipps', 'erzaehlen', 'ausfuellen' oder 'mahlzeit'. Die Antwort und jede Absage enthalten den neuen Stand als ki
export async function begrenzt(env, ich, was, f, leer = () => false, jetzt = Date.now(), ton = false) {
  if (!an(env)) return f();
  const db = env.DB, g = grenzen(env), z = zeitraum(was, jetzt), nein = async (status, fehler) => Object.assign(new Fehler(status, fehler), { mehr: { ki: await stand(env, ich, jetzt) } });
  const basis = (await stufe(env, ich, jetzt)).stufe === 'basis', gebucht = basis ? await buche(db, ich, was, z, g) : [];
  if (!gebucht) throw await nein(402, 'grenze');
  const gib = async () => { for (const w of gebucht) await zurueck(db, ich, w, z); };
  // Zählt auch Versuche, die scheitern: Die kosten genauso Rechenzeit
  if (!await nimm(db, ich, 'alles', tagVon(jetzt), g.alles)) { await gib(); throw await nein(429, 'genug'); }
  // Aufnahmen haben ihre eigene Obergrenze, auch mit Premium
  if (ton && !await nimm(db, ich, 'ton', tagVon(jetzt), g.ton)) { await gib(); throw await nein(429, 'genug'); }
  let o; try { o = await f(); } catch (e) { await gib(); throw e; }
  if (leer(o)) await gib();
  return { ...o, ki: await stand(env, ich, jetzt) };
}

export const kontoWeg = (db, ich) => ['ki_nutzung', 'ki_test'].map(t => db.prepare(`DELETE FROM ${t} WHERE nutzer=?`).bind(ich));
// Einmal in der Stunde: Zeiträume, die vorbei sind, braucht niemand mehr
export async function raeume(env, jetzt = Date.now()) {
  if (Math.floor(jetzt / 6e4) % 60 === 0) await env.DB.prepare('DELETE FROM ki_nutzung WHERE zeitraum<?').bind(weiter(tagVon(jetzt), -7)).run();
}
