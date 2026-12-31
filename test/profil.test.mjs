import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8');
const kat = titel => js.match(new RegExp('\\$\\{kat\\(T`' + titel + '`, (.*)\\)\\}\\n'))?.[1] || '';

test('Das Profil ist in Kategorien geordnet, leere fallen weg', () => {
  const soll = {
    'Zyklus und Schwangerschaft': ['data-zyklus-um', 'data-zyklus', 'data-schwanger-um', 'data-schwanger'],
    'Eintragen': ['data-konto="erinnern"', 'data-konto="auswahl"', 'data-konto="vorlagen"', 'data-freium'],
    'Verbindungen': ['Object.keys(APPS).map(syncZeile)'],
    'Sicherheit und Daten': ['data-abgleich', 'data-privat', 'data-konto="zugang"', 'data-konto="daten"'],
    'Darstellung': ['data-konto="seiten"', 'data-mond', 'sprachWahl()'],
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
  // Der Weg über „Was läuft mit?“ führt dorthin zurück (himmel.test.mjs), sonst geht es immer in die Einstellungen
  assert.match(js, /const vomHimmel = \(\) => kSeite === 'himmel' && profil \? \(\) => kontoBlatt\('himmel'\) : kontoBlatt;/);
  for (const [t, wohin] of [['Dein Zyklus', 'vomHimmel\\(\\)'], ['Schwangerschaft', 'vomHimmel\\(\\)'], ['Der Modus ist aus', 'kontoBlatt']]) assert.match(js, new RegExp('stufe = ' + wohin + ';\\n  oeffne\\(T`' + t + '`'));
});
test('Schwangerschaft ist ein Schalter: an erst nach der Seite, aus erst nach der neutralen Rückfrage', () => {
  assert.match(kat('Zyklus und Schwangerschaft'), /schalter\('data-schwanger-um', T`Schwangerschaft`, !!lauf\(\)\) \+ \(lauf\(\) \? ez\('data-schwanger'/); // Woche und Angaben bleiben erreichbar
  assert.match(js, /'schwangerUm' in d\) \{ if \(lauf\(\)\) endeFrage\(\); else schwangerAn\(\); \}/); // der Schalter selbst speichert nichts
  const frage = js.match(/const endeFrage = .*/)[0], wahl = js.match(/const endeWahl = .*/)[0];
  assert.match(frage, /endeWahl\(\)/); assert.match(frage, /data-behalten/);
  for (const w of ['da', 'ende', 'keine']) assert.ok(wahl.includes(`data-sende="${w}"`), w);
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
});
test('Trennen, Löschen und andere Geräte abmelden laufen erst nach dem Ja im Blatt', () => {
  for (const f of ['trenne', 'trenneApp', 'schenkeZurueck', 'andereAbmelden', 'allesLoeschen', 'kontoLoeschen']) {
    const zeilen = js.split('\n').filter(z => z.includes(`await db.${f}(`));
    assert.equal(zeilen.length, 1, f); assert.match(zeilen[0], new RegExp(`erstFragen\\(.*, \\(\\) => (wegeV|v)ersuch\\(k, async \\(\\) => \\{.*await db\\.${f}\\(`), f);
  }
  for (const f of ['allesLoeschen', 'kontoLoeschen']) assert.match(js, new RegExp(`db\\.${f}\\(\\).*\\), true\\);`), f); // endgültig: Der auffällige Knopf bricht ab
  assert.match(js, /else if \('frageja' in d\) \{ nachfrage\.close\(\); jaTun\(\); \}/); // nicht data-ja: So heißt schon „Ja, mit Zyklus“ am Anfang
});
test('Ohne Konto steht oben Anmelden, den Schalter zum Speichern über Geräte hinweg gibt es erst mit Konto', () => {
  assert.match(js, /\$\{konto \? '' : block\(ez\('data-konto="anmelden"', T`Anmelden`/);
  assert.match(kat('Sicherheit und Daten'), /^\(konto \? schalter\('data-abgleich'/);
  const verb = js.match(/function verbindeSeite\(\) \{[\s\S]*?\n\}/)[0]; assert.match(verb, /art === 'fremd' \? `<button type="button" class="btn" data-konto="anmelden">/);
});
test('Anmelden im Profil willigt nicht ein, sondern fragt danach und lässt lokal bleiben', () => {
  const an = js.match(/if \(seite === 'anmelden'\) \{[\s\S]*?\n  \}/)[0]; assert.match(an, /S\.will = 'neu'; zu\(\); await drin\(\)/); assert.doesNotMatch(an, /einwilligen\(/);
  assert.equal(js.split('db.einwilligen(').length, 2); assert.match(js, /'einwilligen' in d\) versuch\(k, async \(\) => \{[^}]*?await db\.einwilligen\(FASSUNG\)/);
  assert.match(js, /data-willnicht>\$\{T`Nur auf diesem Gerät speichern`\}/);
});
test('Verbindungen: je App eine Zeile mit Haken und Wort, Schalter und Trennen auf ihrer eigenen Seite', () => {
  const stand = js.match(/const syncStand = (.*);\n/)[1], S = (unslip, an, lokal = false) => new Function('db', 'mitUnslip', `return (${stand})('unslip')`)({ ich: () => ({ unslip }), lokal: () => lokal }, () => an);
  assert.deepEqual([S(true, true), S(true, false), S(false, false), S(false, true), S(true, true, true)], ['an', 'aus', 'weg', null, null]);
  assert.match(js, /syncHaken = s => s === 'an' \?/); // Haken nur, wenn Einträge ankommen
  assert.match(js.match(/const syncZeile = .*/)[0], /syncWort\(s\).*syncHaken\(s\)/); // nie nur die Farbe
  const seite = js.match(/function syncSeite\([\s\S]*?\n\}/)[0];
  for (const x of ['data-unslip', 'data-trenneapp', "'', zurueck)"]) assert.ok(seite.includes(x), x);
  assert.match(js, /db\.beobachte\(\(\) => \{[^\n]*syncNeu\(\);/); // Neues erscheint auch bei offener Seite
  assert.match(js, /s === 'aus' && seit \?/); // ausgeschaltet bleibt sichtbar, seit wann verbunden ist
});
test('Ändert ein anderer Tab die Schalter von Unslip, zeigt die offene Seite den neuen Stand', () => {
  const zeile = js.match(/const syncNeu = .*/)[0], stand = {}, karte = { dataset: { app: 'unslip' } };
  const neu = (an, krank) => new Function('$', 'syncStand', 'syncKarte', 'mitUnslip', 'meta', 'blatt', zeile + ' syncNeu();')(() => karte, () => 'an', () => 'neu', () => an, () => ({ krank }), { querySelector: w => ({ setAttribute: (k, v) => { stand[w + k] = v; } }) });
  neu(true, true); assert.equal(karte.innerHTML, 'neu'); assert.deepEqual(stand, { '[data-unslip]aria-checked': true, '[data-unslipkrank]aria-checked': true });
  neu(false, undefined); assert.deepEqual(stand, { '[data-unslip]aria-checked': false, '[data-unslipkrank]aria-checked': false });
});
test('Die Einstellungen zeigen, als wer man angemeldet ist, und sagen ehrlich, wenn das Gerät es nicht weiß', () => {
  const quelle = js.match(/const werText = [\s\S]*?\n\};/)[0], E = s => s.replace(/</g, '&lt;');
  const zeig = (ich, wer, wege) => new Function('db', 'kWege', 'Anmelden', 'T', 'E', quelle + ' return [werText(), werBlock(h => h)];')({ ich: () => ich, wer: () => wer }, wege && { wege }, { NAMEN: { google: 'Google', email: 'E-Mail' } }, s => String(s), E);
  const [zeile, block] = zeig({ name: '' }, 'test<@example.com', ['google']); assert.equal(zeile, 'test<@example.com'); assert.match(block, /Angemeldet als.*test&lt;@example\.com/); assert.doesNotMatch(block, /Deine Adresse/);
  assert.equal(zeig({ name: 'Test' }, 'test@example.com', [])[0], 'Test · test@example.com');
  const ohne = zeig({ name: '' }, '', ['google', 'email']); assert.equal(ohne[0], ''); assert.match(ohne[1], /Angemeldet mit.*Google, E-Mail.*Deine Adresse steht hier/);
  assert.equal(zeig({ name: '' }, '', null)[1], ''); // solange die Wege noch laden
  assert.match(js, /\$\{werBlock\(block\)\}\$\{wegeBlock\(block\)\}/); assert.match(kat('Sicherheit und Daten'), /E\(werText\(\)\)/);
});
