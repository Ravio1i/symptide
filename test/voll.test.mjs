import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const lies = n => readFileSync(new URL('../public/' + n, import.meta.url), 'utf8'), js = lies('app.js'), css = lies('app.css');

test('Voller Speicher steht als Karte über dem Zeitstrahl, solange er voll ist', () => {
  assert.match(js, /<div id="vollwarn" role="alert" hidden><\/div><main id="strahl"/);
  const innen = js.match(/const vollInnen = \(\) => (.*)/)[1];
  assert.match(innen, /^!db\.voll\(\) \? '' :/); // ohne vollen Speicher steht nichts da
  assert.match(innen, /data-sichern>\$\{T`Daten herunterladen`\}/); assert.match(innen, /data-konto>\$\{T`Einstellungen`\}/); // die zwei Wege heraus
  assert.match(js, /const zeigeVoll = \(\) => \{[^\n]*v\.hidden = !h;/);
  assert.match(js, /    drehZug\(s\);\n  \}\n  zeigeVoll\(\);/); // bei jedem Zeichnen des Zeitstrahls
  assert.match(js, /db\.beobachte\(\(\) => \{[^\n]*zeigeVoll\(\); if \(db\.voll\(\) && !\$\('#vollwarn'\)\) toast\(/); // und bei jeder Änderung, die Meldung nur noch ohne Karte
  assert.match(css, /#vollwarn\[hidden\]\{display:none\}/);
});
test('Die Frage vor „Alle Einträge löschen“ sagt, was geht und dass es endgültig ist', () => {
  assert.doesNotMatch(js, /Wirklich alles löschen\? Nochmal tippen/);
  assert.match(js, /sicher\(k, db\.ich\(\)\.id \? T`Alle Einträge gehen, hier und auf dem Server\. Das lässt sich nicht zurückholen\. Nochmal tippen` : T`Alle Einträge auf diesem Gerät gehen\. Das lässt sich nicht zurückholen\. Nochmal tippen`\)/);
});
