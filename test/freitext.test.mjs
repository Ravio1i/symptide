import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/gesagt.js';
import '../public/tagebuch.js';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = re => js.match(re)[0];
const T = s => s[0], E = s => s ?? '', hat = zeile(/const hatWort = .*/);
const teil = (von, bis) => js.slice(js.indexOf(von), js.indexOf(bis, js.indexOf(von)));
const feld = (B, { an = true, rest = 1, lokal = false, ton = true, nein = false } = {}) => new Function('B', 'T', 'E', 'db', 'freiAn', 'uebrig', 'icon', 'ausSatz', 'genugSatz', 'kannTon', 'meta', hat + teil('const hier = ()', 'const zeigeWort') + 'return wortFeld();')(B, T, E, { lokal: () => lokal }, () => an, () => rest, () => '', () => 'grenze', () => 'genug', ton, () => nein ? { frei: false } : {});

test('Textfeld im Eintragen-Blatt: tippen geht erst nach der Zustimmung und solange für heute etwas übrig ist', () => {
  assert.match(feld({}), /<textarea[^>]* name="wort"/);
  for (const x of [{ an: false }, { rest: 0 }]) { assert.match(feld({}, x), /<button[^>]* data-wort>/); assert.doesNotMatch(feld({}, x), /<textarea/); }
  assert.match(feld({ wort: 'schon getippt' }, { rest: 0 }), /<textarea[^>]*>schon getippt</, 'Getipptes verschwindet nicht');
});
test('Das Feld lädt zum Losschreiben ein, und der Knopf zum Finden steht direkt daran', () => {
  assert.match(feld({}), /<label[^>]*>Schreib oder sprich drauflos</); assert.match(feld({}, { ton: false }), /<label[^>]*>Schreib drauflos</); assert.doesNotMatch(feld({}), /data-fuell/);
  assert.match(feld({ wort: 'Test' }), /data-fuell>Einträge finden/); assert.doesNotMatch(feld({ wort: 'Test', wstand: 'laeuft' }), /data-fuell/);
  assert.match(feld({ wort: 'Test', wstand: 'fehler' }), /klappt gerade nicht[^]*data-fuell/, 'nach einem Fehler geht es nochmal');
});
test('Ist der Text gelesen, steht er markiert da statt im Feld. Beim Bearbeiten und Erinnern stört das Feld', () => {
  assert.equal(feld({ buch: { offen: false } }), ''); assert.match(feld({ buch: { offen: true } }), /<textarea/);
  assert.equal(feld({ id: '1' }), ''); assert.equal(feld({ mahn: {} }), '');
});
test('Ohne KI bleibt das Feld: nur auf dem Gerät oder nach einem Nein, das Mikrofon fragt dann neu oder fehlt', () => {
  assert.match(feld({}, { an: false, lokal: true }), /<textarea/); assert.doesNotMatch(feld({}, { an: false, lokal: true }), /wortton/);
  assert.match(feld({}, { an: false, nein: true }), /<textarea[^]*data-wort="ton"/); assert.doesNotMatch(feld({}, { an: false, nein: true }), /data-wortton/);
});
const lies = (B, { an = true, nein = false, mehr } = {}) => { const rufe = [], b = { t: 'x', ...B };
  return new Function('B', 'freiLeer', 'freiBlatt', 'freiAn', 'hier', 'deute', 'deuteHier', 'zeigeWort', 'standNach', 'liesRaeder', 'uebernimmText', 'gezeigt', 'zeigeBlatt', '$', zeile(/const schonGelesen = .*/) + zeile(/const deuten = .*/) + js.match(/async function fuelle\(\) \{[\s\S]*?\n\}/)[0] + 'return fuelle();')(b, () => ({ kind: 'frei' }), () => rufe.push('frage'), () => an, () => nein, async t => { rufe.push('ki ' + t); if (!mehr) throw new Error('aus'); return mehr; }, t => { rufe.push('gerät ' + t); return {}; }, () => {}, () => 'fehler', () => {}, () => rufe.push('da'), null, () => {}, () => null).then(() => ({ rufe, b })); };
