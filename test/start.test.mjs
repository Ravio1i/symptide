import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('../public/start.js');
const S = globalThis.Startbild, lauf = (m, s) => { for (let i = 0; i < s * 60; i++) S.schritt(m, 1 / 60); return m; }, nah = (a, b, t, was) => assert.ok(Math.abs(a - b) < t, `${was}: ${a} statt ${b}`);

test('Der Mond steht wie am Himmel', () => {
  // Neumond 6.1.2000 und 12.8.2026, Vollmond 24.12.2026 (UTC). Der mittlere Umlauf weicht höchstens einen guten halben Tag ab
  const fern = (a, b) => Math.abs((a - b + 1.5) % 1 - .5);
  for (const [t, soll] of [['2000-01-06T18:14Z', 0], ['2026-08-12T17:37Z', 0], ['2026-12-24T01:28Z', .5]]) assert.ok(fern(S.mondalter(Date.parse(t)), soll) < .03, t);
  assert.ok(S.mondalter(Date.parse('1999-12-01T00:00Z')) >= 0);
});
test('Das Wasser folgt dem Mond und kommt zur Ruhe', () => {
  const m = lauf(S.anfang(), 12); nah(m.ort, m.ziel, .01, 'Mond'); nah(m.hub, m.ziel, .02, 'Wasser'); assert.ok(m.woge < .05);
  m.ziel = 0; lauf(m, .15); assert.ok(m.hub > m.ort, 'das Wasser kommt später'); assert.ok(m.woge > .3, 'Bewegung macht Wellen');
  lauf(m, 12); nah(m.hub, 0, .02, 'Ebbe');
});
test('Flut steigt dem Mond entgegen, Ebbe drückt das Wasser weg', () => {
  const m = { ...S.anfang(), ort: 1, hub: 1 }; assert.ok(S.zug(m, 0, 1) > S.zug(m, 285, 1));
  m.hub = 0; assert.ok(S.zug(m, 0, 1) < -20, 'Mulde'); assert.ok(S.zug(m, 285, 1) > 10, 'Stau ringsum'); nah(S.zug(m, 900, 1), 0, 1, 'weit draußen ruhig');
  // Sinkt der Mond, laufen die Wellen nach außen: die Phase wächst. Steigt er, kommen sie zurück
  const a = lauf(S.anfang(), 12), vor = a.lauf; a.ziel = 0; lauf(a, .5); const tief = a.lauf; assert.ok(tief > vor); a.ziel = 1; lauf(a, 2); assert.ok(a.lauf < tief);
});
test('Der Startscreen ist eingebunden und zeigt nur Anmeldewege, die der Server kennt', async () => {
  const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  assert.ok(lies('sw.js').includes('/start.js') && lies('index.html').indexOf('/daten.js') < lies('index.html').indexOf('/start.js') && lies('index.html').indexOf('/start.js') < lies('index.html').indexOf('/app.js'));
  for (const f of ['sprache', 'englisch']) await import(`../public/${f}.js`);
  const vorher = globalThis.window;
  globalThis.window = globalThis;
  try {
    let n = 0;
    const wege = async w => {
      globalThis.Konto = { anbieter: async () => w }; await import('../public/anmelden.js?' + n++);
      const form = { isConnected: true, innerHTML: '', querySelector: () => ({ focus() {} }), querySelectorAll: () => [] };
      await globalThis.Anmelden.zeige(form, { knapp: true, fertig() {} });
      const an = () => [...form.innerHTML.matchAll(/data-an="(\w+)"/g)].map(x => x[1]), klick = was => form.onclick({ target: { closest: () => ({ dataset: { an: was } }) }, stopPropagation() {} });
      return { form, an, klick };
    };
    assert.deepEqual((await wege({})).an(), ['passkey', 'zugang']);
    assert.deepEqual((await wege({ google: true })).an(), ['passkey', 'google', 'zugang']);
    const x = await wege({ google: true, apple: true, email: true }); assert.deepEqual(x.an(), ['passkey', 'google', 'apple', 'email', 'zugang']); assert.doesNotMatch(x.form.innerHTML, /<input/);
    x.klick('email'); assert.match(x.form.innerHTML, /id="email"/); x.klick('zurueck'); assert.equal(x.an().length, 5);
    x.klick('zugang'); assert.match(x.form.innerHTML, /id="code"/); x.klick('zurueck'); assert.equal(x.an().length, 5);
  } finally { globalThis.window = vorher; }
});
