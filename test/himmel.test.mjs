// Was am Himmel mitläuft: Zyklus, Mondphasen, Jahreszeit, Stimmung oder nichts
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
process.env.TZ = 'Europe/Berlin';
for (const f of ['zyklus', 'daten', 'start', 'mond', 'nacht', 'himmel']) await import(`../public/${f}.js`);
const H = globalThis.Himmel, D = globalThis.DATEN, lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const hell = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const jahr = Array.from({ length: 366 }, (_, i) => globalThis.Zyklus.plus('2028-01-01', i));

test('Ohne Wahl bleibt alles wie bisher, Unbekanntes und ein ausgeschalteter Zyklus stören nicht', () => {
  assert.deepEqual([H.art(undefined, true), H.art(undefined, false), H.art('wetter', true), H.art('zyklus', false), H.art('mond', true), H.art('mond', false)], ['zyklus', 'ruhig', 'zyklus', 'ruhig', 'mond', 'mond']);
  assert.equal(H.tag('zyklus', '2028-01-01'), null); assert.deepEqual(H.tag('ruhig', '2028-01-01').f, D.phasen.l.slice(0, 2));
});
test('Die Jahreszeit wechselt mit dem Monat, ihre Farbe fließt ohne Sprung, auch über Silvester', () => {
  assert.deepEqual(['2028-02-29', '2028-03-01', '2028-06-01', '2028-09-01', '2028-12-01', '2028-01-01'].map(t => H.tag('jahr', t).wort), ['Winter', 'Frühling', 'Sommer', 'Herbst', 'Winter', 'Winter']);
  const f = ['2027-12-31', ...jahr].map(t => H.tag('jahr', t).f[1]);
  for (let i = 1; i < f.length; i++) for (const j of [1, 3, 5]) assert.ok(Math.abs(parseInt(f[i].slice(j, j + 2), 16) - parseInt(f[i - 1].slice(j, j + 2), 16)) <= 4, jahr[i - 1]);
});
test('Mondphase: bei Vollmond heller als bei Neumond, das Wort passt dazu', () => {
  const l = jahr.map(t => H.tag('mond', t)), voll = l.find(x => x.wort === 'Vollmond'), neu = l.find(x => x.wort === 'Neumond');
  assert.ok(hell(voll.f[0]) > hell(neu.f[0]) && hell(voll.f[1]) > hell(neu.f[1]));
});
test('Stimmung nimmt die Farben der fünf Stufen, ohne Stimmung bleibt es neutral', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(n => H.tag('stimmung', '2028-01-01', n).f[1]), D.stimmen.map(x => x[1])); assert.equal(H.tag('stimmung', '2028-01-01', undefined).wort, 'Stimmung offen');
});
test('Schrift bleibt überall lesbar: Weiß und Akzent heben sich mindestens 7 zu 1 vom Grund ab', () => {
  for (const x of [...jahr.flatMap(t => [H.tag('mond', t), H.tag('jahr', t)]), ...[1, 2, 3, 4, 5, 0].map(n => H.tag('stimmung', '2028-01-01', n)), H.tag('ruhig', '2028-01-01')]) for (const v of ['#ffffff', x.f[1]]) assert.ok((hell(v) + .05) / (hell(x.f[0]) + .05) >= 7, x.f.join(' '));
});
test('Die Wahl gilt in Timeline, Kalender und Drift und wird nur als Einstellung gespeichert. Kein Dienst wird gefragt', () => {
  const app = lies('app.js');
  assert.match(app, /const grund = .*mitlauf\(t, art\)\?\.f \|\| zyklusGrund\(t, p\);/); assert.match(app, /farben: \(t, tl\) => \{ const f = grund\(t\)/); assert.match(app, /db\.ergaenze\('meta\/start', \{ himmel: ev\.target\.value \}\)/);
  assert.doesNotMatch(lies('himmel.js'), /fetch|https?:|geolocation/); assert.match(lies('sw.js'), /'\/himmel\.js'/); assert.match(lies('index.html'), /src="\/himmel\.js"/);
});
test('In der Fahrt bleiben die Stimmungen vom Start, danach gilt wieder der neue Stand. Was noch nicht war, zählt in der Fahrt nicht', () => {
  const app = lies('app.js'), hole = r => app.match(r)[0], bau = new Function('stand', 'liste', `const db = { stand: () => stand.n }, log = () => liste.l, Z = { tag: t => t.slice(0, 10) }; let laStand = null, laJe = {}, metaFest = null; ${hole(/const stimmungJe = .*/)} ${hole(/const letzteStimmung = .*/)}
    return { frage: letzteStimmung, los() { ${hole(/let l = log\(\)\.filter\(.*?<= Date\.now\(\)\);/)} ${hole(/metaFest = \{ laune: stimmungJe\(l\) \};/)} }, aus() { metaFest = null; } };`);
  const am = (ms, level) => ({ kind: 'stimmung', t: new Date(ms).toISOString(), level }), mittag = new Date().setUTCHours(0, 0, 0, 0) - 432e5, tag = new Date(mittag).toISOString().slice(0, 10), morgen = Date.now() + 864e5;
  const stand = { n: 1 }, liste = { l: [am(mittag, 1), am(morgen, 5)] }, f = bau(stand, liste);
  f.los(); stand.n = 2; liste.l = [am(mittag, 4)]; assert.equal(f.frage(tag), 1); assert.equal(f.frage(new Date(morgen).toISOString().slice(0, 10)), undefined); f.aus(); assert.equal(f.frage(tag), 4);
});
test('Zurück aus Zyklus und Schwangerschaft führt auf die Seite, von der man kam', () => {
  const app = lies('app.js'), v = (kSeite, profil) => { let wo = null; const k = (s = '') => { wo = s; }; new Function('kSeite', 'profil', 'kontoBlatt', `${app.match(/const vomHimmel = .*/)[0]} return vomHimmel();`)(kSeite, profil, k)(); return wo; };
  assert.deepEqual([v('himmel', true), v('', true), v('himmel', false)], ['himmel', '', '']);
  for (const n of ['zyklusBlatt', 'schwangerBlatt']) assert.match(app.slice(app.indexOf(`function ${n}()`)).slice(0, 260), /stufe = vomHimmel\(\)/, n);
});
test('Im Nachtmodus wird jede Art dunkel und warm, bleibt lesbar, und am Tag ist alles wie vorher', () => {
  const N = globalThis.Nacht, alle = () => [...jahr.flatMap(t => [H.tag('mond', t), H.tag('jahr', t)]), ...[1, 2, 3, 4, 5, 0].map(n => H.tag('stimmung', '2028-01-01', n)), H.tag('ruhig', '2028-01-01')].map(x => x.f);
  const vorher = alle(), blau = h => parseInt(h.slice(5), 16);
  for (const [s, f] of Object.entries(N.FARBEN)) {
    N.setze(s);
    for (const [bg, ac] of alle()) {
      for (const v of [f.hell, ac]) assert.ok((hell(v) + .05) / (hell(bg) + .05) >= 4.5, `${s} ${bg} ${v}`);
      assert.ok(hell(bg) < .02 && blau(ac) <= Math.max(...[...Object.values(f.phasen), ...f.schwanger].map(x => blau(x[1])), ...f.stimmen.map(blau), blau(f.hell), blau(f.leise)), `${s} ${bg} ${ac}`);
    }
    assert.notDeepEqual(H.tag('jahr', '2028-07-14').f, H.tag('jahr', '2028-10-14').f);
  }
  N.setze(''); assert.deepEqual(alle(), vorher);
});
test('Oben steht nur das Wort einer Wahl, die es gibt', () => {
  const zeile = n => lies('app.js').match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
  const wort = (himmel, zyklus) => new Function('Himmel', 'meta', 'mitZyklus', 'lauf', 'letzteStimmung', 'zyklusText', 'T', `${['himmelArt', 'mitlauf', 'phasenText'].map(zeile).join('\n')} return phasenText('2028-07-14', null, '');`)(H, () => ({ himmel }), () => zyklus, () => null, () => 0, () => 'Zyklustext', x => x);
  assert.deepEqual([undefined, 'zyklus', 'wetter', 'ruhig', 'jahr'].map(x => wort(x, false)), ['', '', '', 'Himmel', 'Sommer']);
  assert.deepEqual([undefined, 'zyklus', 'wetter', 'jahr'].map(x => wort(x, true)), ['Zyklustext', 'Zyklustext', 'Zyklustext', 'Sommer']);
});
