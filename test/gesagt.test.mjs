import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/gesagt.js';
const { zeit, danach, typ } = globalThis.Gesagt, jetzt = new Date(2026, 11, 25, 19, 40); // ein Freitag
const z = (w, j = jetzt) => { const d = zeit(w, j); return d && `${d.getDate()}. ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

test('Gesprochene Zeiten', () => {
  const soll = {
    'gestern abend': '24. 19:00', 'heute morgen': '25. 8:00', mittags: '25. 12:30', 'vor zwei stunden': '25. 17:40', 'vor einer halben stunde': '25. 19:10',
    'um 9': '25. 9:00', 'um 3': '25. 15:00', 'um 8 uhr 30': '25. 8:30', '8:15 uhr': '25. 8:15', 'halb neun': '25. 8:30', 'halb eins': '25. 12:30', 'gestern um sieben abends': '24. 19:00',
    'gestern um 20 uhr': '24. 20:00', 'gestern um 21 uhr 30': '24. 21:30', 'gestern um halb neun': '24. 8:30', 'gestern um eins': '24. 13:00', 'gestern um viertel nach 10': '24. 10:15', 'vorgestern um viertel vor sieben': '23. 6:45',
    'gestern um zehn nach acht': '24. 8:10', 'gestern um dreiviertel neun': '24. 8:45', 'gestern abend um 10': '24. 22:00', 'gestern abend um viertel vor neun': '24. 20:45', 'gestern um kurz nach 8': '24. 8:00', 'am Montag um 14 Uhr': '21. 14:00', 'gestern um 18:45 uhr': '24. 18:45',
    'nachmittags um 4': '25. 16:00', vorgestern: '23. 12:00', 'am montag': '21. 12:00', 'vor drei tagen': '22. 12:00', 'heute nacht um 11': '24. 23:00', 'letzte nacht': '25. 3:00',
    vorhin: '25. 19:10', 'vor ein paar minuten': '25. 19:30', 'seit zwei stunden': '25. 17:40', 'vor anderthalb stunden': '25. 18:10', 'vor einer dreiviertelstunde': '25. 18:55',
  };
  for (const [w, s] of Object.entries(soll)) assert.equal(z(w), s, w);
});
test('Unklares bleibt offen, Zukunft gibt es nicht', () => {
  for (const w of ['', null, 'gerade', 'um 44']) assert.equal(zeit(w, jetzt), null, String(w));
  assert.equal(z('abends', new Date(2026, 11, 25, 17, 5)), '25. 17:05');
});
test('Kurz nach Mitternacht ist gestern gemeint, wenn die Uhrzeit heute noch kommt', () => {
  const nacht = new Date(2026, 11, 26, 0, 11), soll = { 'um 20': '25. 20:00', 'um 20 uhr': '25. 20:00', 'heute abend': '25. 19:00', 'um 3': '25. 15:00', 'um halb zehn abends': '25. 21:30', 'gestern um 20 uhr': '25. 20:00', 'um 0 uhr 5': '26. 0:05' };
  for (const [w, s] of Object.entries(soll)) assert.equal(z(w, nacht), s, w);
  assert.equal(z('um 20 uhr', new Date(2026, 11, 25, 19, 45)), '25. 19:45'); // gleich 20 Uhr heißt jetzt
  assert.equal(z('um 22 uhr'), '24. 22:00');
});
test('Kurz danach zählt ab der genannten Zeit und endet spätestens jetzt', () => {
  assert.deepEqual([10, 60, -15, 0].map(n => danach(zeit('um 9', jetzt), n, jetzt).getTime() - zeit('um 9', jetzt)), [6e5, 36e5, -9e5, 0]);
  assert.equal(+danach(zeit('um 19 uhr 35', jetzt), 10, jetzt), +jetzt); assert.equal(danach(null, 10, jetzt), null);
});
test('Typ nur bei eindeutigen Worten', () => {
  assert.deepEqual(['ganz normal', 'ziemlich flüssig', 'typ 3', 'nicht normal', 'auf dem klo', 'durchfall'].map(typ), [4, 7, 3, null, null, null]);
});
test('Sex: nur eindeutige Angaben zu Schutz, Lust und Schmerzen', () => {
  const de = { 'sex gehabt': {}, 'sex mit kondom': { schutz: 'ja' }, 'ungeschützten sex': { schutz: 'nein' }, 'kein kondom benutzt': { schutz: 'nein' }, 'kondom gerissen': {}, 'nicht verhütet, viel lust': { schutz: 'nein', lust: 3 },
    'hat ein bisschen wehgetan': { weh: 1 }, 'starke schmerzen, wenig lust': { weh: 3, lust: 1 }, 'keine schmerzen': {}, 'hat nicht sehr wehgetan': {}, 'hat wehgetan': {} };
  const en = { 'had sex': {}, 'with a condom': { schutz: 'ja' }, 'without a condom, hurt a bit': { schutz: 'nein', weh: 1 }, 'unprotected, severe pain': { schutz: 'nein', weh: 3 }, 'condom broke': {}, 'no pain, low desire': { lust: 1 }, 'it hurt': {} };
  for (const [w, soll] of Object.entries(de)) assert.deepEqual(globalThis.Gesagt.sex(w), soll, w);
  for (const [w, soll] of Object.entries(en)) assert.deepEqual(globalThis.Gesagt.sex(w, 'en'), soll, w);
});
