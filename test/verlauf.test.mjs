import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('Zurück schließt ein offenes Blatt, statt die App zu verlassen', () => {
  assert.match(js, /blatt\.showModal\(\); blattRein\(\);/); // jedes Öffnen legt einen Eintrag in den Verlauf
  assert.match(js, /const blattRein = \(\) => \{ if \(!history\.state\?\.blatt\) history\.pushState\(\{ blatt: 1 \}, ''\); \};/);
  assert.match(js, /blatt\.addEventListener\('close', \(\) => \{ blattRaus\(\);/); // anders geschlossen: Der Eintrag geht wieder
  const zurueck = js.match(/addEventListener\('popstate', \(\) => \{([\s\S]*?)\n\}\);/)[1];
  assert.match(zurueck, /if \(geht\) \{ geht = false; if \(blatt\.open\) blattRein\(\); return; \}/); // das eigene Zurück schließt kein neues Blatt
  assert.match(zurueck, /new Event\('cancel', \{ cancelable: true \}\)/); // wie Escape: Unterseite erst eine Stufe zurück
  assert.match(zurueck, /if \(e\.defaultPrevented\) blattRein\(\); else zu\(\);/);
});
test('Die Reiter stehen in der Adresse, gelten beim Start und stehen im Titel', () => {
  assert.match(js, /const ANKER = \{ kal: 'kalender', wissen: 'wissen' \}/);
  assert.match(js, /\nS\.tab = tabAusAnker\(\);\n/);
  assert.match(js, /addEventListener\('hashchange'/);
  assert.match(js, /document\.title = drin \? `\$\{\{ zeit: T`Timeline`, kal: T`Kalender`, wissen: T`Wissen` \}\[S\.tab\]\} · Symptide` : 'Symptide';/);
  assert.match(js, /history\.replaceState\(history\.state, '', location\.pathname \+ location\.search \+ soll\)/);
  assert.match(js, /\n  merkTab\(\);\n  if \(S\.tab === 'kal'\)/);
});
