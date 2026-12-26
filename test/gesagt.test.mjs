import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/gesagt.js';
const { zeit, typ } = globalThis.Gesagt, jetzt = new Date(2026, 11, 25, 19, 40); // ein Freitag
const z = (w, j = jetzt) => { const d = zeit(w, j); return d && `${d.getDate()}. ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

test('Gesprochene Zeiten', () => {
  const soll = {
    'gestern abend': '24. 19:00', 'heute morgen': '25. 8:00', mittags: '25. 12:30', 'vor zwei stunden': '25. 17:40', 'vor einer halben stunde': '25. 19:10',
    'um 9': '25. 9:00', 'um 3': '25. 15:00', 'um 8 uhr 30': '25. 8:30', '8:15 uhr': '25. 8:15', 'halb neun': '25. 8:30', 'halb eins': '25. 12:30', 'gestern um sieben abends': '24. 19:00',
    'gestern um 20 uhr': '24. 20:00', 'gestern um 21 uhr 30': '24. 21:30', 'gestern um halb neun': '24. 8:30', 'gestern um eins': '24. 13:00', 'gestern um viertel nach 10': '24. 10:15', 'vorgestern um viertel vor sieben': '23. 6:45',
    'gestern um zehn nach acht': '24. 8:10', 'gestern um dreiviertel neun': '24. 8:45', 'gestern abend um 10': '24. 22:00', 'gestern abend um viertel vor neun': '24. 20:45', 'gestern um kurz nach 8': '24. 8:00', 'am Montag um 14 Uhr': '21. 14:00', 'gestern um 18:45 uhr': '24. 18:45',
    'nachmittags um 4': '25. 16:00', vorgestern: '23. 12:00', 'am montag': '21. 12:00', 'vor drei tagen': '22. 12:00', 'heute nacht um 11': '24. 23:00', 'letzte nacht': '25. 3:00',
  };
  for (const [w, s] of Object.entries(soll)) assert.equal(z(w), s, w);
});
test('Unklares bleibt offen, Zukunft gibt es nicht', () => {
  for (const w of ['', null, 'gerade', 'vorhin', 'um 44']) assert.equal(zeit(w, jetzt), null, String(w));
  assert.equal(z('abends', new Date(2026, 11, 25, 17, 5)), '25. 17:05');
});
test('Typ nur bei eindeutigen Worten', () => {
  assert.deepEqual(['ganz normal', 'ziemlich flüssig', 'typ 3', 'nicht normal', 'auf dem klo', 'durchfall'].map(typ), [4, 7, 3, null, null, null]);
});
