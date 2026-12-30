import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'erinnern', 'wann', 'wissen', 'tipps']) await import(`../public/${f}.js`);
const { Tipps, Erinnern, Wann, WISSEN: W, ENGLISCH: EN } = globalThis, lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), js = lies('app.js');
const um = (tag, h) => new Date(`${tag}T${String(h).padStart(2, '0')}:20:00`), id = (stand, d) => Tipps.jetzt(stand, d)?.id ?? null, H = '2026-12-30';

test('Ein Tipp kommt nur zu seiner Tageszeit, Licht nie abends', () => {
  assert.deepEqual([5, 7, 12, 16, 19, 23].map(h => id({}, um(H, h))), [null, 'morgen', 'wasser', 'wasser', null, null]);
  assert.equal(id({ morgen: '2026-12-01', wasser: '2026-12-10' }, um(H, 12)), 'tag');
  assert.equal(id({ morgen: '2026-12-01', wasser: '2026-12-10' }, um(H, 16)), null);
  assert.equal(id(undefined, um(H, 7)), 'morgen');
});
test('Höchstens ein Tipp in sieben Tagen, jeder nur an einem Tag', () => {
  assert.equal(id({ morgen: H }, um(H, 8)), 'morgen'); // am selben Tag bleibt er stehen
  assert.equal(id({ morgen: H }, um(H, 12)), null); // und macht keinem anderen Platz
  assert.equal(id({ morgen: H, zu: H }, um(H, 8)), null); // weggelegt
  assert.equal(id({ morgen: H }, um('2027-01-05', 9)), null);
  assert.equal(id({ morgen: H }, um('2027-01-06', 9)), 'wasser');
  assert.equal(id({ morgen: '2026-01-01', wasser: '2026-02-01', tag: '2026-03-01' }, um(H, 12)), null);
});
test('Jeder Tipp führt zu einem Thema mit Quellen und steht dort im selben Wortlaut', () => {
  for (const x of Tipps.LISTE) { const w = W[x.zu]; assert.ok(w.thema && w.quellen.length >= 2, x.id); assert.ok(w.kurz.includes(x.text), x.id); }
  assert.ok(W['Genug trinken'].hinweis.includes('Herz- oder Nierenschwäche')); // die Ausnahme fehlt nie
  assert.ok(Tipps.LISTE.find(x => x.id === 'wasser').dazu.includes('Herz- oder Nierenschwäche'));
});
test('Alle Texte haben eine englische Fassung', () => {
  for (const k of [...Tipps.LISTE.flatMap(x => [x.text, x.dazu]), ...Tipps.SPRUECHE, ...Tipps.vorschlaege([]).map(x => x.name)]) assert.ok(Object.hasOwn(EN.texte, k), k);
});
test('Vorschläge sind gültige Erinnerungen und fallen weg, sobald es sie gibt', () => {
  const v = Tipps.vorschlaege([]); assert.deepEqual(v.map(x => x.id), ['vor-wasser', 'vor-licht']);
  assert.deepEqual(v.map(x => Wann.text(x)), ['Alle 2 Stunden von 08:00 bis 20:00', 'Jeden Tag um 08:00']);
  const meta = Object.fromEntries(v.map(x => [x.id, { ...x, art: 'frei', eintrag: false }]));
  assert.deepEqual(Erinnern.zeiten(meta['vor-wasser']), ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00']);
  assert.ok(Erinnern.faellig(meta, [], um(H, 10)).every(x => !Erinnern.istEintrag(x)));
  assert.equal(Erinnern.faellig(meta, [], um(H, 10)).length, 2);
  assert.deepEqual(Tipps.vorschlaege(Erinnern.liste(meta)), []);
  assert.deepEqual(Tipps.vorschlaege([{ id: 'x', name: ' wasser trinken' }]).map(x => x.id), ['vor-licht']);
  assert.deepEqual(Tipps.vorschlaege([{ id: 'x', name: 'Drink water' }]).map(x => x.id), ['vor-licht']);
});
test('Spruch des Tages: aus, bis man ihn einschaltet, jeden Tag der nächste', () => {
  assert.match(js, /const spruchZeile = \(\) => meta\('start'\)\.spruch === true \?/);
  const n = Tipps.SPRUECHE.length, l = Array.from({ length: n }, (_, i) => Tipps.spruch(`2027-01-${String(i + 1).padStart(2, '0')}`));
  assert.equal(new Set(l).size, n); assert.equal(Tipps.spruch('2027-01-05'), l[4]);
});
test('Die Karte kommt allein, nicht in der Schwangerschaft und nicht vor dem ersten Eintrag', () => {
  assert.match(js, /const tippJetzt = \(\) => !\(rueckAngebot\(\) \|\| musterOffen\(\) \|\| mahnInnen\(\) \|\| einbauKarte\(false\) \|\| Krank\.laeuft\(meta\('krank'\), heute\(\)\)\.some\(s => !krIstZu\(s\)\)\) && !lauf\(\) && log\(\)\.length \?/);
  assert.match(js, /document\.hidden \|\| Schloss\.zu\(\) \|\| blatt\.open \|\| app\.inert \|\| getComputedStyle\(app\)\.opacity < 1 \|\| meta\('tipps'\)\[id\]\) return;/);
});
test('Gezählt wird nur eine sichtbare Karte, und nach ihrer Tageszeit verschwindet sie auch bei offener App', () => {
  assert.match(js, /if \(a\.top >= s\.bottom \|\| a\.bottom <= s\.top\) return;/);
  assert.match(js, /\['animationend', 'transitionend'\]\) app\.addEventListener\(w, ev => \{ if \(ev\.target === app\) merkeTipp\(\); \}\);/); // nach dem fallenden Mond noch einmal
  assert.match(js, /if \(tippJetzt\(\)\?\.id !== id\) return zeitstrahl\(\);[^\n]*\n  db\.ergaenze\('meta\/tipps'/); // ein abgelaufener Tipp zählt nicht
  assert.match(js, /nachladen\(s\); setTimeout\(merkeTipp\);/); // ein Sprung zu einem Tag blättert erst nach dem Zeichnen
  assert.match(js, /mahnInnen\(\) !== mahnStand \|\| tippJetzt\(\)\?\.id !== tippStand\) zeitstrahl\(\);/);
});
test('Die Datei wird geladen und offline gehalten', () => { for (const f of ['index.html', 'sw.js']) assert.ok(lies(f).includes('/tipps.js'), f); });
