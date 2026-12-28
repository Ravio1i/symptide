import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['zyklus', 'erinnern']) await import(`../public/${f}.js`);
const { Erinnern: R } = globalThis;
const um = (h, m = 0, tag = 27) => new Date(2026, 11, tag, h, m), nahm = (h, m = 0, name = 'Testmittel', tag = 27) => ({ kind: 'med', name, t: um(h, m, tag).toISOString() });
const eine = { a: { um: '08:00', name: 'Testmittel' } }, zwei = { b: { um: '20:00', name: 'Testmittel' }, ...eine };
const da = (meta, log, jetzt) => R.faellig(meta, log, jetzt).map(x => x.id);

test('Schon eingetragen: gleicher Name am selben Kalendertag, Groß und klein egal', () => {
  const l = [nahm(14), nahm(0, 5, ' testmittel'), nahm(23, 55, 'Testmittel', 26), nahm(9, 0, 'Anderes'), { kind: 'essen', name: 'Testmittel', t: um(9).toISOString() }];
  assert.deepEqual(R.schon(l, 'TESTMITTEL', '2026-12-27'), [um(0, 5), um(14)].map(d => d.toISOString()));
  assert.equal(R.schon(l, 'Testmittel', '2026-12-26').length, 1);
  assert.deepEqual(R.schon([{ kind: 'med', name: '', t: um(9).toISOString() }], ' ', '2026-12-27'), []);
});
test('Fällig ab der Uhrzeit, am nächsten Tag wieder', () => {
  assert.deepEqual(da(eine, [], um(7, 59)), []); assert.deepEqual(da(eine, [], um(8)), ['a']);
  assert.deepEqual(da(eine, [nahm(8, 1)], um(9)), []); assert.deepEqual(da(eine, [nahm(8, 1)], um(8, 0, 28)), ['a']);
  // Vorher schon genommen: dann braucht es keine Erinnerung mehr
  assert.deepEqual(da(eine, [nahm(6)], um(9)), []);
  assert.deepEqual(da(eine, [nahm(8, 0, 'Anderes')], um(9)), ['a']);
});
test('Zwei Uhrzeiten: Der Eintrag am Morgen verschluckt den Abend nicht', () => {
  for (const l of [[nahm(7)], [nahm(8, 5)], [nahm(13)], [nahm(15)], [nahm(8), nahm(9)]]) assert.deepEqual(da(zwei, l, um(20)), ['b'], JSON.stringify(l));
  assert.deepEqual(da(zwei, [nahm(8), nahm(19)], um(20)), []); // kurz vorher zählt für den Abend
  assert.deepEqual(da(zwei, [nahm(20, 5)], um(20, 10)), []); // der Morgen ist dann überholt
  assert.deepEqual(da(zwei, [], um(21)), ['b']); // höchstens eine je Mittel
});
test('Heute nicht und Später gelten nur für heute und nur für diese Uhrzeit', () => {
  const mit = heute => ({ ...zwei, a: { ...zwei.a, heute } });
  assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(9)), []); assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(20)), ['b']);
  assert.deepEqual(da(mit({ tag: '2026-12-27', aus: true }), [], um(9, 0, 28)), ['a']);
  const s = mit({ tag: '2026-12-27', bis: um(9).toISOString() });
  assert.deepEqual(da(s, [], um(8, 59)), []); assert.deepEqual(da(s, [], um(9)), ['a']);
  assert.equal(+R.spaeter(um(8, 30)), +um(9, 30)); assert.equal(+R.spaeter(um(23, 30)), +um(23, 59));
});
test('Neu angelegt für eine Uhrzeit, die schon vorbei ist: erst morgen', () => {
  const m = { a: { ...eine.a, ab: um(15).toISOString() } };
  assert.deepEqual(da(m, [], um(16)), []); assert.deepEqual(da(m, [], um(8, 0, 28)), ['a']);
  // Der Eintrag vom Morgen gehört trotzdem zum Morgen, auch wenn die Erinnerungen erst danach entstanden sind
  assert.deepEqual(da({ ...m, b: { ...zwei.b, ab: um(15).toISOString() } }, [nahm(7, 50)], um(20)), ['b']);
});
test('Mehrere Mittel stehen nach Uhrzeit, Kaputtes stört nicht', () => {
  const m = { x: { um: '09:00', name: 'B' }, y: { um: '08:00', name: 'C' }, kaputt: { heute: { tag: '2026-12-27', aus: true } }, z: { um: '10:00', name: 'A' } };
  assert.deepEqual(da(m, [], um(9, 30)), ['y', 'x']); assert.deepEqual(R.liste(m).map(x => x.id), ['y', 'x', 'z']); assert.deepEqual(R.liste(undefined), []);
});

