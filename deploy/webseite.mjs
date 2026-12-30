// Macht website/ fertig für den Deploy: node webseite.mjs <Version> [Ordner]
// Das Repo ist öffentlich, darum stehen Name und Anschrift dort nur als Platzhalter. Die Werte kommen aus dem Secret
// IMPRESSUM, vier Zeilen: Name, Straße mit Hausnummer, Postleitzahl mit Ort, E-Mail-Adresse. In einer fünften kann eine Telefonnummer stehen.
// Preise und Bedingungen von Premium kommen aus public/bedingungen.js, also derselbe Text wie in der App.
// Fehlt etwas, bricht der Deploy ab. Meldungen nennen nie einen Wert, denn das Protokoll ist öffentlich.
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInThisContext } from 'node:vm';

const FELDER = [['NAME', /\S+ \S+/], ['STRASSE', /\S+.*\d/], ['ORT', /^\d{5} \S+/], ['MAIL', /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i], ['TELEFON', /^\+?[\d ()/-]{6,}$/]];
// Wie in der App: die Preise (Secrets PREMIUM_MONAT und PREMIUM_JAHR am Worker) und die Obergrenzen (STANDARD in src/premium.js), ein Test vergleicht
export const PREISE = { monat: '2.99', jahr: '24.99' }, GRENZEN = { alles: 200, ton: 30 };
const maske = t => t.replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);

export function angaben(roh = '') {
  const zeilen = roh.trim().split(/\r?\n/).map(z => z.trim());
  if (zeilen.length !== 4 && zeilen.length !== 5) throw new Error('Das Secret IMPRESSUM fehlt oder hat nicht vier oder fünf Zeilen (README, Abschnitt One-time setup)');
  return Object.fromEntries(FELDER.slice(0, zeilen.length).map(([feld, form], i) => {
    if (!form.test(zeilen[i])) throw new Error(`Im Secret IMPRESSUM passt Zeile ${i + 1} nicht (${feld})`);
    return [feld, zeilen[i]];
  }));
}

export function fertig(ordner, version, roh) {
  if (!/^[0-9A-Za-z.+-]+$/.test(version || '')) throw new Error('Ungültige Version');
  const werte = angaben(roh), a = { name: werte.NAME, strasse: werte.STRASSE, ort: werte.ORT, mail: werte.MAIL, telefon: werte.TELEFON };
  runInThisContext(readFileSync('public/bedingungen.js', 'utf8')); const B = globalThis.Bedingungen;
  const mehr = en => ({ MONAT: B.preis('monat', PREISE, en), JAHR: B.preis('jahr', PREISE, en), MONATKURZ: B.kurz('monat', en), JAHRKURZ: B.kurz('jahr', en), ZAHLEN: B.zahlen(en) });
  const text = en => B.text(a, PREISE, en, GRENZEN).map(([t, x]) => `<h3>${maske(t)}</h3>\n    <p>${maske(x).replace(/\n/g, '<br>')}</p>`).join('\n    ');
  for (const name of readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.html'))) {
    const datei = join(ordner, name);
    let seite = readFileSync(datei, 'utf8'); const en = seite.includes('<html lang="en">'), w = { ...werte, ...mehr(en) };
    if (!werte.TELEFON) seite = seite.replace(/^.*\{\{TELEFON\}\}.*\n/gm, ''); // ohne Nummer fehlt die ganze Zeile
    seite = seite.replace(/\{\{(\w+)\}\}/g, (ganz, feld) => feld === 'BEDINGUNGEN' ? text(en) : w[feld] === undefined ? ganz : maske(w[feld]));
    if (seite.includes('{{')) throw new Error(`Unbekannter Platzhalter in ${name}`);
    writeFileSync(datei, seite);
  }
  // Das Startbild gibt es nur einmal, in der App. Es kommt aus dem Stand, der gerade deployt wird, nicht von neben diesem Skript
  copyFileSync('public/start.js', join(ordner, 'start.js'));
  writeFileSync(join(ordner, 'version.json'), JSON.stringify({ version }) + '\n');
}

if (process.argv[1]?.endsWith('webseite.mjs')) {
  const [version, ordner = 'website'] = process.argv.slice(2);
  try { fertig(ordner, version, process.env.IMPRESSUM); }
  catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
}