test('Ohne Zustimmung geht kein Text an die KI: Erst kommt die Frage, nach einem Nein liest nur das Gerät', async () => {
  const r = await lies({ wort: ' Kopfweh ' }); assert.deepEqual(r.rufe, ['ki Kopfweh']); assert.equal(r.b.wstand, 'fehler'); assert.equal(r.b.wort, ' Kopfweh ', 'nach einem Fehler steht der Text noch da');
  assert.deepEqual((await lies({ wort: 'Kopfweh' }, { an: false })).rufe, ['frage']);
  assert.deepEqual((await lies({ wort: 'Kopfweh' }, { an: false, nein: true })).rufe, ['gerät Kopfweh', 'da']);
});
test('Unveränderter Text wird nicht nochmal geschickt, außer die KI ist inzwischen an', async () => {
  const buch = hier => ({ wort: 'Kopfweh', buch: { text: 'Kopfweh', offen: true, hier } }), ja = await lies(buch(false), { mehr: {} });
  assert.deepEqual(ja.rufe, []); assert.equal(ja.b.buch.offen, false); assert.equal(ja.b.wort, '');
  assert.deepEqual((await lies(buch(true), { mehr: {} })).rufe, ['ki Kopfweh', 'da']);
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
  assert.match(js, /if \(!B\.id && !freiAn\(\)\) \{ oeffne\(T`Einfach erzählen`[^\n]*if \(typeof fokus === 'string'\) \$\('#titel'\)\.focus\(\); return; \}/);
});
test('Das Mikrofon am Feld braucht dieselbe Zustimmung und denselben Rest wie das Tippen', () => {
  assert.match(feld({}), /data-wortton /); assert.doesNotMatch(feld({}, { ton: false }), /wortton/);
  for (const x of [{ an: false }, { rest: 0 }]) { assert.match(feld({}, x), /data-wort="ton"/); assert.doesNotMatch(feld({}, x), /data-wortton/); }
  assert.match(feld({ wstand: 'hoert' }), /readonly[\s\S]*Aufnahme beenden[\s\S]*data-worttonweg/, 'beim Zuhören lässt es sich beenden und verwerfen');
});
test('Die Gesichter stehen über dem Feld, „Wie gestern“ darunter, und ein selbst angetipptes Gesicht bleibt', () => {
  assert.match(js, /return stimmReihe\(true\) \+ wortFeld\(\) \+ [^\n]*kurz_\(\)\)/); assert.match(js, /const kurz_ = [^\n]*wieGestern\(\)/);
  assert.match(js, /if \(!b\.stimFest\) Object\.assign\(b, mehr\.stim/); assert.match(js, /B\.stimFest = !!B\.stim;/); assert.match(js, /B\.stim \|\|= g\.stim;/);
});
// uebernimmText() mit den echten Funktionen darum
const nimm = (b, text, mehr, n = 0) => { new Function('Gesagt', 'Tagebuch', 'mittelArt', 'anzahl', js.match(/function uebernimmText\([\s\S]*?\n\}/)[0] + 'return uebernimmText;')(Gesagt, Tagebuch, art, () => n)(b, text, { liste: [], stim: null, behalten: true, ...mehr }); return b; };
test('Der ganze Text bleibt: Funde kommen mit ihrer Stelle in den Entwurf, angetippte Chips mit demselben Namen gehen darin auf', () => {
  const b = nimm({ t: T0, mehr: [{ side: 'k', name: 'Kopfschmerzen', level: 1 }, { side: 'g', name: 'Traurig', level: 1 }] }, 'Kopfschmerzen, Nudeln, gut', { liste: [{ ...kopf, level: 3, stelle: [0, 13] }, { ...nudeln, stelle: [15, 21] }], stim: 4, stimStelle: [23, 26] }, 2);
  assert.deepEqual(b.liste.map(x => x.stelle), [[0, 13], [15, 21]]); assert.deepEqual(b.mehr.map(x => x.name), ['Traurig']); assert.equal(b.stim, 4); assert.deepEqual(b.stimStelle, [23, 26]); assert.equal(b.buch.text, 'Kopfschmerzen, Nudeln, gut'); assert.equal(b.buch.behalten, true);
  assert.equal(nimm({ t: T0, mehr: [], stim: 2, stimFest: true }, 'gut', { stim: 4, stimStelle: [0, 3] }).stim, 2, 'ein selbst angetipptes Gesicht bleibt');
});
test('Gilt für alles dieselbe andere Zeit, übernimmt sie ein leerer Entwurf, sonst behält jeder Fund seine', () => {
  const mehr = { liste: [{ ...kopf, t: T1, stelle: [8, 21] }] };
  let b = nimm({ t: T0, mehr: [] }, 'gestern Kopfschmerzen', mehr); assert.equal(b.t, T1); assert.equal(b.liste[0].t, undefined);
  b = nimm({ t: T0, mehr: [] }, 'gestern Kopfschmerzen', mehr, 1); assert.equal(b.t, T0); assert.equal(b.liste[0].t, T1);
});
test('Nach einer Textänderung bleibt der selbst gestellte Schalter, und eine Stimmung aus dem Text geht mit ihm', () => {
  const b = nimm({ t: T0, mehr: [] }, 'mir geht es gut', { stim: 4, stimStelle: [0, 15], behalten: true }); b.buch.behalten = false; b.buch.hand = true;
  nimm(b, 'Arzttermin', {}); assert.equal(b.stim, null); assert.equal(b.buch.behalten, false);
});
test('Wer beim Ändern des Textes auf eine andere Seite geht, verliert weder Text noch Funde und trägt nichts doppelt ein', () => {
  const fest = B => { new Function('B', 'Tagebuch', js.match(/function textFest\(\) \{[\s\S]*?\n\}/)[0] + 'textFest();')(B, Tagebuch); return B; };
  const b = fest({ wort: 'Kopfschmerzen und Tee ', liste: [{ ...kopf, stelle: [0, 13] }], buch: { text: 'Kopfschmerzen', offen: true } });
  assert.equal(b.wort, ''); assert.equal(b.buch.offen, false); assert.equal(b.buch.text, 'Kopfschmerzen und Tee'); assert.equal(b.buch.ungelesen, true); assert.equal(b.liste.length, 1); assert.match(js, /function wechsle\([^\n]*\n[^\n]*textFest\(\)/);
  const s = fest({ wort: 'Heute war alles gut', liste: [], stim: 4, stimStelle: [0, 3], buch: { text: 'gut', offen: true } }); assert.deepEqual([s.stim, s.stimStelle], [4, [16, 19]]); assert.match(js, /alt\?\.ungelesen\);/); assert.match(js, /level: 2 \}\), eigen: true, stelle/); assert.match(js, /x\.eigen && x\.kind === 'symptom'/);
  assert.equal(fest({ wort: 'Neu', liste: null }).wort, 'Neu', 'ohne gelesenen Text bleibt es ein Entwurf im Feld');
});
test('Nachsprechen in ein Tagebuch behält die eingetragenen Funde', () => { assert.match(js, /ton: rec, dran: null, stand: '' \}, !b\.buch && \{ liste: null/); });
test('Kein Funktionsname steht zweimal in app.js, der spätere würde den früheren still ersetzen', () => {
  const l = [...js.matchAll(/^(?:async )?function\*? (\w+)/gm)].map(m => m[1]); assert.deepEqual(l.filter((x, i) => l.indexOf(x) !== i), []);
});
