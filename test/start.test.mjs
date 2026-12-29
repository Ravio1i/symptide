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
    const wege = async (w, mehr) => {
      globalThis.Konto = { anbieter: async () => w, lokal: () => false }; await import('../public/anmelden.js?' + n++);
      const form = { isConnected: true, innerHTML: '', meldung: { focus() {} }, querySelector: () => form.meldung, querySelectorAll: () => [] };
      await globalThis.Anmelden.zeige(form, { fertig() {}, ...mehr });
      const an = () => [...form.innerHTML.matchAll(/data-an="(\w+)"/g)].map(x => x[1]), klick = was => form.onclick({ target: { closest: () => ({ dataset: { an: was } }) }, stopPropagation() {} });
      return { form, an, klick };
    };
    assert.deepEqual((await wege({})).an(), ['passkey']);
    assert.deepEqual((await wege({ google: true })).an(), ['google', 'passkey']);
    const x = await wege({ google: true, apple: true, email: true }), alle = ['apple', 'google', 'email', 'passkey']; assert.deepEqual(x.an(), alle); assert.doesNotMatch(x.form.innerHTML, /<input/);
    x.klick('email'); assert.match(x.form.innerHTML, /id="email"/); x.klick('zurueck'); assert.deepEqual(x.an(), alle);
    // Einen Zugangscode gibt es nicht mehr, auch nicht, wenn ein Server von früher ihn noch nennt
    assert.deepEqual((await wege({ google: true, zugangscode: true })).an(), ['google', 'passkey']);
    // Hinter der Sperre des Privatmodus ohne Passkey, beim Verbinden gleich mit dem Feld
    assert.deepEqual((await wege({ google: true }, { passkey: false, zurueck() {} })).an(), ['google', 'zurueck']);
    const v = await wege({ google: true, email: true }, { verbinden: true }); assert.match(v.form.innerHTML, /id="email"/); assert.deepEqual(v.an(), []);
    // Kennt das Gerät einen Passkey, steht er groß vorn und nicht doppelt da. Hinter der Sperre des Privatmodus nie
    const lager = {}; globalThis.localStorage = { getItem: k => lager[k] ?? null, setItem: (k, w) => { lager[k] = String(w); } };
    try {
      globalThis.Anmelden.merkePasskey(); assert.equal(lager['symptide-passkey'], '1');
      const g = await wege({ google: true }); assert.deepEqual(g.an(), ['passkey', 'google']);
      assert.match(g.form.innerHTML, /^<p[^>]*><\/p><button type="button" class="btn" data-an="passkey">/);
      assert.deepEqual((await wege({ google: true }, { passkey: false, zurueck() {} })).an(), ['google', 'zurueck']);
    } finally { delete globalThis.localStorage; }
    // Der Code aus der Mail geht mit der sechsten Ziffer von selbst ab, genau einmal, und nur als Ziffern
    const rufe = [], m = await wege({ email: true });
    Object.assign(globalThis.Konto, { mailStart: async () => ({ challenge: 'c1' }), mailLogin: async (c, code) => { rufe.push([c, code]); await new Promise(r => setTimeout(r, 0)); } });
    const feld = { id: 'mailcode', value: 'post@example.com' }, alt = m.form.querySelector; m.form.querySelector = was => was === 'input' || was === '#mailcode' ? feld : alt(was);
    m.klick('email'); m.form.onsubmit({ preventDefault() {}, stopPropagation() {} }); await new Promise(r => setTimeout(r, 0));
    assert.match(m.form.innerHTML, /id="mailcode"[^>]*autocomplete="one-time-code"/);
    feld.value = '12345'; m.form.oninput({ target: feld }); assert.equal(rufe.length, 0);
    feld.value = '123 456'; m.form.oninput({ target: feld }); m.form.onsubmit({ preventDefault() {}, stopPropagation() {} }); await new Promise(r => setTimeout(r, 5));
    assert.deepEqual(rufe, [['c1', '123456']]);
    // Wer den Code verbessert, während der alte noch unterwegs ist: Der neue geht nach dem Fehlschlag einmal von selbst ab
    rufe.length = 0; globalThis.Konto.mailLogin = async (c, code) => { rufe.push(code); await new Promise(r => setTimeout(r, 0)); throw Object.assign(new Error('code'), { status: 400 }); };
    feld.value = '111111'; m.form.oninput({ target: feld }); feld.value = '222222'; m.form.oninput({ target: feld }); await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(rufe, ['111111', '222222'], 'der falsche Code wird nicht wiederholt');
    // Beim Verbinden ändert der Code das Konto: Dort schickt ihn erst der Knopf ab
    const vb = await wege({ email: true }, { verbinden: true }), vrufe = []; Object.assign(globalThis.Konto, { mailStart: async () => ({ challenge: 'c2' }), mailVerbinden: async (c, code) => { vrufe.push(code); } });
    const vf = { id: 'mailcode', value: 'post@example.com' }, valt = vb.form.querySelector; vb.form.querySelector = was => was === 'input' || was === '#mailcode' ? vf : valt(was);
    vb.form.onsubmit({ preventDefault() {}, stopPropagation() {} }); await new Promise(r => setTimeout(r, 0));
    vf.value = '123456'; vb.form.oninput({ target: vf }); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(vrufe, []);
    vb.form.onsubmit({ preventDefault() {}, stopPropagation() {} }); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(vrufe, ['123456']);
    // Ohne Antwort vom Server steht das da
    const { form } = await wege(null); assert.equal(form.meldung.textContent, 'Keine Verbindung.');
  } finally { globalThis.window = vorher; }
});
test('Mondfall: kurz gehalten, dann in unter einer halben Sekunde im Wasser', () => {
  for (const h of [568, 844, 1200]) {
    const s = { wartet: S.HALT, y: .231 * h, tempo: 0 }; let t = 0;
    while (t < S.HALT - .02) { S.falle(s, 1 / 60, h); t += 1 / 60; } assert.equal(s.y, .231 * h, 'erst hängt er');
    while (s.y < .52 * h) { S.falle(s, 1 / 60, h); t += 1 / 60; } assert.ok(t < .7, `${h}: ${t}`);
  }
});
test('Mondfall: einmal je Start, erst nach dem Entsperren, nicht bei Kurzbefehl, Mitteilung oder ausgeschaltet', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), quelle = js.match(/function mondfall\(\) \{[\s\S]*?\n\}/)[0];
  const lauf = (st, { zu = false, mond } = {}) => { const l = [], Startbild = { weg: () => l.push('weg'), aus: () => l.push('aus'), fall: () => l.push('fall') }; new Function('S', 'Schloss', 'Startbild', 'meta', quelle + 'mondfall();')(st, { zu: () => zu }, Startbild, () => ({ mond })); return l.join(); };
  const st = { mond: true }; assert.equal(lauf(st, { zu: true }), '', 'hinter dem Schloss wartet er'); assert.equal(lauf(st), 'fall'); assert.equal(lauf(st), 'weg', 'nur einmal');
  assert.equal(lauf({ mond: true }, { mond: false }), 'aus'); assert.equal(lauf({ mond: true }, { mond: true }), 'fall');
  assert.equal(lauf({ mond: true, push: true }), 'aus'); assert.equal(lauf({ mond: true, kurz: true }), 'aus');
  // Lädt die App sich selbst neu oder kommt man von einer Anmeldung, vom Kauf oder vom Verbinden zurück, bleibt er weg
  assert.match(js, /S\.mond = !selbst && !grund && !gekauft && !verbinde\(\);/); assert.match(js, /const selbst = Schloss\.start\(/);
  assert.match(js, /function tuer\([^\n]*\n  S\.da = S\.mond = false;/); // nach dem Anmelden geht das Bild wie bisher über
});
