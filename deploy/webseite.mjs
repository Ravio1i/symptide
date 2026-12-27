// Macht website/ fertig für den Deploy: node webseite.mjs <dev|prod> <Version> [Ordner]
// Das Repo ist öffentlich, darum stehen Name und Anschrift dort nur als Platzhalter. Die Werte kommen aus dem Secret
// IMPRESSUM, vier Zeilen: Name, Straße mit Hausnummer, Postleitzahl mit Ort, E-Mail-Adresse.
// Fehlt etwas, bricht der Deploy ab. Meldungen nennen nie einen Wert, denn das Protokoll ist öffentlich.
import { appendFileSync, copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FELDER = [['NAME', /\S+ \S+/], ['STRASSE', /\S+.*\d/], ['ORT', /^\d{5} \S+/], ['MAIL', /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i]];
const maske = t => t.replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);

export function angaben(roh = '') {
  const zeilen = roh.trim().split(/\r?\n/).map(z => z.trim());
  if (zeilen.length !== FELDER.length) throw new Error('Das Secret IMPRESSUM fehlt oder hat nicht genau vier Zeilen (README, Abschnitt One-time setup)');
  return Object.fromEntries(FELDER.map(([feld, form], i) => {
    if (!form.test(zeilen[i])) throw new Error(`Im Secret IMPRESSUM passt Zeile ${i + 1} nicht (${feld})`);
    return [feld, maske(zeilen[i])];
  }));
}

export function fertig(ordner, ziel, version, roh) {
  if (!['dev', 'prod'].includes(ziel)) throw new Error('Umgebung ist dev oder prod');
  if (!/^[0-9A-Za-z.+-]+$/.test(version || '')) throw new Error('Ungültige Version');
  const werte = angaben(roh);
  for (const name of readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.html'))) {
    const datei = join(ordner, name);
    const text = readFileSync(datei, 'utf8').replace(/\{\{(\w+)\}\}/g, (ganz, feld) => werte[feld] ?? ganz);
    if (text.includes('{{')) throw new Error(`Unbekannter Platzhalter in ${name}`);
    writeFileSync(datei, text);
  }
  // Das Startbild gibt es nur einmal, in der App. Es kommt aus dem Stand, der gerade deployt wird, nicht von neben diesem Skript
  copyFileSync('public/start.js', join(ordner, 'start.js'));
  writeFileSync(join(ordner, 'version.json'), JSON.stringify({ version }) + '\n');
  // Nur get.sympti.de soll in Suchmaschinen stehen
  if (ziel === 'dev') appendFileSync(join(ordner, '_headers'), '\n/*\n  X-Robots-Tag: noindex\n');
}

if (process.argv[1]?.endsWith('webseite.mjs')) {
  const [ziel, version, ordner = 'website'] = process.argv.slice(2);
  try { fertig(ordner, ziel, version, process.env.IMPRESSUM); }
  catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
}
