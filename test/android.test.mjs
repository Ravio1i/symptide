import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const lies = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), js = lies('public/app.js');

// Führt die echten Zeilen aus app.js mit nachgestelltem Speicher aus
function laden({ tab = {}, geraet = {}, installiert = false } = {}) {
  const speicher = o => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
  return new Function('sessionStorage', 'localStorage', 'installiert', js.match(/const LADEN = .*\nconst merkeLaden = .*/)[0] + '\nreturn { inLaden, merkeLaden };')(speicher(tab), speicher(geraet), () => installiert);
}

test('Die App merkt sich, dass sie aus dem Play Store kommt, der Browser daneben bleibt davon frei', () => {
  const geraet = {}, a = laden({ geraet, installiert: true });
  assert.equal(a.inLaden(), false); a.merkeLaden(); assert.equal(a.inLaden(), true);
  assert.equal(laden({ geraet, installiert: true }).inLaden(), true, 'aus einer Mitteilung geöffnet, ohne ?store=play');
  assert.equal(laden({ geraet }).inLaden(), false, 'im normalen Browser auf demselben Gerät');
});

test('Aus dem Play Store gibt es keinen Weg zum Kauf', () => {
  assert.match(js, /get\('store'\) === 'play'\) \{ merkeLaden\(\);/);
  assert.match(js, /inLaden\(\) \? `<div class="card infos"><b>\$\{T`Hier kannst du Premium nicht kaufen`\}[^\n]* : wahl\(\)\)/);
  assert.match(js, /x\?\.kaufbar && !db\.lokal\(\) && !inLaden\(\) \? `<button type="button" class="btn" data-bestellen>/);
  assert.match(js, /if \(seite === 'bestellen' && !inLaden\(\)\)/);
  assert.equal(js.split('data-bestellen>').length, 2, 'nur ein Knopf führt zur Bestellung');
});

test('Hülle und App meinen dieselbe Adresse und denselben Paketnamen', () => {
  const werte = lies('android/app/src/main/res/values/werte.xml'), bau = lies('android/app/build.gradle'), kurz = lies('android/app/src/main/res/xml/kurzbefehle.xml');
  assert.match(werte, /<string name="start"[^>]*>https:\/\/app\.sympti\.de\/\?store=play</);
  assert.match(kurz, /https:\/\/app\.sympti\.de\/\?store=play#eintragen/);
  const paket = bau.match(/applicationId '([^']+)'/)[1];
  assert.equal(paket, 'de.sympti.app'); assert.ok(kurz.includes(`android:targetPackage="${paket}"`));
});
