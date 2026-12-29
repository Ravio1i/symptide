import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'daten', 'zyklus']) await import(`../public/${f}.js`);
const { DATEN: D, Zyklus: Z } = globalThis;
const css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('Kalender: Pfeile gehen einen Tag und eine Woche, Kürzel des Browsers bleiben frei', () => {
  assert.deepEqual(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map(key => D.kalPfeil({ key })), [-1, 1, -7, 7]);
  for (const key of ['Enter', ' ', 'Tab', 'a']) assert.equal(D.kalPfeil({ key }), 0, key);
  for (const k of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) assert.equal(D.kalPfeil({ key: 'ArrowLeft', [k]: true }), 0, k);
});
test('Kalender: die Tabtaste hält am gewählten Tag, sonst heute, sonst am ersten', () => {
  const tage = ['2026-12-01', '2026-12-02', '2026-12-03'];
  assert.equal(D.kalHalt(tage, '2026-12-02', '2026-12-03'), '2026-12-02');
  assert.equal(D.kalHalt(tage, null, '2026-12-03'), '2026-12-03');
  assert.equal(D.kalHalt(tage, '2026-11-30', '2027-01-05'), '2026-12-01'); // Wahl aus einem anderen Monat
  assert.equal(D.kalHalt([], null, '2026-12-03'), null);
});
test('Kalender: ein Pfeil bleibt im Monat und überspringt keinen gesperrten Tag', () => {
  const tage = Array.from({ length: 29 }, (_, i) => Z.plus('2026-12-01', i)); // bis heute, der Rest ist gesperrt
  assert.equal(D.kalZiel(tage, '2026-12-10', 1, Z.plus), '2026-12-11');
  assert.equal(D.kalZiel(tage, '2026-12-10', -7, Z.plus), '2026-12-03');
  assert.equal(D.kalZiel(tage, '2026-12-01', -1, Z.plus), null); // davor liegt der November
  assert.equal(D.kalZiel(tage, '2026-12-29', 1, Z.plus), null); // morgen ist gesperrt
  assert.equal(D.kalZiel(tage, '2026-12-25', 7, Z.plus), null);
});
test('Kalender: die Tage sind ein einziger Halt, die App setzt ihn nach Zeichnen und Wahl', () => {
  assert.match(js, /data-ktag="\$\{t\}"[^\n]*tabindex="-1"/);
  assert.match(js, /b\.tabIndex = b\.dataset\.ktag === ziel \? 0 : -1/);
  assert.match(js, /\$\('\.kal'\)\.scrollTop = pos; kalHalt\(\);/);
  assert.match(js, /kalHalt\(t\); \$\('#ktag'\)\.innerHTML = tagKarte\(\);/);
});
test('Das Plus ruft nur, solange heute nichts eingetragen ist', () => {
  assert.doesNotMatch(css.match(/\.plus\{[^}]*\}/)[0], /animation/);
  assert.match(css, /\.plus\.ruft\{animation:pulse/);
  assert.match(js, /class="plus\$\{l\.some\(e => Z\.tag\(e\.t\) === heute\(\)\) \? '' : ' ruft'\}"/);
});
test('Die Meldung liegt oben, nie auf dem Plus', () => {
  const t = css.match(/#toast\{[^}]*\}/)[0];
  assert.match(t, /top:calc\(14px \+ env\(safe-area-inset-top\)\)/);
  assert.doesNotMatch(t, /bottom:/);
});
test('Kalender und Wissen haben dieselbe linke Kante wie der Kopf', () => {
  assert.match(css, /header\{padding:14px 24px/);
  assert.match(css, /\.kal\{[^}]*padding:0 24px/);
  assert.match(css, /\.wissen\{padding:4px 24px/);
  assert.doesNotMatch(css.match(/\.monat\{[^}]*\}/)[0], /margin/);
});
test('Kleine Knöpfe haben eine Trefferfläche von 44 px', () => {
  assert.match(css, /\.stift\.rund:after\{content:"";position:absolute;inset:-6px\}/); // 32 + 12
  assert.match(css, /#app>\.sprache button:after\{inset:-7px 0\}/); // 30 + 14
  assert.match(css, /\.tage button\{height:44px/);
});

test('Schrift: sechs Stufen in rem, nichts unter 13, Fließtext in Blättern 16', () => {
  const stufen = Object.fromEntries([...css.matchAll(/--(t\d):([\d.]+)rem/g)].map(m => [m[1], +m[2] * 16]));
  assert.deepEqual(stufen, { t1: 13, t2: 14, t3: 15, t4: 16, t5: 19, t6: 26 });
  // Außerhalb des Drucks steht keine feste Größe mehr, damit die Schrift mit der Einstellung des Browsers wächst
  const schirm = css.replace(/@media print\{[\s\S]*$/, '');
  assert.doesNotMatch(schirm, /font-size:\s*[\d.]+(px|pt)/);
  assert.doesNotMatch(schirm, /font:[^;}]*\d(px|pt)/);
  for (const m of schirm.matchAll(/font-size:([^;}]+)/g)) assert.match(m[1], /^var\(--t[1-6]\)$/, m[0]);
  assert.match(css, /dialog \.body,dialog p:not\(\[class\]\)\{font-size:var\(--t4\)\}/);
  // Eingabefelder bleiben bei 16, sonst zoomt iOS
  assert.match(css, /\.feld\{[^}]*font-size:var\(--t4\)/);
});
