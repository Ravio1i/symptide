import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { de, en } from '../src/aktiv.js';
import { FASSUNG } from '../src/fassung.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';
for (const f of ['sprache', 'englisch', 'zyklus', 'daten', 'gesagt', 'rueckblick', 'termin', 'muster']) await import(`../public/${f}.js`);
const { DATEN: D, ENGLISCH: EN, Gesagt, Rueckblick, Termin, Muster } = globalThis;
const glatt = s => ' ' + s.toLowerCase().replace(/[^\p{L}\p{N}:]+/gu, ' ').trim() + ' ', kurz = (x, t) => x.finde(glatt(t)).map(e => [e.name, e.min ?? null, e.wann ?? null]);

test('Aktivität im Text: Name, Dauer und Zeit', () => {
  for (const [t, soll] of Object.entries({ '30 Minuten Cardio': ['Cardio', 30, null], '1h Gym': ['Gym', 60, null], '1,5 Stunden Gym': ['Gym', 90, null], '0,5 Stunden Yoga': ['Yoga', 30, null], 'gestern Morgen 30 Minuten Yoga': ['Yoga', 30, 'gestern morgen'], '30 Minuten Yoga vorgestern Morgen': ['Yoga', 30, 'vorgestern morgen'], Yoga: ['Yoga', null, null], 'Yoga 45 min': ['Yoga', 45, null], 'eine halbe Stunde Yoga': ['Yoga', 30, null],
    'ich war im Gym und dann hatte ich Kopfschmerzen': ['Gym', null, null], 'gestern Abend 20 min meditiert': ['Meditation', 20, 'gestern abend'], 'vor 2 Stunden Yoga gemacht': ['Yoga', null, 'vor 2 stunden'], 'um 9 Uhr 30 Minuten Cardio': ['Cardio', 30, null] })) assert.deepEqual(kurz(de, t), [soll], t);
  for (const [t, soll] of Object.entries({ '30 minutes of cardio': ['Cardio', 30, null], '1h gym': ['Gym', 60, null], 'went to the gym and then had a headache': ['Gym', null, null], 'half an hour yoga yesterday': ['Yoga', 30, 'yesterday'] })) assert.deepEqual(kurz(en, t), [soll], t);
  assert.deepEqual(kurz(de, '1 Std Gym und 10 min Meditation'), [['Gym', 60, null], ['Meditation', 10, null]]);
  // Eine Dauer zwischen zwei Aktivitäten zählt nur einmal
  assert.deepEqual(kurz(de, 'Gym 1h, Yoga 30 min'), [['Gym', 60, null], ['Yoga', 30, null]]); assert.deepEqual(kurz(de, '30 min Yoga, 10 min Meditation'), [['Yoga', 30, null], ['Meditation', 10, null]]);
  assert.deepEqual(kurz(de, 'war beim Yoga 1h Gym'), [['Yoga', 60, null], ['Gym', null, null]]); assert.deepEqual(kurz(en, 'I was running'), [['Laufen', null, null]]);
});
test('Verneintes, Geplantes und nur Erwähntes wird keine Aktivität', () => {
  for (const t of ['kein Sport heute', 'morgen gehe ich zum Sport', 'will 1h ins Gym', 'Kopfschmerzen beim Sport', 'abends schön spazieren', 'eine Stunde nach dem Yoga Kopfweh', 'Ich plane 1h Gym', 'Ich soll 30 Minuten Yoga machen', 'Wir wollen 1h schwimmen', 'übermorgen 1h Gym', 'kein Yoga und Gym', 'morgen Yoga und Gym', 'Gym ausgefallen', 'Meine Freundin hat 30 Minuten Yoga gemacht']) assert.deepEqual(kurz(de, t), [], t);
  for (const t of ['no gym today', 'headache after a run', 'I will go swimming', 'ran out of milk', 'in the long run', 'planning 1h gym', 'I need to do 30 minutes of yoga', 'no yoga and gym', 'my friend did 30 minutes of yoga', 'my nose was running', 'I had a running nose', 'I was running late', 'I was running a fever']) assert.deepEqual(kurz(en, t), [], t);
});
test('Gegensatz, andere Beschwerden und Begleitung nehmen eine Aktivität nicht weg', () => {
  for (const [t, soll] of Object.entries({ 'kein Yoga aber Gym': [['Gym', null, null]], 'Ich war im Gym ohne Kopfschmerzen': [['Gym', null, null]], 'mit meiner Freundin 1h Yoga': [['Yoga', 60, null]], '30 Minuten Yoga und 10 Minuten Meditation': [['Yoga', 30, null], ['Meditation', 10, null]] })) assert.deepEqual(kurz(de, t), soll, t);
  for (const t of ['yoga for an hour and a half', 'an hour and a half yoga']) assert.deepEqual(kurz(en, t), [['Yoga', 90, null]], t);
});
test('Eine selbst gewählte Dauer bleibt beim Wechseln, die vom letzten Mal nicht', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), zeile = js.match(/else if \(d\.aktiv\) \{([^\n]*)\}\n/)[1];
  const tippe = (B, name) => { new Function('B', 'd', 'aktivListe', 'zeigeBlatt', 'CSS', zeile)(B, { aktiv: name }, () => [{ name: 'Gym', min: 60 }, { name: 'Schwimmen', min: null }], () => {}, { escape: x => x }); return [B.name, B.min]; };
  const B = { name: '', min: null }; assert.deepEqual(tippe(B, 'Gym'), ['Gym', 60]); assert.deepEqual(tippe(B, 'Schwimmen'), ['Schwimmen', null]);
  Object.assign(B, { min: 45, minFest: true }); assert.deepEqual(tippe(B, 'Gym'), ['Gym', 45]);
  // Dasselbe bei "+ Eigenes"
  const eigen = js.match(/else if \('neuaktiv' in d\) \{([^\n]*)\}\n/)[1], neu = B => { new Function('B', 'zeigeBlatt', eigen)(B, () => {}); return B.min; };
  assert.equal(neu({ name: 'Gym', min: 60 }), null); assert.equal(neu({ name: 'Gym', min: 45, minFest: true }), 45);
});
test('Freitext: Die KI bekommt für Aktivitäten nichts Neues, und eine ältere App bekommt keine Art, die sie nicht kennt', async () => {
  const env = { DB: d1(), MISTRAL_KEY: 'geheim' }, O = 'https://test.example', gesendet = []; let antwort = 'Körper | Kopfschmerzen | - | dann | Kopfschmerzen\nKörper | Gym | - | - | im Gym';
  const ruf = async (weg, body, s) => { const [method, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }) }, body: method === 'GET' ? undefined : JSON.stringify(body) }), env); return r.json(); };
  await ruf('GET /all'); env.DB.roh.prepare("INSERT INTO personen(id, name, start) VALUES('a','Test','-')").run(); env.DB.roh.prepare('INSERT INTO einwilligungen VALUES(?,?,0)').run('a', FASSUNG);
  const s = await anmelden(env, 'a'), echt = globalThis.fetch; await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, s);
  globalThis.fetch = async (_, o) => { gesendet.push(o.body); return Response.json({ choices: [{ message: { content: antwort } }] }); };
  try {
    const text = 'Ich war 1h im Gym und dann hatte ich Kopfschmerzen', neu = await ruf('POST /frei', { text, aktiv: true }, s), alt = await ruf('POST /frei', { text }, s);
    assert.deepEqual(neu.eintraege.map(x => [x.kind, x.name, x.min]), [['aktiv', 'Gym', 60], ['symptom', 'Kopfschmerzen', undefined]]); assert.equal(neu.rest, '');
    assert.ok(!alt.eintraege.some(x => x.kind === 'aktiv')); assert.equal(gesendet[0], gesendet[1]);
    antwort = '-'; const nur = await ruf('POST /frei', { text: 'um 9 Uhr 30 Minuten Cardio', aktiv: true }, s);
    assert.deepEqual(nur.eintraege, [{ kind: 'aktiv', name: 'Cardio', min: 30, wann: 'um 9 uhr' }]); assert.equal(nur.rest, '');
    // Tag und Uhrzeit gehören zusammen, davor wie danach, und eine Zeile vom Modell nimmt der Aktivität die Uhrzeit nicht weg
    for (const [t, wann] of Object.entries({ 'Yoga um 9 Uhr': 'um 9 uhr', 'gestern um 9 Uhr 30 Minuten Cardio': 'gestern um 9 uhr', 'gestern um 9 Uhr Yoga': 'gestern um 9 uhr', 'Yoga gestern um 9 Uhr': 'gestern um 9 uhr' })) {
      const r = await ruf('POST /frei', { text: t, aktiv: true }, s); assert.deepEqual(r.eintraege.map(x => [x.kind, x.wann]), [['aktiv', wann]], t);
    }
    antwort = '-'; const klo = (await ruf('POST /frei', { text: 'um 9 Uhr auf dem Klo und 10 min Yoga', aktiv: true }, s)).eintraege;
    assert.equal(klo.find(x => x.kind === 'stuhl').wann, 'um 9 uhr', 'die Uhrzeit bleibt beim Eintrag direkt danach'); assert.equal(klo.find(x => x.kind === 'aktiv').wann, undefined);
    for (const [t, aktiv, stuhl] of [['30 min Yoga. Um 9 Uhr auf dem Klo.', undefined, 'um 9 uhr'], ['30 min Yoga, um 9 Uhr war ich auf dem Klo', undefined, 'um 9 uhr'], ['30 min Yoga um 9 Uhr. Auf dem Klo.', 'um 9 uhr', undefined], ['30 min Yoga um 9 Uhr und dann auf dem Klo', 'um 9 uhr', 'um 9 uhr']]) {
      const r = (await ruf('POST /frei', { text: t, aktiv: true }, s)).eintraege; assert.deepEqual(['aktiv', 'stuhl'].map(k => r.find(x => x.kind === k).wann), [aktiv, stuhl], t);
    }
    for (const [t, soll] of Object.entries({ '30 min Yoga, um 9 Uhr 10 min Gym': [[30, undefined], [10, 'um 9 uhr']], '30 min Yoga um 9 Uhr und 10 min Gym': [[30, 'um 9 uhr'], [10, undefined]], '30 min Yoga um 9 Uhr, 10 min Gym um 10 Uhr': [[30, 'um 9 uhr'], [10, 'um 10 uhr']], 'Yoga, um 9 Uhr': [[undefined, 'um 9 uhr']] })) {
      assert.deepEqual((await ruf('POST /frei', { text: t, aktiv: true }, s)).eintraege.map(x => [x.min, x.wann]), soll, t);
    }
    antwort = 'Körper | Kopfschmerzen | - | um 9 Uhr | Kopfschmerzen'; const drei = (await ruf('POST /frei', { text: 'um 9 Uhr Kopfschmerzen und 30 min Yoga um 10 Uhr', aktiv: true }, s)).eintraege;
    assert.equal(drei.find(x => x.kind === 'aktiv').wann, 'um 10 uhr'); antwort = '-';
    // Eine Mahlzeit, die das Modell übersieht, geht neben einer Aktivität nicht verloren
    for (const [t, arten] of Object.entries({ 'Frühstück und 30 min Yoga': ['aktiv', 'essen'], 'um 9 Uhr gegessen und 30 min Yoga': ['essen:um 9 uhr', 'aktiv'], '30 min Yoga um 9 Uhr und dann gegessen': ['aktiv:um 9 uhr', 'essen'], '30 min Yoga, kein Frühstück': ['aktiv'], 'heute Mittag 30 min Yoga': ['aktiv:heute mittag'] })) {
      const r = (await ruf('POST /frei', { text: t, aktiv: true }, s)).eintraege; assert.deepEqual(r.map(x => x.kind + (/\d|heute/.test(x.wann) ? ':' + x.wann : '')), arten, t);
    }
    const spaeter = (await ruf('POST /frei', { text: '30 min Yoga um 9 Uhr, 30 Minuten später 10 min Gym', aktiv: true }, s)).eintraege;
    assert.deepEqual(spaeter.map(x => [x.wann, x.nach, x.min]), [['um 9 uhr', undefined, 30], ['um 9 uhr', 30, 10]]); assert.equal((await ruf('POST /frei', { text: 'Yoga um 9 Uhr 30', aktiv: true }, s)).eintraege[0].wann, 'um 9 uhr 30');
    assert.equal((await ruf('POST /frei', { text: 'Gym 1h, Yoga 30 min', aktiv: true }, s)).rest, '');
    antwort = 'Körper | Kopfschmerzen | - | um 9 Uhr | Kopfschmerzen'; const zwei = await ruf('POST /frei', { text: 'um 9 Uhr Yoga und Kopfschmerzen', aktiv: true }, s);
    assert.deepEqual(zwei.eintraege.map(x => [x.kind, x.wann.toLowerCase()]), [['aktiv', 'um 9 uhr'], ['symptom', 'um 9 uhr']]);
    antwort = '-'; const satzweise = await ruf('POST /frei', { text: 'Ich war beim Yoga. 1h Kopfschmerzen', aktiv: true }, s); assert.equal(satzweise.eintraege.find(x => x.kind === 'aktiv').min, undefined);
  } finally { globalThis.fetch = echt; }
});
test('Dauer bleibt im eigenen Satz, eine gemeinsame Zeit gilt für beide, Ausrüstung zählt nicht', () => {
  const satz = (x, t) => { const da = glatt(t), o = [...t.matchAll(/[\p{L}\p{N}:]+/gu)]; return x.finde(da, pos => { const n = da.slice(0, pos).split(' ').filter(Boolean).length; return !!(o[n - 1] && o[n]) && /[.!?;\n]/.test(t.slice(o[n - 1].index + o[n - 1][0].length, o[n].index)); }).map(e => [e.name, e.min ?? null, e.wann ?? null]); };
  for (const [t, soll] of Object.entries({ 'Ich war beim Yoga. 1h Kopfschmerzen': [['Yoga', null, null]], 'Kopfschmerzen eine Stunde. Yoga gemacht': [['Yoga', null, null]], 'Yoga, 1h': [['Yoga', 60, null]], '30 Min. Yoga': [['Yoga', 30, null]],
    'gestern Morgen 30 Minuten Yoga und 20 Minuten Gym': [['Yoga', 30, 'gestern morgen'], ['Gym', 20, 'gestern morgen']], 'gestern 30 Minuten Yoga. 20 Minuten Gym': [['Yoga', 30, 'gestern'], ['Gym', 20, null]], 'gestern 1h Yoga und heute 1h Gym': [['Yoga', 60, 'gestern'], ['Gym', 60, 'heute']] })) assert.deepEqual(satz(de, t), soll, t);
  for (const [t, soll] of Object.entries({ 'I did yoga half an hour ago': [['Yoga', null, 'half an hour ago']], 'I did yoga an hour ago': [['Yoga', null, 'an hour ago']], 'I had running shoes': [], 'I had a run': [['Laufen', null, null]], 'I was running': [['Laufen', null, null]] })) assert.deepEqual(satz(en, t), soll, t);
});
test('Auswahl: Häufiges zuerst mit der Dauer vom letzten Mal, dann das Übliche ohne Doppelte', () => {
  const e = (t, name, min) => ({ kind: 'aktiv', t, name, min }), l = D.aktivWahl([e('1', 'Tanzen', 20), e('2', 'gym', 45), e('3', 'Gym', 60), { kind: 'med', t: '4', name: 'Test' }]);
  assert.deepEqual(l.slice(0, 2), [{ name: 'gym', min: 60 }, { name: 'Tanzen', min: 20 }]); assert.equal(l.filter(x => x.name.toLowerCase() === 'gym').length, 1);
  assert.deepEqual(D.aktivWahl([]).map(x => x.name), D.aktiv); for (const n of [...D.aktiv, 'Sport']) assert.ok(EN.namen[n], n);
});
test('Der Text füllt die Aktivität im Entwurf aus, eine zweite bleibt als eigene Zeile', () => {
  const a = { kind: 'aktiv', name: 'Gym', min: 60 }, b = { kind: 'aktiv', name: 'Yoga' }, r = Gesagt.verteile([a, b], { t: '2026-12-29T18:00:00.000Z' }, () => 'med', false);
  assert.deepEqual([r.dazu, r.rest], [{ aktiv: a }, [b]]);
});
test('Aktivitäten stehen weder in den Zeilen für die KI noch auf der Seite für den Termin', () => {
  const tage = ['2026-12-18', '2026-12-19', '2026-12-20'], l = tage.map(t => ({ t: t + 'T10:00:00', kind: 'symptom', name: 'Müdigkeit', side: 'k', level: 2 })), mit = [...l, ...tage.map(t => ({ t: t + 'T12:00:00', kind: 'aktiv', name: 'Gym', min: 60 }))];
  const st = D.stimmen.map(x => x[0]); for (const art of ['woche', 'zyklus']) for (const k of ['zeilen', 'ausblick', 'hier']) assert.deepEqual(Rueckblick(mit, { '2026-12-16': {} }, '2026-12-20', art, st)[k], Rueckblick(l, { '2026-12-16': {} }, '2026-12-20', art, st)[k]);
  assert.deepEqual(Termin.zaehle(mit, {}, '2026-12-20', 'w4'), Termin.zaehle(l, {}, '2026-12-20', 'w4'));
});
test('Zusammenhänge kennen Aktivitäten, gerechnet auf dem Gerät', () => {
  const l = Array.from({ length: 80 }, (_, i) => { const t = globalThis.Zyklus.plus('2026-12-20', -i), um = h => new Date(`${t}T${h}:00:00`).toISOString(), da = i % 3 === 0; return [{ t: um('08'), kind: 'stuhl', typ: 4 }, ...(da ? [{ t: um('12'), kind: 'aktiv', name: 'Gym', min: 60 }, { t: um('15'), kind: 'symptom', name: 'Müdigkeit', side: 'k', level: 2 }] : [])]; }).flat();
  assert.match(Muster(l, '2026-12-20').map(x => x.was + ' ' + x.wann).join(), /Müdigkeit bis 12 Stunden nach Gym/);
});
test('Beim Bearbeiten bleibt die Quelle stehen, und die Einwilligung nennt Aktivitäten', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /aktiv: \(\) => \(\{ kind: 'aktiv'[^\n]*quelle: B\.quelle/); assert.match(js, /speichert Symptide sie:[^`]*Aktivitäten/); assert.match(js, /Dafür gehen nur die ausgezählten Zeilen[^`]*Aktivitäten und Sex nicht/);
});
