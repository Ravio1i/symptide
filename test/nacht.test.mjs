import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'daten']) await import(`../public/${f}.js`);
const tag = structuredClone({ phasen: DATEN.phasen, schwanger: DATEN.schwanger, stimmen: DATEN.stimmen, stimmung: DATEN.stimmung });
await import('../public/nacht.js');
const { Nacht: N, DATEN: D, ENGLISCH: EN } = globalThis, lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), js = lies('app.js'), css = lies('app.css');
const heute = () => structuredClone({ phasen: D.phasen, schwanger: D.schwanger, stimmen: D.stimmen, stimmung: D.stimmung });

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => a.map((x, i) => x * p + b[i] * (1 - p)), lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const licht = c => { const [r, g, b] = c.map(lin); return .2126 * r + .7152 * g + .0722 * b; }, kontrast = (a, b) => { const [x, y] = [licht(a), licht(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// Abstand zweier Farben für das Auge (OKLab, mal 100). Die nächsten zwei Stimmungen liegen am Tag 9,6 auseinander
const lab = c => { const [r, g, b] = c.map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459939 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const abstand = (a, b) => { const p = lab(rgb(a)), q = lab(rgb(b)); return 100 * Math.hypot(...p.map((x, i) => x - q[i])); };

test('Nachtmodus: Schrift ist in jeder Stufe und Phase lesbar, auch auf Karten, Knöpfen und getönten Einträgen', () => {
  for (const [name, f] of Object.entries(N.FARBEN)) for (const [bg, ac] of [...Object.values(f.phasen), ...f.schwanger]) {
    const B = rgb(bg), A = rgb(ac), H = rgb(f.hell), blatt = mix(B, H, .93), karte = mix(blatt, H, .94);
    const paare = { hell: [H, karte], leise: [rgb(f.leise), karte], warn: [rgb(f.warn), karte], akzent: [A, blatt], knopf: [B, A], gewaehlt: [B, rgb(f.voll)], gefuehl: [H, mix(B, A, .8)], stark: [H, mix(B, A, .74)], offen: [H, mix(B, A, .84)] };
    for (const [was, [a, b]] of Object.entries(paare)) assert.ok(kontrast(a, b) >= 4.5, `${name} ${bg} ${was} ${kontrast(a, b).toFixed(2)}`);
    for (const s of f.stimmen) assert.ok(kontrast(rgb(s), blatt) >= 4.5, `${name} ${bg} ${s}`);
  }
});
test('Nachtmodus: Phasen und Stimmungen bleiben auseinanderzuhalten, und jede Stufe hat weniger Blau als die davor', () => {
  let blau = 255;
  for (const [name, f] of Object.entries(N.FARBEN)) {
    for (const l of [Object.values(f.phasen).map(x => x[1]), f.stimmen]) l.forEach((a, i) => l.slice(i + 1).forEach(b => assert.ok(abstand(a, b) > 9, `${name} ${a} ${b} ${abstand(a, b).toFixed(1)}`)));
    const b = rgb(f.hell)[2]; assert.ok(b < blau, name); blau = b;
    assert.deepEqual(Object.keys(f.stimmung), Object.keys(D.stimmung), name);
  }
});
test('Nachtmodus: standardmäßig aus, beim Einschalten gilt Kerze, Unbekanntes stört nicht', () => {
  assert.equal(N.gilt(undefined, '23:00'), ''); assert.equal(N.gilt({}, '23:00'), ''); assert.equal(N.gilt({ art: 'an' }, '12:00'), 'kerze');
  assert.equal(N.gilt({ art: 'an', stufe: 'constructor' }, '12:00'), 'kerze'); assert.equal(N.gilt({ art: 'dämmerung', stufe: 'glut' }, '23:00'), '');
  assert.deepEqual(N.plan({ art: 'abends', von: '25:00', bis: 7 }), { art: 'abends', stufe: 'kerze', von: '21:00', bis: '07:00' });
});
test('Nachtmodus: Abends gilt über Mitternacht und endet genau zur eingestellten Zeit', () => {
  const m = { art: 'abends', stufe: 'glut' };
  assert.deepEqual(['20:59', '21:00', '23:59', '00:00', '06:59', '07:00', '12:00'].map(t => N.gilt(m, t)), ['', 'glut', 'glut', 'glut', 'glut', '', '']);
  assert.deepEqual(['00:59', '01:00', '04:59', '05:00'].map(t => N.gilt({ ...m, von: '01:00', bis: '05:00' }, t)), ['', 'glut', 'glut', '']);
  assert.equal(N.gilt({ ...m, von: '21:00', bis: '21:00' }, '12:00'), 'glut');
});
test('Nachtmodus: Umschalten tauscht nur Farben und lässt nach dem Ausschalten nichts zurück', () => {
  for (const s of Object.keys(N.FARBEN)) {
    assert.equal(N.setze(s), true); assert.equal(N.setze(s), false); assert.equal(D.phasen.m[1], N.FARBEN[s].phasen.m[1]);
    assert.equal(D.phasen.m[2], 'Menstruation'); assert.equal(D.stimmen[0][0], 'Lausig'); assert.equal(nf('#ffffff'), N.FARBEN[s].hell); assert.equal(nf('#123456'), '#123456');
  }
  N.setze(''); assert.deepEqual(heute(), tag); assert.equal(nf('#ffffff'), '#ffffff');
});
test('Nachtmodus: Nach dem Ausschalten sind Variablen und Merkmal weg, und die Mitteilung kommt erst, wenn alles getauscht ist', t => {
  const vars = new Map(), wurzel = { dataset: {}, style: { setProperty: (k, v) => vars.set(k, v), removeProperty: k => vars.delete(k) } }, gesehen = [];
  const alt = { document: globalThis.document, dispatchEvent: globalThis.dispatchEvent };
  t.after(() => { N.setze(''); for (const k in alt) if (alt[k] === undefined) delete globalThis[k]; else globalThis[k] = alt[k]; });
  globalThis.document = { documentElement: wurzel };
  globalThis.dispatchEvent = e => gesehen.push([e.type, N.stufe(), wurzel.dataset.nacht, vars.size, nf('#ffffff')]);
  N.setze('kerze'); assert.equal(vars.get('--hell'), N.FARBEN.kerze.hell); N.setze('');
  assert.equal(vars.size, 0); assert.ok(!('nacht' in wurzel.dataset));
  assert.deepEqual(gesehen, [['nachtwechsel', 'kerze', 'kerze', 17, N.FARBEN.kerze.hell], ['nachtwechsel', '', undefined, 0, '#ffffff']]);
});
test('Nachtmodus: Weiß und die Farben der Phasen und Stimmungen stehen in app.css nur als Variable, sonst leuchten sie nachts', () => {
  const druck = css.slice(css.indexOf('@media print{'), css.indexOf('#druck .termin .tfuss')), rest = css.replace(druck, '').replace(/:root\{--hell:[^}]*\}/, '');
  assert.ok(druck.length > 100); assert.deepEqual(rest.match(/#fff\b|#ffffff\b|rgba\(255,255,255[^)]*\)|:white\b/gi) || [], []);
  for (const f of [...Object.values(tag.phasen).map(x => x[1]), ...tag.stimmen.map(x => x[1])]) assert.ok(!rest.replace(/@property[^}]*\}/g, '').includes(f), f);
  // Dieselben Farben wie am Tag in daten.js
  const v = n => css.match(new RegExp(`--${n}:(#\\w+)`))[1];
  assert.deepEqual(['m', 'f', 'o', 'l'].map(k => v('f' + k)), ['m', 'f', 'o', 'l'].map(k => tag.phasen[k][1])); assert.deepEqual([1, 2, 3, 4, 5].map(i => v('g' + i)), tag.stimmen.map(x => x[1]));
  for (const f of ['fahrt.js', 'start.js', 'app.js']) assert.deepEqual(lies(f).match(/(?<!nf\()'#fff(fff)?'|(rgba\(|\[)255, ?255, ?255/gi) || [], [], f);
});
test('Nachtmodus: In der Drift bleibt deren Farbe, das Schloss zieht nach, und die offene Seite sagt immer die richtige Uhrzeit', () => {
  assert.match(js, /Nacht\.gilt\(liesMeta\('nacht'\)/); // nicht der Stand vom Beginn der Fahrt
  assert.match(js, /if \(!Fahrt\.offen\(\)\) faerbe\(\[f\[0\]/); assert.match(js, /if \(\$\('#nstatus'\)\) \$\('#nstatus'\)\.textContent = nachtSatz\(\)/);
  assert.match(js, /function tuer\([^\n]*\n[^\n]*if \(!nacht\(\)\) himmel\(\)/); // nach dem Abmelden bleiben die Farben der letzten Person nicht stehen
  assert.match(lies('schloss.js'), /addEventListener\('nachtwechsel', \(\) => \{ if \(zu\) farbe\.content = nf/);
  assert.match(css, /\[data-nacht\] \.btn\.weg:not\(\.email\)\{color:var\(--bg\)\}/);
});
test('Nachtmodus: gilt vor dem ersten Bild, wechselt von selbst mit der Uhr und verspricht nichts zur Gesundheit', () => {
  assert.match(js, /if \(!S\.da\) return;\n  nacht\(\);\n  mondfall\(\);/); assert.match(js, /minute = jetzt;\n  if \(S\.da && nacht\(\)\) male\(\);/);
  assert.match(js, /ez\('data-konto="nacht"', T`Nachtmodus`/); assert.ok(lies('sw.js').includes("'/nacht.js'"));
  const h = lies('index.html'); assert.ok(h.indexOf('/daten.js') < h.indexOf('/nacht.js') && h.indexOf('/nacht.js') < h.indexOf('/fahrt.js'));
  const seite = js.slice(js.indexOf('const NACHTART'), js.indexOf('const nachtSatz')); assert.doesNotMatch(seite, /schlaf|augen|gesund|melatonin/i);
  for (const t of [...Object.values(N.FARBEN).map(f => f.name), ...[...seite.matchAll(/: '([^']+)'[,} ]/g)].map(x => x[1])]) assert.ok(Object.hasOwn(EN.texte, t), t);
});