/* Rhythmus und freie Erinnerungen */
test('Uhrzeiten: feste, stündlich nur im Zeitfenster, alte Einträge mit einer', () => {
  assert.deepEqual(R.zeiten({ zeiten: ['20:00', '08:00', '08:00', 'quatsch', '25:00'] }), ['08:00', '20:00']); assert.deepEqual(R.zeiten({ um: '08:00' }), ['08:00']);
  assert.deepEqual(R.zeiten({ stunden: { alle: 1, von: '09:30', bis: '12:00' } }), ['09:30', '10:30', '11:30']);
  assert.deepEqual(R.zeiten({ stunden: { alle: 4, von: '09:00', bis: '21:00' } }), ['09:00', '13:00', '17:00', '21:00']);
  for (const stunden of [{ alle: 1, von: '21:00', bis: '09:00' }, { alle: 0, von: '09:00', bis: '21:00' }, { alle: 1 }]) assert.deepEqual(R.zeiten({ stunden }), []);
});
test('Stündlich: Erledigt gilt bis zur nächsten Stunde, Heute nicht für den ganzen Tag, nachts ist Ruhe', () => {
  const m = heute => ({ w: { name: 'Wasser trinken', art: 'frei', stunden: { alle: 1, von: '09:00', bis: '21:00' }, heute } }), t = '2026-12-27';
  assert.deepEqual(da(m(), [], um(8, 59)), []); assert.equal(R.faellig(m(), [], um(11, 20))[0].um, '11:00');
  assert.deepEqual(da(m({ tag: t, um: '11:00', fertig: true }), [], um(11, 59)), []); assert.deepEqual(da(m({ tag: t, um: '11:00', fertig: true }), [], um(12)), ['w']);
  assert.deepEqual(da(m({ tag: t, um: '11:00', aus: true }), [], um(15)), []); assert.deepEqual(da(m({ tag: t, um: '11:00', aus: true }), [], um(9, 0, 28)), ['w']);
  assert.deepEqual(da(m({ tag: t, um: '21:00', fertig: true }), [], um(23)), []); assert.deepEqual(da(m(), [], um(3, 0, 28)), []);
});
test('Mehrere Uhrzeiten in einer Erinnerung: Ein Eintrag erledigt eine, Freies zählt keine Einträge', () => {
  const m = { a: { name: 'Testmittel', zeiten: ['08:00', '13:00', '20:00'] } };
  assert.deepEqual(da(m, [nahm(8, 2)], um(12)), []); assert.equal(R.faellig(m, [nahm(8, 2)], um(13, 1))[0].um, '13:00');
  assert.deepEqual(da({ a: { ...m.a, art: 'frei' } }, [nahm(8, 2)], um(9)), ['a']);
  // Später galt der 8, um 13 Uhr ist sie überholt
  const h = { tag: '2026-12-27', um: '08:00', bis: um(23).toISOString() }; assert.deepEqual(da({ a: { ...m.a, heute: h } }, [], um(12)), []); assert.deepEqual(da({ a: { ...m.a, heute: h } }, [], um(13)), ['a']);
  // Dasselbe Mittel in zwei Erinnerungen, durcheinander angelegt
  assert.equal(R.faellig({ x: { name: 'A', zeiten: ['08:00', '20:00'] }, y: { name: 'a', zeiten: ['13:00'] } }, [], um(14))[0].id, 'y');
});
test('Nur an bestimmten Wochentagen', () => {
  const m = { a: { name: 'Dehnen', art: 'frei', zeiten: ['08:00'], tage: [1, 3] } }; // 27.12.2026 ist ein Sonntag
  assert.deepEqual([27, 28, 29, 30].map(t => da(m, [], um(9, 0, t)).length), [0, 1, 0, 1]);
});
test('Nur einmal: erst an ihrem Tag, bleibt danach stehen, ein Eintrag erledigt sie für immer', () => {
  const frei = { a: { name: 'Rezept', art: 'frei', zeiten: ['09:00'], am: '2026-12-28' } }, med = { a: { name: 'Testmittel', zeiten: ['09:00'], am: '2026-12-28' } };
  assert.deepEqual(da(frei, [], um(10)), []); assert.deepEqual(da(frei, [], um(8, 59, 28)), []); assert.deepEqual(da(frei, [], um(9, 0, 28)), ['a']); assert.deepEqual(da(frei, [], um(7, 0, 30)), ['a']);
  // „Heute nicht“ heißt hier: morgen wieder
  const h = { a: { ...frei.a, heute: { tag: '2026-12-28', um: '09:00', aus: true } } }; assert.deepEqual(da(h, [], um(12, 0, 28)), []); assert.deepEqual(da(h, [], um(12, 0, 29)), ['a']);
  assert.deepEqual(da(med, [nahm(9)], um(10, 0, 28)), ['a']); assert.deepEqual(da(med, [nahm(8, 0, 'Testmittel', 28)], um(10, 0, 28)), []); assert.deepEqual(da(med, [nahm(8, 0, 'Testmittel', 28)], um(10, 0, 30)), []);
});
test('Abgehakt gilt bis zur nächsten Uhrzeit, auch für ein Mittel, eine einmalige verschwindet', () => {
  for (const art of ['frei', 'med']) {
    const m = { a: { name: 'Testmittel', art, zeiten: ['08:00', '20:00'], heute: { tag: '2026-12-27', um: '08:00', bis: um(9).toISOString() } } }, neu = R.abgehakt(R.faellig(m, [], um(9, 40))[0], um(9, 40)), danach = { a: { ...m.a, ...neu } };
    assert.deepEqual(neu.heute, { tag: '2026-12-27', um: '08:00', fertig: true, aus: null, bis: null });
    assert.deepEqual([da(danach, [], um(19)), da(danach, [], um(20)), da(danach, [], um(8, 0, 28))], [[], ['a'], ['a']]);
  }
  assert.equal(R.abgehakt({ am: '2026-12-27', um: '09:00' }, um(10)), null);
});
test('Gehört ein Eintrag dazu? Festgelegt, sonst am Namen erkannt, nie bei einem Mittel', () => {
  for (const name of ['Wie geht es dir?', 'Tag eintragen', 'Stimmung', 'How are you?', 'Log your day']) assert.equal(R.istEintrag({ name, art: 'frei' }), true, name);
  for (const name of ['Wasser trinken', 'Rezept abholen', 'Dehnen', 'Blog lesen', 'Drink water', undefined]) assert.equal(R.istEintrag({ name, art: 'frei' }), false, String(name));
  assert.equal(R.istEintrag({ name: 'Wie geht es dir?', art: 'frei', eintrag: false }), false); assert.equal(R.istEintrag({ name: 'Abendrunde', art: 'frei', eintrag: true }), true);
  assert.equal(R.istEintrag({ name: 'Wie geht es dir?', art: 'med', eintrag: null }), false);
});
test('Tipp auf die Mitteilung: offene App bekommt Bescheid, sonst öffnet sie sich mit dem Wunsch', async () => {
  const { readFileSync } = await import('node:fs'), vm = await import('node:vm'), q = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const ziel = { id: 'r1', um: '08:00', tag: '2026-12-28' }, wunsch = { art: 'erledigt', ...ziel }, klar = x => JSON.parse(JSON.stringify(x));
  const tippe = async (fenster, action = '', data = ziel) => {
    const da = {}, tat = []; let fertig;
    const self = { addEventListener: (n, f) => { da[n] = f; } }, neu = { postMessage: x => tat.push(['neu', x]) };
    vm.runInNewContext(q, { self, clients: { matchAll: async () => fenster ? [{ postMessage: x => tat.push(x), focus: () => tat.push('vorn') }] : [], openWindow: async x => { tat.push(x); return neu; } } });
    da.notificationclick({ action, notification: { data, close: () => tat.push('zu') }, waitUntil: p => { fertig = p; } }); await fertig; return klar(tat);
  };
  assert.deepEqual(await tippe(true), ['zu', 'erinnerung', 'vorn']); assert.deepEqual(await tippe(false), ['zu', '/#erinnerung']);
  // Der Knopf „Erledigt“ gibt der App als Nachricht mit, welche Erinnerung gemeint war. In der Adresse steht davon nie etwas
  assert.deepEqual(await tippe(true, 'erledigt'), ['zu', wunsch, 'vorn']); assert.deepEqual(await tippe(false, 'erledigt'), ['zu', '/#erinnerung', ['neu', wunsch]]);
  assert.deepEqual(await tippe(false, 'anderes'), ['zu', '/#erinnerung']); assert.deepEqual(await tippe(true, 'erledigt', null), ['zu', 'erinnerung', 'vorn']);
  // Die Mitteilung zeigt den Knopf nur, wenn der Server Wort, Kennung, Uhrzeit und Tag mitschickt
  const zeige = async d => { const da = {}; let opt, fertig; vm.runInNewContext(q, { self: { addEventListener: (n, f) => { da[n] = f; } }, registration: { showNotification: async (_, o) => { opt = o; } } }); da.push({ data: { json: () => d }, waitUntil: p => { fertig = p; } }); await fertig; return klar([opt.actions, opt.data]); };
  assert.deepEqual(await zeige({ titel: 'Symptide', text: 'x', ja: 'Erledigt', ...ziel }), [[{ action: 'erledigt', title: 'Erledigt' }], ziel]);
  for (const d of [{ text: 'x' }, { ja: 7, ...ziel }, { ja: 'Erledigt' }, { ja: 'Erledigt', ...ziel, id: '' }, { ja: 'Erledigt', ...ziel, tag: 5 }]) assert.deepEqual(await zeige({ titel: 'Symptide', ...d }), [null, null]);
  // In der App: Die Adresse öffnet nur die Karten. Abgehakt wird allein auf die Nachricht hin und nur genau diese Erinnerung
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /#erledigt/); assert.match(app, /if \(location\.hash === '#erinnerung'\) \{ S\.push = true;/);
  assert.match(app, /haken = d\?\.art === 'erledigt' && typeof d\.id === 'string' && typeof d\.um === 'string' && typeof d\.tag === 'string'/);
  assert.match(app, /if \(x && x\.um === haken\.um && Z\.tag\(x\.wann\) === haken\.tag && !Erinnern\.istEintrag\(x\)\) return beantworte\(x\.id, 'genommen'\);/);
  assert.match(app, /\{ if \(!haken\) S\.push = false; return; \}/, 'der Haken wartet, bis das Blatt zu ist');
  assert.match(app, /return beantworte\(x\.id, 'genommen'\);\n[^\n]*\n  if \(haken\) return;\n  const l = Erinnern\.faellig/);
  // Auch nach Sprechen und Drift kommt ein wartender Haken dran, und der bloße Wunsch nach den Karten verdrängt ihn nicht
  assert.match(app, /zeigeRede\(\); if \(S\.push\) setTimeout\(ausMitteilung\); \}/); assert.match(app, /\$\('#fahrtein'\)\?\.focus\(\{ preventScroll: true \}\); if \(S\.push\) setTimeout\(ausMitteilung\); \}/);
  assert.match(app, /if \(haken\) S\.push = \{ id: d\.id, um: d\.um, tag: d\.tag \}; else if \(typeof S\.push !== 'object'\) S\.push = true; ausMitteilung\(\);/);
  assert.match(app, /blatt\.addEventListener\('close', \(\) => \{ blattRaus\(\); setTimeout\(\(\) => \{ if \(S\.push\) ausMitteilung\(\); pruefeMuster\(\); \}\);/);
});
