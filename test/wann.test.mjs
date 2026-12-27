import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['sprache', 'englisch', 'zyklus', 'erinnern', 'wann']) await import(`../public/${f}.js`);
const { Wann, Sprachen } = globalThis, jetzt = new Date(2026, 11, 27, 11, 23); // ein Sonntag
const lies = s => Wann.lies(s, jetzt), taeglich = (...zeiten) => ({ zeiten }), stunden = (alle, von = '08:00', bis = '22:00') => ({ stunden: { alle, von, bis } }), einmal = (tag, zeit) => ({ zeiten: [zeit], am: tag });
const pruefe = soll => { for (const [s, x] of Object.entries(soll)) assert.deepEqual(lies(s), x, s); };

test('Jeden Tag, auch mit mehreren Uhrzeiten und Tageszeiten', () => pruefe({
  'Jeden Tag um 6:00': taeglich('06:00'), 'jeden Tag um 6:00 nur einmal': taeglich('06:00'), 'täglich 6 uhr': taeglich('06:00'), '18.30 Uhr jeden Tag': taeglich('18:30'), 'einmal am Tag um 9': taeglich('09:00'), 'jeden Tag': taeglich('08:00'),
  'um 8, 13 und 20 Uhr': taeglich('08:00', '13:00', '20:00'), 'jeden Tag um 20 und um 8': taeglich('08:00', '20:00'), 'jeden Tag um halb 8': taeglich('07:30'),
  'morgens': taeglich('08:00'), 'jeden Morgen': taeglich('08:00'), 'jeden Morgen um 9': taeglich('09:00'), 'Morgens, mittags und abends': taeglich('08:00', '13:00', '20:00'), 'morgens um 7 und jeden Abend um 9': taeglich('07:00', '21:00'), 'jeden tag um acht': taeglich('08:00'),
  'every day at 6': taeglich('06:00'), 'daily at 6pm': taeglich('18:00'), 'every day at 8 am and 8:30 pm': taeglich('08:00', '20:30'), 'every morning and evening': taeglich('08:00', '20:00'), 'every day at 12 am': taeglich('00:00'), 'every day at half past 8': taeglich('08:30'),
}));
test('Stündlich ohne von und bis lässt die Nacht aus, ein eigenes Fenster geht trotzdem', () => pruefe({
  'jede Stunde': stunden(1), 'stündlich': stunden(1), 'every hour': stunden(1), 'alle 2 Stunden': stunden(2), 'alle zwei stunden': stunden(2), 'jeden Tag jede Stunde': stunden(1),
  'jede Stunde von 9 bis 17 Uhr': stunden(1, '09:00', '17:00'), 'every 3 hours from 9 am to 9pm': stunden(3, '09:00', '21:00'), 'werktags alle 2 Stunden zwischen 9:30 und 17': { ...stunden(2, '09:30', '17:00'), tage: [1, 2, 3, 4, 5] },
}));
test('Wochentage: mehrere, „jeden“ und „montags“ wiederholen sich, einer allein ist der nächste', () => pruefe({
  'Mo, Mi, Fr um 18 Uhr': { zeiten: ['18:00'], tage: [1, 3, 5] }, 'jeden Montag um 9': { zeiten: ['09:00'], tage: [1] }, 'montags um 9': { zeiten: ['09:00'], tage: [1] }, 'werktags um 7': { zeiten: ['07:00'], tage: [1, 2, 3, 4, 5] }, 'am Wochenende um 10': { zeiten: ['10:00'], tage: [0, 6] },
  'every Tuesday and Thursday at 9': { zeiten: ['09:00'], tage: [2, 4] }, 'um 8 am Montag': einmal('2026-12-28', '08:00'), 'Sonntag um 9': einmal('2027-01-03', '09:00'), 'Sonntag um 12': einmal('2026-12-27', '12:00'), 'on friday at 5 pm': einmal('2027-01-01', '17:00'),
}));
test('Nur einmal: heute, morgen, ein Datum oder in ein paar Stunden', () => {
  pruefe({
    'morgen um 9': einmal('2026-12-28', '09:00'), 'morgen': einmal('2026-12-28', '08:00'), 'morgen früh': einmal('2026-12-28', '08:00'), 'morgen Abend um 7': einmal('2026-12-28', '19:00'), 'heute Abend': einmal('2026-12-27', '20:00'), 'übermorgen 10 Uhr': einmal('2026-12-29', '10:00'),
    'um 18 Uhr': einmal('2026-12-27', '18:00'), 'um 8': einmal('2026-12-28', '08:00'), 'am 3.1. um 9': einmal('2027-01-03', '09:00'), '3. Januar 9:00': einmal('2027-01-03', '09:00'), '31.12.2026 um 23:30': einmal('2026-12-31', '23:30'), 'in 3 Tagen um 9': einmal('2026-12-30', '09:00'),
    'in 2 Stunden': einmal('2026-12-27', '13:23'), 'in 30 Minuten': einmal('2026-12-27', '11:53'), 'tomorrow at 9 am': einmal('2026-12-28', '09:00'), 'tonight at 9': einmal('2026-12-27', '21:00'), 'Jan 3 at 9': einmal('2027-01-03', '09:00'),
  });
  assert.equal(lies('heute um 8').vorbei, true); assert.equal(lies('1.12.2026 um 9').vorbei, true);
});
test('Was nicht ganz verstanden ist, wird nicht geraten', () => {
  for (const s of ['', '  ', 'irgendwann', 'jeden', 'jeden zweiten Tag um 8', 'alle 2 Tage um 8', 'zweimal täglich', 'jeden Tag um 25 Uhr', 'jeden Tag um 8:75', 'am 31.2. um 9', 'morgen um 8 und 20', 'jede Stunde von 21 bis 9', 'jede Stunde um 8', 'jeden Tag von 9 bis 17', 'jeden Tag am 3.1. um 9', 'morgens und abends um 8', 'alle 0 Stunden', 'heute morgen übermorgen', 'jeden Tag außer Montag um 8', 'constructor'])
    assert.equal(lies(s), null, s);
});
test('Der angezeigte Satz wird genauso wieder verstanden, auf Deutsch und Englisch', () => {
  const alle = ['jeden Tag um 6', 'um 8, 13 und 20', 'jede Stunde', 'alle 3 Stunden von 9 bis 21', 'werktags jede Stunde', 'Mo, Mi, So um 18 und 20 Uhr', 'jeden Dienstag um 9', 'montags jede Stunde', 'werktags um 7', 'am Wochenende um 10', 'heute um 18', 'morgen um 9', 'am 3.1. um 9', 'am 5.6.2028 um 9'];
  try { for (const sprache of ['de', 'en']) { Sprachen.setze(sprache); for (const s of alle) { const x = lies(s), t = Wann.text(x, jetzt); assert.ok(x, s); assert.deepEqual(lies(t), x, t); } } } finally { Sprachen.setze('de'); }
  assert.equal(Wann.text(lies('jeden tag um 6'), jetzt), 'Jeden Tag um 06:00'); assert.equal(Wann.text(lies('fr, mo 9'), jetzt), 'Mo, Fr um 09:00');
  assert.equal(Wann.text({ um: '08:00', name: 'alt' }, jetzt), 'Jeden Tag um 08:00');
});
test('Die Vorschläge und Beispiele der App werden verstanden', async () => {
  const { readFileSync } = await import('node:fs'), q = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), l = [...q.match(/const WANN = (.*)/)[1].matchAll(/T`([^`]+)`/g)].map(m => m[1]);
  assert.equal(l.length, 4);
  for (const s of [...l, 'jeden Tag um 6:00', 'Mo, Mi, Fr um 18 Uhr', 'Mon, Wed, Fri at 6 pm', 'every day at 6:00', ...l.map(s => globalThis.ENGLISCH.texte[s])]) { const x = lies(s); assert.ok(x && !x.vorbei, s); }
  for (const s of l) assert.deepEqual(lies(globalThis.ENGLISCH.texte[s]), lies(s), s);
});
test('Die Datei wird geladen und offline gehalten', async () => {
  const { readFileSync } = await import('node:fs'), f = n => readFileSync(new URL('../public/' + n, import.meta.url), 'utf8');
  assert.ok(f('sw.js').includes('/wann.js') && f('index.html').indexOf('/erinnern.js') < f('index.html').indexOf('/wann.js') && f('index.html').indexOf('/wann.js') < f('index.html').indexOf('/app.js'));
});
