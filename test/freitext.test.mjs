import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/gesagt.js';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = re => js.match(re)[0];
const T = s => s[0], E = s => s ?? '', hat = zeile(/const hatWort = .*/);
const feld = (B, { an = true, rest = 1, lokal = false, ton = true } = {}) => new Function('B', 'T', 'E', 'db', 'freiAn', 'uebrig', 'icon', 'ausSatz', 'genugSatz', 'kannTon', hat + js.match(/const nimmtAuf = [\s\S]*?(?=const zeigeWort)/)[0] + 'return wortFeld();')(B, T, E, { lokal: () => lokal }, () => an, () => rest, () => '', () => 'grenze', () => 'genug', ton);

test('Textfeld im Eintragen-Blatt: tippen geht erst nach der Zustimmung und solange für heute etwas übrig ist', () => {
  assert.match(feld({}), /<textarea[^>]* name="wort"/);
  for (const x of [{ an: false }, { rest: 0 }]) { assert.match(feld({}, x), /<button[^>]* data-wort>/); assert.doesNotMatch(feld({}, x), /<textarea/); }
  assert.match(feld({ wort: 'schon getippt' }, { rest: 0 }), /<textarea[^>]*>schon getippt</, 'Getipptes verschwindet nicht');
});
test('Das Feld sagt schon leer, dass es unten ausfüllt, und der Knopf dafür steht direkt daran', () => {
  assert.match(feld({}), /<label[^>]*>Schreib oder sprich, unten wird es ausgefüllt</); assert.match(feld({}, { ton: false }), /<label[^>]*>Schreib los, unten wird es ausgefüllt</); assert.doesNotMatch(feld({}), /data-fuell/);
  assert.match(feld({ wort: 'Test' }), /data-fuell>/); assert.doesNotMatch(feld({ wort: 'Test', wstand: 'laeuft' }), /data-fuell/);
  assert.match(feld({ wort: '', wstand: 'gefuellt' }), /Unten ausgefüllt[^<]*<[^>]*><button[^>]* data-wortweg>/);
});
test('Textfeld im Eintragen-Blatt: ohne Speichern auf dem Server gibt es keine KI, beim Bearbeiten und Erinnern stört es', () => {
  assert.equal(feld({}, { lokal: true }), ''); assert.equal(feld({ id: '1' }), ''); assert.equal(feld({ mahn: {} }), '');
});
test('Ohne Zustimmung geht kein Text an die KI, stattdessen kommt die Frage', async () => {
  const lauf = async an => { const rufe = []; await new Function('B', 'freiLeer', 'freiBlatt', 'freiAn', 'deute', 'zeigeWort', 'standNach', js.match(/async function fuelle\(\) \{[\s\S]*?\n\}/)[0] + 'return fuelle();')({ wort: ' Kopfweh ', t: 'x' }, () => ({ kind: 'frei' }), () => rufe.push('frage'), () => an, async t => { rufe.push('ki ' + t); throw new Error('aus'); }, () => {}, () => 'fehler'); return rufe; };
  assert.deepEqual(await lauf(true), ['ki Kopfweh']); assert.deepEqual(await lauf(false), ['frage']);
});
const { Gesagt } = globalThis, art = n => n === 'Magnesium' ? 'supp' : 'med', T0 = '2026-12-29T18:00:20.000Z', T1 = '2026-12-29T13:00:00.000Z';
const kopf = { kind: 'symptom', side: 'k', name: 'Kopfschmerzen' }, nudeln = { kind: 'essen', teile: ['Nudeln'] };
test('Verteilen: Was zur Zeit des Entwurfs gehört, füllt ihn aus, je Art einmal', () => {
  const r = Gesagt.verteile([{ kind: 'stimmung', level: 4 }, kopf, nudeln, { kind: 'med', name: 'Ibuprofen' }, { kind: 'med', name: 'Magnesium' }, { kind: 'sex' }, { ...kopf, name: 'Schwindel', t: '2026-12-29T18:00:00.000Z' }], { t: T0 }, art, true);
  assert.equal(r.stim, 4); assert.deepEqual(r.symptome.map(x => x.name), ['Kopfschmerzen', 'Schwindel']); assert.deepEqual(Object.keys(r.dazu), ['essen', 'med', 'supp', 'sex']); assert.deepEqual(r.rest, []); assert.equal(r.t, T0);
});
test('Verteilen: Andere Zeiten, Unklares und schon Belegtes bleiben als eigene Zeile sichtbar, nichts geht verloren', () => {
  const l = [{ kind: 'stimmung', level: 2, t: T1 }, { ...kopf, t: T1 }, nudeln, { kind: 'essen', teile: ['Kaffee'] }, { kind: 'stuhl', typ: null }, { kind: 'offen', worte: 'Test' }, { kind: 'med', name: 'Ibuprofen' }];
  const r = Gesagt.verteile(l, { t: T0, dazu: { med: { name: 'Pille' } } }, art, false);
  assert.deepEqual(r.dazu, { essen: nudeln }); assert.deepEqual(r.rest, l.filter(x => x !== nudeln)); assert.equal(r.stim, null);
});
test('Verteilen: Gilt für alles dieselbe Zeit, übernimmt sie nur ein leerer Entwurf', () => {
  const l = [{ ...kopf, t: T1 }, { ...nudeln, t: T1 }];
  assert.equal(Gesagt.verteile(l, { t: T0 }, art, true).t, T1); assert.equal(Gesagt.verteile(l, { t: T0 }, art, true).rest.length, 0);
  assert.equal(Gesagt.verteile(l, { t: T0 }, art, false).t, T0); assert.equal(Gesagt.verteile(l, { t: T0 }, art, false).rest.length, 2);
});
test('Zurück und Schließen behalten Text, Zeit und was sonst schon angetippt war', () => {
  const davor = B => new Function('B', zeile(/const davor = .*/) + 'return davor();')(B), alt = { mehr: ['Test'], wort: 'alt', t: '1' };
  assert.deepEqual(davor({ text: 'neu', t: '1', davor: { ...alt } }), { ...alt, wort: 'neu' });
  assert.deepEqual(davor({ text: 'neu', t: '2', davor: { ...alt } }), { ...alt, wort: 'neu', t: '2', zeitFest: true });
  assert.match(js, /if \(B\?\.davor\) B = davor\(\); const offen = B &&/, 'auch beim Schließen des Blattes');
});
test('Die Frage nach der Zustimmung bekommt den Fokus, auch wenn das Blatt schon offen war', () => {
  assert.match(js, /if \(!freiAn\(\)\) \{ oeffne\(T`Einfach erzählen`[^\n]*if \(typeof fokus === 'string'\) \$\('#titel'\)\.focus\(\); return; \}/);
});
test('Das Mikrofon am Feld braucht dieselbe Zustimmung und denselben Rest wie das Tippen', () => {
  assert.match(feld({}), /data-wortton /); assert.doesNotMatch(feld({}, { ton: false }), /wortton/);
  for (const x of [{ an: false }, { rest: 0 }]) { assert.match(feld({}, x), /data-wort="ton"/); assert.doesNotMatch(feld({}, x), /data-wortton/); }
  assert.match(feld({ wstand: 'hoert' }), /readonly[\s\S]*Aufnahme beenden[\s\S]*data-worttonweg/, 'beim Zuhören lässt es sich beenden und verwerfen');
});
test('Die Gesichter stehen über dem Feld, „Wie gestern“ darunter, und ein selbst angetipptes Gesicht bleibt', () => {
  assert.match(js, /return stimmReihe\(true\) \+ wortFeld\(\) \+ [^\n]*kurz_\(\)\)/); assert.match(js, /const kurz_ = [^\n]*wieGestern\(\)/);
  assert.match(js, /if \(v\.stim && !b\.stimFest\) b\.stim = v\.stim;/); assert.match(js, /B\.stimFest = !!B\.stim;/); assert.match(js, /B\.stim \|\|= g\.stim;/);
});
test('Was in kein Feld passt, landet in der Notiz: hinter dem, was dort schon steht, und die Zeile am Feld sagt es', async () => {
  const lauf = async (B, mehr) => { const b = { wort: 'x', t: T0, mehr: [], ...B };
    await new Function('B', 'freiAn', 'deute', 'zeigeWort', 'liesRaeder', 'Gesagt', 'mittelArt', 'anzahl', 'LEER', 'zeigeBlatt', '$', 'NOTIZ_MAX', 'gezeigt', js.match(/async function fuelle\(\) \{[\s\S]*?\n\}/)[0] + 'return fuelle();')(b, () => true, async () => ({ stand: '', liste: [], stim: null, ...mehr }), () => {}, () => {}, Gesagt, art, () => 0, () => ({}), () => {}, () => ({ classList: { add() {} }, focus() {} }), 5000, null);
    return b; };
  let b = await lauf({ note: 'Schon da ' }, { liste: [kopf, { kind: 'offen', worte: 'arzttermin' }], rest: 'Um 10 Uhr Arzttermin' });
  assert.equal(b.note, 'Schon da\nUm 10 Uhr Arzttermin'); assert.equal(b.vorher.note, 'Schon da ', '„Text ändern“ nimmt es zurück'); assert.deepEqual(b.liste, [], 'nicht zusätzlich als unverstandene Karte'); assert.equal(b.wstand, 'gefuellt');
  b = await lauf({}, { rest: 'Gut geschlafen' }); assert.equal(b.note, 'Gut geschlafen'); assert.equal(b.wstand, 'gefuellt'); assert.ok(b.nurNotiz);
  b = await lauf({ note: 'Schon da' }, { liste: [kopf], rest: '' }); assert.equal(b.note, 'Schon da');
  assert.equal((await lauf({}, {})).wstand, 'nichts');
  b = await lauf({ note: 'x'.repeat(4995) }, { liste: [kopf], rest: 'Gut geschlafen' }); assert.equal(b.note.length, 4995); assert.equal(b.wort, 'Gut geschlafen', 'in eine volle Notiz wird nichts halb geschrieben'); assert.equal(b.wstand, 'voll'); assert.match(feld({ wort: 'x', wstand: 'voll' }), /Notiz ist voll/); assert.match(feld({ wort: 'x', wstand: 'voll', vorher: {} }), /data-fuell[^]*data-wortweg/, 'auch dann geht es zurück'); assert.doesNotMatch(feld({ wort: 'x', vorher: {} }), /data-wortweg/);
  const voll = await lauf(b, { rest: 'Gut geschlafen' }); assert.equal(voll.vorher.wort, 'x', 'nochmal Ausfüllen ändert nicht, wohin es zurück geht'); assert.deepEqual(voll.vorher.mehr, []);
  b = await lauf({ ...voll, note: 'Gekürzt' }, { rest: 'Gut geschlafen' }); assert.equal(b.note, 'Gekürzt\nGut geschlafen'); assert.equal(b.vorher.note, 'Gekürzt', 'die selbst gekürzte Notiz bleibt'); assert.equal(b.vorher.wort, 'x'); assert.match(js, /B = b\.wstand === 'voll' \? \{ \.\.\.b\.vorher, note: b\.note \} : b\.vorher/);
  assert.equal((await lauf({ ...voll, wort: 'Neu', vorher: null }, { rest: 'Neu' })).vorher.wort, 'Neu', 'neuer Text, neuer Stand');
  assert.match(js, /B\.notiert \?/); assert.doesNotMatch(feld({ wstand: 'gefuellt' }), /Notiz/);
});
