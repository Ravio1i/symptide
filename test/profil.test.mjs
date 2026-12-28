import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8');
const kat = titel => js.match(new RegExp('\\$\\{kat\\(T`' + titel + '`, (.*)\\)\\}\\n'))?.[1] || '';

test('Das Profil ist in Kategorien geordnet, leere fallen weg', () => {
  const soll = {
    'Zyklus und Schwangerschaft': ['data-zyklus-um', 'data-zyklus', 'data-schwanger'],
    'Eintragen': ['data-konto="erinnern"', 'data-konto="auswahl"', 'data-konto="vorlagen"', 'data-freium'],
    'Verbindungen': ['data-unslip', 'data-trenneapp'],
    'Sicherheit und Daten': ['data-abgleich', 'data-privat', 'data-konto="zugang"', 'data-konto="daten"'],
    'Darstellung': ['data-konto="seiten"', 'sprachWahl()'],
  };
  for (const [titel, zeilen] of Object.entries(soll)) { let ab = -1; for (const z of zeilen) { const i = kat(titel).indexOf(z, ab + 1); assert.ok(i > ab, titel + ': ' + z); ab = i; } }
  assert.match(js, /const kat = \(titel, zeilen\) => zeilen && /);
});
test('Das Profil füllt den Bildschirm, Rückfragen und Einträge bleiben ein Blatt', () => {
  assert.match(js, /const seite = profil && !B/);
  assert.match(js, /if \(seite\) blatt\.classList\.add\('ganz', 'konto'\)/);
  assert.match(js, /const zu = \(\) => \{ profil = false;/); // sonst wäre der nächste Eintrag auch eine ganze Seite
  assert.match(css, /\.ganz:not\(\.konto\) \.bfuss/); // Knöpfe unten bleiben im Profil sichtbar
});
test('Zurück geht im Profil eine Stufe zurück, auch von Zyklus und Schwangerschaft', () => {
  assert.match(js, /if \(\$\('\[data-stufe\]'\)\) return stufe\(\);/);
  assert.match(js, /else if \('stufe' in d\) stufe\(\);/);
  for (const t of ['Dein Zyklus', 'Schwangerschaft', 'Der Modus ist aus']) assert.match(js, new RegExp('stufe = kontoBlatt;\\n  oeffne\\(T`' + t + '`'));
});
test('Auswahl anpassen: Eigenes nutzt dieselbe Liste wie das Eintragen und lässt sich ebenso ausblenden', () => {
  const f = js.match(/function nimmEigenes\(\) \{[\s\S]*?\n\}/)[0];
  assert.match(f, /db\.ergaenze\('meta\/eigene', \{ \[n\]: s \}\)/); assert.match(f, /db\.ergaenze\('meta\/aus', \{ \[s \+ n\]: null \}\)/);
  assert.match(js, /\.\.\.eigene\(s\)\]\.filter\(n => !versteckt\(s \+ n\)/);
});
test('Abmelden fragt in einem eigenen Blatt nach, mit Weg zum Verbinden und getrennten Knöpfen', () => {
  const raus = js.match(/else if \('raus' in d\) \{[\s\S]*?\n  \}/)[0], vorher = raus.slice(0, raus.indexOf('db.abmelden()'));
  assert.match(vorher, /if \(ohneWeg\(\) && !\('rausja' in d\)\) return rueckfrage\(/); // ohne Bestätigung nie abmelden
  assert.match(vorher, /wegeBlock\(/); assert.match(vorher, /data-behalten/); assert.match(vorher, /data-raus data-rausja/);
  assert.match(js, /else if \('andere' in d\) rueckfrage\(/);
  assert.match(js, /else if \('andereja' in d\) \{ nachfrage\.close\(\); versuch\([^\n]*db\.andereAbmelden\(\)/);
});
