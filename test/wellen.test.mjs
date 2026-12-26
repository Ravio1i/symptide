import test from 'node:test';
import assert from 'node:assert/strict';
await import('../public/wellen.js');
const { Wellen: W } = globalThis;

test('Die Welle hebt sich auf der Seite, auf der etwas war, und mit mehr höher', () => {
  const ruhig = W.kamm(0, 0, 3), wenig = W.kamm(1, 0, 3), viel = W.kamm(6, 0, 3);
  assert.ok(viel(.2) < wenig(.2) && wenig(.2) < ruhig(.2)); // kleiner heißt höher
  assert.ok(Math.abs(viel(.8) - ruhig(.8)) < .1);
  assert.ok(W.kamm(0, 6, 3)(.8) < ruhig(.8));
});
test('Auch ein sehr voller Tag bleibt im Bild', () => {
  for (let v = 1; v <= 31; v++) for (let x = 0; x <= 1; x += .05) assert.ok(W.kamm(99, 99, v)(x) > 1);
});
test('Der Kamm trägt die Farbe der Stimmung, ohne Stimmung die der Phase', () => {
  assert.match(W.tag(1, 2, 3, '#B8E986'), /^<svg class="welle" color="#B8E986"/);
  assert.doesNotMatch(W.tag(1, 2, 3), /color=|NaN|style=/); // style= würde die Sicherheitsregel der Seite sperren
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
