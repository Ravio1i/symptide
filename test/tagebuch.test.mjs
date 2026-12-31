import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/tagebuch.js';
import * as Aktiv from '../src/aktiv.js';
const { Tagebuch: B } = globalThis, js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const TEXT = 'Ich war im Gym und dann hatte ich Kopfschmerzen. Schöner Tag.', GYM = [11, 14], KOPF = [34, 47];
const gym = { kind: 'aktiv', name: 'Gym', stelle: GYM }, kopf = { kind: 'symptom', side: 'k', name: 'Kopfschmerzen', level: 2, stelle: KOPF }, an = (t, l) => l.map(x => x.stelle && t.slice(...x.stelle));

test('Zerlegen: Text und Stellen ergeben wieder den ganzen Text, Überlappendes wird eine Stelle, Ungültiges fällt weg', () => {
  const l = B.stuecke(TEXT, [{ von: 34, bis: 47, id: 'b' }, { von: 11, bis: 14, id: 'a' }, { von: 40, bis: 48, id: 'c' }, { von: 60, bis: 99, id: 'd' }, { von: 5, bis: 5, id: 'e' }]);
  assert.equal(l.map(x => x.text).join(''), TEXT); assert.deepEqual(l.filter(x => x.ids).map(x => [x.text, x.ids]), [['Gym', ['a']], ['Kopfschmerzen.', ['b', 'c']]]);
  assert.deepEqual(B.stuecke('', []), []);
});
test('Text ändern: Stellen wandern mit, nur berührte verlieren ihre Stelle', () => {
  const geh = neu => { const { da, weg } = B.mitziehen(TEXT, neu, [gym, kopf]); return [an(neu, da), weg.length]; };
  assert.deepEqual(geh('Gestern: ' + TEXT), [['Gym', 'Kopfschmerzen'], 0]); assert.deepEqual(geh(TEXT + ' Danach müde.'), [['Gym', 'Kopfschmerzen'], 0]);
  assert.deepEqual(geh(TEXT.replace('dann', 'danach')), [['Gym', 'Kopfschmerzen'], 0]);
  assert.deepEqual(geh(TEXT.replace('Kopfschmerzen', 'Ruhe')), [['Gym'], 1]); assert.deepEqual(geh(TEXT.replace('Gym', 'Gymnasium')), [['Kopfschmerzen'], 1], 'aus dem Wort wurde ein anderes');
  assert.deepEqual(geh(''), [[], 2]);
});
test('Neu gelesen: Eingestelltes bleibt, Neues kommt nur aus dem geänderten Teil, Gespeichertes verschwindet nie', () => {
  const l = [gym, { ...kopf, level: 3 }], neu = TEXT + ' Müde.', muede = { kind: 'symptom', side: 'k', name: 'Müdigkeit', level: 2, stelle: [TEXT.length + 1, TEXT.length + 5] };
  let r = B.abgleich(TEXT, neu, l, [gym, kopf, muede]); assert.deepEqual(r.map(x => [x.name, x.level]), [['Gym', undefined], ['Kopfschmerzen', 3], ['Müdigkeit', 2]]);
  r = B.abgleich(TEXT, neu, [kopf], [gym, kopf, muede]); assert.deepEqual(r.map(x => x.name), ['Kopfschmerzen', 'Müdigkeit'], 'Weggenommenes kommt nicht zurück');
  const ohne = TEXT.replace('Kopfschmerzen', 'Ruhe'); assert.deepEqual(B.abgleich(TEXT, ohne, l, [gym]).map(x => x.name), ['Gym']);
  r = B.abgleich(TEXT, ohne, [gym, { ...kopf, id: 'x' }], [gym]); assert.deepEqual(r.map(x => [x.name, x.stelle]), [['Kopfschmerzen', undefined], ['Gym', GYM]], 'der Eintrag steht dann ohne Stelle da');
  assert.equal(B.abgleich(TEXT, TEXT, [gym], [gym, kopf]).length, 2, 'derselbe Text, mit KI nochmal gelesen');
});
test('Neu gelesen: Ändert sich der Satz, gilt darin das Neue, außer man hat es selbst gestellt', () => {
  const alt = 'Ich habe Kopfschmerzen. Yoga war gut.', k = { ...kopf, stelle: [9, 22] }, y = { kind: 'aktiv', name: 'Yoga', min: 30, stelle: [24, 28] }, nein = alt.replace('habe', 'habe keine');
  assert.deepEqual(B.abgleich(alt, nein, [k, y], []).map(x => x.name), ['Yoga']); assert.equal(B.abgleich(alt, nein, [{ ...k, id: 'x' }], []).length, 1, 'Eingetragenes bleibt'); assert.equal(B.abgleich(alt, nein, [{ ...k, eigen: true }], []).length, 1);
  assert.deepEqual(B.abgleich(nein, alt, [], [k, y]).map(x => x.name), ['Kopfschmerzen'], 'ohne „keine“ kommt es dazu');
  const f = B.abgleich(alt, 'Gestern: ' + alt, [k], [{ ...k, t: 'neu', stelle: [18, 31] }]); assert.equal(f[0].t, 'neu');
  const l = { ...k, level: 1, stelle: [0, 21] }, s = { ...k, level: 3, stelle: [0, 20] }, neu = x => B.abgleich('leichte Kopfschmerzen', 'starke Kopfschmerzen', [{ ...l, ...x }], [s])[0];
  assert.equal(neu({}).level, 3); assert.deepEqual([neu({ id: 'x', note: 'n' }).level, neu({ id: 'x', note: 'n' }).id, neu({ id: 'x', note: 'n' }).note], [3, 'x', 'n']); assert.equal(neu({ hand: { level: true } }).level, 1);
  assert.deepEqual([neu({ t: 'mein', hand: { t: true } }).t, neu({ t: 'mein', hand: { t: true } }).level], ['mein', 3], 'die eigene Uhrzeit hält die neue Stärke nicht auf'); assert.equal(neu({ id: 'x', t: 'mein', hand: { t: true } }).level, 3);
  const essen = { kind: 'essen', teile: ['Reis', 'Tee'], stelle: [0, 12] }, e = B.abgleich('Reis und Tee.', 'Gestern Reis und Tee.', [{ ...essen, teile: ['Reis'], hand: { teile: true } }], [{ ...essen, t: 'neu', stelle: [8, 20] }]); assert.deepEqual(e.map(x => [x.teile, x.t]), [[['Reis'], 'neu']]);
  const ohne = B.nurText('leichte Kopfschmerzen', 'nichts', [l, { ...l, id: 'x' }]); assert.deepEqual(ohne.map(x => x.stelle), [undefined, undefined]); assert.equal(B.nurText('leichte Kopfschmerzen', 'nichts', [l, { ...l, id: 'x' }], true).length, 1);
});
test('Neu gelesen: Ein gleicher Eintrag nimmt dem anderen den Fund nicht weg, selbst Markiertes bleibt, Übernommenes wird ganz neu gelesen', () => {
  const alt = 'Um 9 Kopfschmerzen. Yoga war gut. Um 12 Kopfschmerzen.', neu = 'Yoga war gut. Um 12 Kopfschmerzen.', k = (id, t, level, a) => ({ kind: 'symptom', side: 'k', name: 'Kopfschmerzen', id, t, level, stelle: [a, a + 13] });
  assert.deepEqual(B.abgleich(alt, neu, [k('a', '9', 1, 5), k('b', '12', 2, 40)], [{ ...k(undefined, '12', 2, 20) }]).map(x => [x.id, x.t, x.level, x.stelle]), [['a', '9', 1, undefined], ['b', '12', 2, [20, 33]]]);
  const tee = { kind: 'essen', teile: ['Tee'], eigen: true, stelle: [0, 3] }; assert.equal(B.abgleich('Tee war gut.', 'Tee war sehr gut.', [tee], []).length, 1);
  assert.equal(B.abgleich('Tee war gut.', 'Tee war sehr gut.', [tee], [{ ...tee, eigen: undefined }])[0].eigen, true);
  const nein = 'Ich habe keine Kopfschmerzen.', x = { ...kopf, stelle: [15, 28] }; assert.equal(B.abgleich(nein, nein, [x], []).length, 1); assert.deepEqual(B.abgleich(nein, nein, [x], [], true), []);
  assert.deepEqual([B.wohin('gut', 'Heute war alles gut', [0, 3]), B.wohin('gut', 'mies', [0, 3]), B.wohin('gut', 'gut', null)], [[16, 19], null, null]);
});
test('Speichern: Die Stelle steht nur beim Tagebuch, der Eintrag ist ein gewöhnlicher', () => {
  const { eintraege, marken } = B.teile([gym, { ...kopf, stelle: undefined }, kopf], ['a', 'b', 'c']);
  assert.ok(eintraege.every(x => !('stelle' in x))); assert.deepEqual(marken, [{ von: 11, bis: 14, id: 'a' }, { von: 34, bis: 47, id: 'c' }]);
  const n = { id: 'n', kind: 'notiz', note: TEXT, marken }; assert.ok(B.ist(n)); assert.ok(!B.ist({ kind: 'notiz', note: 'x' })); assert.equal(B.woher([n, { id: 'a' }]).get('a'), n); assert.equal(B.woher([n]).get('b'), undefined);
  assert.deepEqual(B.satz(TEXT, marken[1]), ['Ich war im Gym und dann hatte ich ', 'Kopfschmerzen', '']);
});
test('Ein Stichwort ist noch kein Tagebuch, ein erzählter Satz schon', () => {
  assert.ok(B.erzaehlt(TEXT, [gym, kopf])); assert.ok(!B.erzaehlt('leichte Kopfschmerzen', [{ stelle: [0, 21] }])); assert.ok(!B.erzaehlt('Kopfschmerzen seit 14 Uhr', [{ stelle: [0, 13] }]));
});
const W = [['Kopfschmerzen', { kind: 'symptom', side: 'k', name: 'Kopfschmerzen' }], ['Headache', { kind: 'symptom', side: 'k', name: 'Kopfschmerzen' }], ['Wut', { kind: 'symptom', side: 'g', name: 'Wut' }], ['Gym', { kind: 'aktiv', name: 'Gym' }]];
const f = (t, s) => B.finde(t, W, s).map(x => [t.slice(...x.stelle), ...(x.level ? [x.level] : []), ...(x.wann ? [x.wann] : [])]);
test('Ohne KI: bekannte Wörter mit Stärke und Zeit, Verneintes und Teile anderer Wörter nicht', () => {
  assert.deepEqual(f('Ich war gestern abend im Gym und dann hatte ich starke Kopfschmerzen.'), [['Gym', 'gestern abend'], ['starke Kopfschmerzen', 3, 'gestern abend']]);
  assert.deepEqual(f('Um 14 Uhr leichte Kopfschmerzen'), [['leichte Kopfschmerzen', 1, 'Um 14 Uhr']]); assert.deepEqual(f('Kopfschmerzen'), [['Kopfschmerzen', 2]]);
  for (const t of ['Keine Kopfschmerzen', 'Kopfschmerzen hatte ich nicht', 'ohne Kopfschmerzen', 'Morgen will ich ins Gym', 'Ich wollte ins Gym', 'Keine Wut und Kopfschmerzen', 'Das Gymnasium', 'wütend und gewutet']) assert.deepEqual(f(t), [], t);
  for (const t of ['Keine Lust, aber Kopfschmerzen', 'Ich hatte keine Wut und habe Kopfschmerzen']) assert.deepEqual(f(t), [['Kopfschmerzen', 2]], t);
});
test('Ohne KI auf Englisch', () => {
  assert.deepEqual(f('I had a severe headache last night.', 'en'), [['severe headache', 3, 'last night']]); assert.deepEqual(f('No headache today', 'en'), []); for (const t of ["I didn't have a headache", 'I wanted to go to the gym']) assert.deepEqual(f(t, 'en'), [], t);
});
test('Marken: Text und Namen landen maskiert im HTML, gestrichelt nur, was noch nicht eingetragen ist', () => {
  const E = s => String(s).replace(/</g, '&lt;'), T = (s, ...w) => s.reduce((a, x, i) => a + w[i - 1] + x), m = new Function('Tagebuch', 'E', 'T', 'wort', 'markBild', 'markFarbe', js.match(/function markiert\([\s\S]*?\n\}/)[0] + 'return markiert;')(B, E, T, e => e.name, () => '', () => 'k');
  const t = '<b>Gym</b> war gut', h = m(t, [{ von: 3, bis: 6, id: 'a' }, { von: 11, bis: 14, id: 'weg' }], id => id === 'a' ? { name: '<i>' } : null, { worte: true, vor: () => true });
  assert.doesNotMatch(h, /<b>|<i>/); assert.match(h, /class="mk vor" role="button" tabindex="0" data-mk="a"/); assert.match(h, /data-w="11" role="button" tabindex="-1">war</, 'ein gelöschter Eintrag lässt nur den Text stehen');
  assert.equal(h.match(/data-w="\d+" role="button" tabindex="0"/g).length, 1, 'nur ein Wort ist mit Tab zu erreichen');
  assert.doesNotMatch(m(t, [{ von: 3, bis: 6, id: 'a' }], () => ({ name: 'Gym' })), /vor"|data-w/);
});
test('Aktivität erkennt der Server auch nach „gestern abend“', () => {
  const g = t => Aktiv.de.finde(` ${t} `).map(x => [x.name, x.wann]); assert.deepEqual(g('ich war gestern abend im gym'), [['Gym', 'gestern abend']]); assert.deepEqual(g('gestern abend war er im gym'), []);
  assert.deepEqual(Aktiv.en.finde(' i was yesterday evening at the gym ').map(x => x.name), ['Gym']);
});
test('Faden: verbindet das Tagebuch mit seinen Einträgen, zieht an fremden vorbei und endet am letzten', () => {
  const m = id => ({ von: 0, bis: 1, id }), n = (id, ...ids) => ({ id, kind: 'notiz', note: 'Test', marken: ids.map(m) }), e = id => ({ id, kind: 'symptom' });
  const f = B.faeden([e('davor'), e('a'), e('fremd'), e('b'), n('n', 'a', 'b', 'anderer Tag'), e('danach')]), kurz = id => f.get(id)?.map(x => [x.eigen, x.oben, x.unten]);
  assert.deepEqual(kurz('a'), [[true, 0, -1]]); assert.deepEqual(kurz('fremd'), [[false, -1, -1]], 'zieht auf derselben Seite vorbei');
  assert.deepEqual(kurz('b'), [[true, -1, 1]], 'pendelt'); assert.deepEqual(kurz('n'), [[true, 1, 0]]); assert.equal(f.has('davor') || f.has('danach'), false);
  assert.equal(B.faeden([e('a'), n('n', 'weg')]).size, 0, 'ohne Eintrag am selben Tag kein Faden'); assert.equal(B.faeden([e('a'), { id: 'n', kind: 'notiz', note: 'Test' }]).size, 0);
  const g = B.faeden([n('n', 'b'), e('b'), e('c')]); assert.deepEqual(g.get('n').map(x => [x.oben, x.unten]), [[0, -1]], 'das Tagebuch kann auch zuerst kommen');
});
test('Faden: Zwei Tagebücher nebeneinander behalten je ihre Seite', () => {
  const n = (id, ...ids) => ({ id, kind: 'notiz', note: 'Test', marken: ids.map(id => ({ von: 0, bis: 1, id })) }), e = id => ({ id, kind: 'symptom' });
  const f = B.faeden([e('a'), e('b'), n('x', 'a'), n('y', 'b')]), seiten = b => new Set([...f.values()].flat().filter(s => s.buch === b).flatMap(s => [s.oben, s.unten]).filter(Boolean));
  assert.deepEqual([...seiten('x')], [1]); assert.deepEqual([...seiten('y')], [-1]);
});
test('Faden: Die Stücke zweier Zeilen treffen sich auf derselben Seite, am Eintrag führt er auf die Linie', () => {
  const stueck = new Function('E', js.match(/const fadenStueck = [\s\S]*?\n.*;\n?/)[0] + 'return fadenStueck;')(String), d = f => [...stueck({ buch: 'n', ...f }).matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(d({ eigen: false, oben: -1, unten: -1 }), ['M5 0V100']);
  const [oben, unten] = d({ eigen: true, oben: -1, unten: 1 }); assert.match(oben, /^M5 0C.* 16 100$/); assert.match(unten, /^M16 0C.* 27 100$/);
  assert.equal(d({ eigen: true, oben: 0, unten: -1 }).length, 1, 'am ersten Eintrag beginnt er erst');
});
test('Faden: Was dazugehört, trägt die Farbe des Fadens, auch Pillen in der Mitte ohne Perle', () => {
  const css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8');
  for (const wo of ['.z.tbz .platz+.bead', '.z.tbz .mitte:not(.wahl)']) assert.match(css.split(wo + '{')[1].split('}')[0], /border[^;]*var\(--buch\)/, wo);
});
