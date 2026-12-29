import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = re => js.match(re)[0];
const T = s => s[0], E = s => s ?? '', hat = zeile(/const hatWort = .*/);
const feld = (B, { an = true, rest = 1, lokal = false } = {}) => new Function('B', 'T', 'E', 'db', 'freiAn', 'uebrig', hat + js.match(/const wortFeld = [\s\S]*?<\/button>`;/)[0] + 'return wortFeld();')(B, T, E, { lokal: () => lokal }, () => an, () => rest);

test('Textfeld im Eintragen-Blatt: tippen geht erst nach der Zustimmung und solange für heute etwas übrig ist', () => {
  assert.match(feld({}), /<textarea[^>]* name="wort"/);
  for (const x of [{ an: false }, { rest: 0 }]) { assert.match(feld({}, x), /^<button[^>]* data-wort>/); assert.doesNotMatch(feld({}, x), /<textarea/); }
  assert.match(feld({ wort: 'schon getippt' }, { rest: 0 }), /<textarea[^>]*>schon getippt</, 'Getipptes verschwindet nicht');
});
test('Textfeld im Eintragen-Blatt: ohne Speichern auf dem Server gibt es keine KI, beim Bearbeiten und Erinnern stört es', () => {
  assert.equal(feld({}, { lokal: true }), ''); assert.equal(feld({ id: '1' }), ''); assert.equal(feld({ mahn: {} }), '');
});
test('Der Text geht nur über das Blatt mit den Vorschlägen und nur mit Zustimmung weiter', () => {
  const lauf = an => { const rufe = []; new Function('B', 'freiLeer', 'freiBlatt', '$', 'freiAn', 'werteAus', zeile(/function ausWort\(\) .*/) + 'ausWort();')({ wort: ' Kopfweh ', t: 'x' }, () => ({ kind: 'frei' }), () => rufe.push('blatt'), () => ({ classList: { add() {} } }), () => an, () => rufe.push('ki')); return rufe; };
  assert.deepEqual(lauf(true), ['blatt', 'ki']); assert.deepEqual(lauf(false), ['blatt']);
});
test('Zurück und Schließen behalten Text, Zeit und was sonst schon angetippt war', () => {
  const davor = B => new Function('B', zeile(/const davor = .*/) + 'return davor();')(B), alt = { mehr: ['Test'], wort: 'alt', t: '1' };
  assert.deepEqual(davor({ text: 'neu', t: '1', davor: { ...alt } }), { ...alt, wort: 'neu' });
  assert.deepEqual(davor({ text: 'neu', t: '2', davor: { ...alt } }), { ...alt, wort: 'neu', t: '2', zeitFest: true });
  assert.match(js, /if \(B\?\.davor\) B = davor\(\); const offen = B &&/, 'auch beim Schließen des Blattes');
});
test('Die Frage nach der Zustimmung bekommt den Fokus, auch wenn das Blatt schon offen war', () => {
  assert.match(js, /if \(!freiAn\(\)\) \{ oeffne\(T`Einfach erzählen`[^\n]*if \(typeof fokus === 'string'\) \$\('#titel'\)\.focus\(\); return; \}/);
});
