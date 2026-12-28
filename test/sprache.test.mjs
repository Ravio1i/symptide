import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'rueckblick', 'daten', 'wissen', 'schwanger', 'gesagt']) await import(`../public/${f}.js`);
const { Sprachen, ENGLISCH: EN, DATEN: D, WISSEN: W, Schwanger: G, Nachschlag, Gesagt, Rueckblick } = globalThis, lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const aufEnglisch = f => { Sprachen.setze('en'); try { return f(); } finally { Sprachen.setze('de'); } };

// Alle Schlüssel aus T`…`, auch verschachtelte: ${…} wird zu {0}, {1}
function schluessel(q) {
  const l = [];
  for (const m of q.matchAll(/\bT`/g)) {
    let i = m.index + 2, k = '', n = 0;
    for (; q[i] !== '`'; i++) {
      if (q[i] === '$' && q[i + 1] === '{') { let t = 1, innen = 0; for (i += 2; t; i++) { if (q[i] === '`') innen ^= 1; if (q[i] === '{') t++; if (q[i] === '}') t--; } i--; k += `{${n++}}`; } else k += q[i];
    }
    l.push(k);
  }
  return l;
}
test('Jeder Text der Oberfläche hat eine englische Fassung mit denselben Platzhaltern', () => {
  const da = ['app.js', 'rueckblick.js', 'termin.js', 'muster.js', 'wissen.js', 'fahrt.js', 'schloss.js', 'anmelden.js', 'wann.js', 'kuendigen.js'].flatMap(f => schluessel(lies(f)));
  assert.ok(da.length > 300);
  const q = lies('app.js'), fest = ['TITEL', 'ARTEN', 'HILFE'].flatMap(n => [...q.match(new RegExp(`\\b${n} = (.*)`))[1].matchAll(/'([^']{3,})'/g)].map(m => m[1])).filter(x => !/^[\d:]+$/.test(x));
  const regeln = G.REGELN.flatMap(r => [r.text, ...(r.dazu || [])]), daten = [...D.stark, ...D.bristol, ...D.bristolKurz, ...D.stimmen.map(x => x[0]), ...Object.values(D.sex).flatMap(([titel, l]) => [titel, ...l.flatMap(x => x.slice(1))]), ...Object.values(D.phasen).flatMap(x => x.slice(2)), ...G.VORSORGE.map(x => x[0])];
  for (const k of [...da, ...fest, ...regeln, ...daten]) assert.ok(Object.hasOwn(EN.texte, k), 'Fehlt in englisch.js: ' + k);
  const platz = s => (s.match(/\{\d\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(EN.texte)) { assert.equal(platz(v), platz(k), k); assert.doesNotMatch(v, /[äöüßÄÖÜ„]/, k); }
});
test('Jedes Symptom und Thema hat einen englischen Namen und denselben Wissenstext', () => {
  for (const n of [...D.koerper, ...D.gefuehl, ...G.SYMPTOME, ...Object.keys(W)]) assert.ok(EN.namen[n], n);
  assert.equal(new Set(Object.values(EN.namen).map(x => x.toLowerCase())).size, Object.keys(EN.namen).length);
  const form = w => Object.fromEntries(Object.entries(w).filter(([k]) => !['quellen', 'nur', 'thema'].includes(k)).map(([k, v]) => [k, Array.isArray(v) ? v.length : 1]).sort());
  for (const [n, w] of Object.entries(W)) { assert.deepEqual(form(EN.wissen[n]), form(w), n); assert.doesNotMatch(JSON.stringify(EN.wissen[n]), /[äöüß]/, n); }
});
test('Gespeichertes bleibt deutsch: Anzeige übersetzt, Eigenes bleibt, Getipptes findet das mitgelieferte Symptom', () => {
  assert.equal(nenne('Kopfschmerzen'), 'Kopfschmerzen');
  aufEnglisch(() => {
    assert.deepEqual(['Kopfschmerzen', 'Zähneknirschen', 'constructor'].map(nenne), ['Headache', 'Zähneknirschen', 'constructor']);
    assert.deepEqual([Sprachen.kanon('headache', 'k'), Sprachen.kanon('Sad', 'g'), Sprachen.kanon('Sad', 'k'), Sprachen.kanon('Ear ache', 'k')], ['Kopfschmerzen', 'Traurig', 'Sad', 'Ear ache']);
    assert.equal(T`${2} Tagen`, '2 days');
    assert.equal(Nachschlag.tipp({ kind: 'symptom', name: 'Kopfschmerzen', level: 2 }).text, EN.wissen.Kopfschmerzen.tipp);
    assert.deepEqual([Nachschlag.suche('headache')[0], Nachschlag.suche('kopf')[0], Nachschlag.suche('emergency')[0]], ['Kopfschmerzen', 'Kopfschmerzen', 'Warnzeichen in der Schwangerschaft']);
  });
  assert.equal(Sprachen.kanon('headache', 'k'), 'headache');
});
test('Warnhinweise erkennen selbst Benanntes auf Englisch', () => {
  const w = (name, level = 1) => G.warnung({ kind: 'symptom', name, level });
  for (const n of ['Chest pain', 'Shortness of breath', 'fainted', 'Blurred vision', 'waters broke', 'Baby not moving']) assert.ok(w(n)?.sofort, n);
  for (const [n, l] of [['bad migraine', 3], ['Bleeding', 3], ['Belly pain', 3], ['contractions', 3], ['swollen hands', 3]]) assert.ok(w(n, l)?.sofort, n);
  for (const n of ['Spotting', 'stomach cramps', 'pain when peeing', 'Dizzy', 'high temperature']) assert.ok(w(n) && !w(n).sofort, n);
  for (const n of ['Nosebleed', 'bleeding gums', 'Tired', 'Stitches', 'Leg cramp']) assert.equal(w(n, 3), null, n);
});
test('Gesprochene Zeiten auf Englisch', () => {
  const jetzt = new Date(2026, 11, 25, 19, 40), z = (w, j = jetzt) => { const d = Gesagt.zeit(w, j, 'en'); return d && `${d.getDate()}. ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const soll = {
    'yesterday evening': '24. 19:00', 'this morning': '25. 8:00', 'at noon': '25. 12:00', 'at lunchtime': '25. 12:30', 'two hours ago': '25. 17:40', 'half an hour ago': '25. 19:10', 'an hour and a half ago': '25. 18:10', 'a few minutes ago': '25. 19:30', 'for two hours': '25. 17:40', 'a while ago': '25. 19:10',
    'at 9': '25. 9:00', 'at 3': '25. 15:00', 'at 8:30': '25. 8:30', 'at eight thirty': '25. 8:30', 'half past eight': '25. 8:30', 'half eight': '25. 8:30', 'at quarter to nine': '25. 8:45', 'yesterday at quarter past 10': '24. 10:15', 'ten to seven in the morning': '25. 6:50', '20 minutes past 9': '25. 9:20',
    'yesterday at 8 pm': '24. 20:00', 'yesterday at 8pm': '24. 20:00', 'at 7 p.m.': '25. 19:00', 'at 12 am': '25. 0:00', "at 8 o'clock": '25. 8:00', 'at 4 in the afternoon': '25. 16:00', 'on monday at 2 pm': '21. 14:00', 'on monday': '21. 12:00', 'the day before yesterday': '23. 12:00', 'three days ago': '22. 12:00',
    'last night': '24. 22:00', 'last night at 11': '24. 23:00', 'last night at 2': '25. 2:00', 'at 10 pm': '24. 22:00', 'yesterday at midnight': '25. 0:00',
  };
  for (const [w, s] of Object.entries(soll)) assert.equal(z(w), s, w);
  for (const w of ['', null, 'just now', 'at 44']) assert.equal(z(w), null, String(w));
  assert.equal(z('at 8 pm', new Date(2026, 11, 26, 0, 11)), '25. 20:00');
  assert.deepEqual(['type 3', 'quite watery', 'normal', 'not normal', 'to the loo'].map(w => Gesagt.typ(w, 'en')), [3, 7, 4, null, null]);
});
test('Rückblick auf Englisch zählt dieselben Einträge', () => {
  const e = (tag, name) => ({ t: `2026-12-${tag}T12:00:00`, kind: 'symptom', side: 'k', name, level: 3 }), l = ['18', '19', '20'].map(t => e(t, 'Kopfschmerzen'));
  const r = aufEnglisch(() => Rueckblick(l, {}, '2026-12-20', 'woche', ['Awful', 'Bad', 'Ok', 'Good', 'Great']));
  assert.deepEqual(r.zeilen, ['Headache: on 3 days, always strong']); assert.match(r.hinweise[0], /Headache.*doctor/);
});
test('Die Dateien werden zuerst geladen und offline gehalten', () => {
  for (const f of ['sprache.js', 'englisch.js']) assert.ok(lies('sw.js').includes('/' + f) && lies('index.html').indexOf('/' + f) < lies('index.html').indexOf('/zyklus.js'), f);
});
