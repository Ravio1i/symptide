import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['daten', 'wellen']) await import(`../public/${f}.js`);
const { Wellen: W, DATEN: D } = globalThis;

const spitze = (l, k, g) => { const f = W.kamm(D.aufruhr(l), ...W.anteile(k, g), 3); return 45 - Math.min(f(.2), f(.8)); };
test('Hohe Welle heißt heftiger Tag, flache heißt ruhiger', () => {
  const heftig = [{ kind: 'symptom', name: 'Krämpfe', side: 'k', level: 3 }, { kind: 'stimmung', level: 1 }];
  const gut = [{ kind: 'symptom', name: 'Gut gelaunt', side: 'g', level: 3 }, { kind: 'essen', name: 'Apfel' }, { kind: 'stimmung', level: 5 }];
  assert.ok(spitze(heftig, 3, 0) > 20);
  assert.ok(spitze(gut, 0, 0) < 3);
  assert.ok(spitze([{ kind: 'stimmung', level: 1 }], 0, 0) > 12); // schlechte Stimmung allein reicht
});
test('Die schwerere Seite hebt sich höher, ohne Beschwerden heben sich beide gleich', () => {
  const [k, g] = W.anteile(3, 1);
  assert.ok(k === 1 && g < k);
  assert.deepEqual(W.anteile(0, 0), [1, 1]);
});
test('Auch der heftigste Tag bleibt im Bild', () => {
  for (let v = 1; v <= 31; v++) for (let x = 0; x <= 1; x += .02) assert.ok(W.kamm(1, 1, 1, v)(x) > 1);
});
test('Der Kamm trägt die Farbe des letzten Gefühls, ohne Gefühl die der Phase', () => {
  assert.match(W.tag(.5, 1, 1, 3, '#B8E986'), /^<svg class="welle" color="#B8E986"/);
  assert.doesNotMatch(W.tag(.5, 1, 1, 3), /color=|NaN|style=/); // style= würde die Sicherheitsregel der Seite sperren
});
test('Das Meer rollt nahtlos: beide Hälften jeder Lage sind gleich', () => {
  const lagen = [...W.meer().matchAll(/class="kamm" d="M0 ([\d.]+)Q(.*?)L800 ([\d.]+)"/g)];
  assert.equal(lagen.length, 3);
  for (const [, a, mitte, e] of lagen) {
    assert.equal(a, e);
    const h = mitte.split('Q').map(q => +q.split(' ')[1]);
    for (let i = 0; i + 24 < h.length; i++) assert.ok(Math.abs(h[i] - h[i + 24]) < .11);
  }
});
test('Breite Fenster: die Mitte bleibt wie am Handy, nach außen laufen die Wellen aus', () => {
  const k = W.kamm(1, 1, .5, 3), hub = x => 45 - k(x);
  assert.ok(hub(-.42) > 10 && hub(-.42) < hub(.2) && hub(-1.04) < hub(-.42)); // kleiner werdende Berge
  for (let x = -4; x <= 5; x += .02) assert.ok(k(x) > 1 && k(x) < 50);
  assert.match(W.tag(.5, 1, 1, 3, '', 3.6), /viewBox="0 0 1440 150"/);
  assert.match(W.meer(4), /viewBox="0 0 3200 200"/);
});
