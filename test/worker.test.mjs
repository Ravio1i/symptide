import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import worker from '../src/worker.js';
import { d1 } from './hilfe/d1.mjs';
import { anmelden } from './hilfe/sitzung.mjs';
import { mistral } from './hilfe/ki.mjs';
import { FASSUNG } from '../src/fassung.js';

const O = 'https://test.example', sha = c => createHash('sha256').update(c).digest('base64url');
const env = { DB: d1() }, person = (id, name, code) => { env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run(id, name, sha(code)); env.DB.roh.prepare('INSERT INTO einwilligungen VALUES(?,?,0)').run(id, FASSUNG); };
async function ruf(weg, body, { s, ...kopf } = {}) {
  const [m, p] = weg.split(' ');
  const r = await worker.fetch(new Request(O + '/api' + p, { method: m, headers: { origin: O, ...(s ? { cookie: '__Host-s=' + s } : {}), ...kopf }, body: m === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env);
  return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
}
await ruf('GET /all');
person('erste', 'A', 'AAAA'); person('zweite', 'B', 'BBBB');
const rein = id => anmelden(env, id);

test('Ohne Anmeldung und von fremder Herkunft geht nichts', async () => {
  assert.equal((await ruf('GET /all')).st, 401);
  assert.equal((await ruf('POST /login/start', {}, { origin: 'https://boese.example' })).st, 403);
  assert.equal((await ruf('POST /login', null)).st, 401);
});
test('Personen sind getrennt, ein altes Fenster schreibt nicht ins falsche Konto', async () => {
  const a = await rein('erste'), b = await rein('zweite');
  await ruf('PUT /doc', { path: 'log/eins', data: { kind: 'essen', t: '2026-12-23T10:00:00Z' } }, { s: a });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
  assert.deepEqual((await ruf('GET /all', null, { s: b })).o.docs, {});
  assert.equal((await ruf('PUT /doc', { path: 'log/zwei', data: { kind: 'essen' } }, { s: b, 'x-ich': 'erste' })).st, 409);
  await ruf('DELETE /doc', { path: 'log/eins' }, { s: b });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
});
test('Einstellungen werden feldweise ergänzt, Einträge nicht', async () => {
  const s = await rein('erste'), teil = (path, teil) => ruf('PUT /doc', { path, teil }, { s });
  await teil('meta/zeiten', { bug: { mal: 8 } }); await teil('meta/zeiten', { bug: { halt: 5 }, baer: { mal: 6 } }); await teil('meta/zeiten', { baer: null });
  assert.deepEqual((await ruf('GET /all', null, { s })).o.docs['meta/zeiten'], { bug: { mal: 8, halt: 5 } });
  assert.equal((await teil('log/x', { a: 1 })).st, 400);
});
test('Andere Geräte lassen sich abmelden', async () => {
  const a = await rein('erste'), b = await rein('erste'), f = await rein('zweite');
  await ruf('POST /abmelden/andere', {}, { s: a });
  assert.deepEqual([(await ruf('GET /all', null, { s: a })).st, (await ruf('GET /all', null, { s: b })).st, (await ruf('GET /all', null, { s: f })).st], [200, 401, 200]);
});
test('Alles löschen trifft nur die eigene Person und braucht die Bestätigung', async () => {
  const a = env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste'").get().n, s = await rein('zweite');
  env.DB.roh.prepare("INSERT INTO wege VALUES('google','g','zweite',NULL)").run();
  await ruf('PUT /doc', { path: 'log/f', data: { kind: 'essen' } }, { s });
  assert.equal((await ruf('POST /loeschen', {}, { s })).st, 400);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, { s })).st, 200);
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
  assert.deepEqual([env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='zweite'").get().n, env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste'").get().n], [0, a]);
});
test('Wer nicht mehr in personen steht, kommt nicht mehr hinein, auch nicht mit gültiger Sitzung', async () => {
  person('gast', 'G', 'GGGG');
  const s = await rein('gast');
  assert.deepEqual((await ruf('GET /all', null, { s })).o.ich, { id: 'gast', name: 'G', unslip: false, einwilligung: true });
  env.DB.roh.exec("DELETE FROM personen WHERE id='gast'");
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
});
test('Zu viele Anmeldeversuche werden gebremst', async () => {
  env.BREMSE = { limit: async () => ({ success: false }) };
  assert.equal((await ruf('POST /login/start')).st, 429);
  delete env.BREMSE;
});
test('Zugangscodes von früher melden nicht mehr an und stehen nicht unter den Wegen, wer angemeldet ist, bleibt es', async () => {
  person('dritte', 'C', 'CCCC'); env.DB.roh.prepare('INSERT INTO codes VALUES(?,?)').run('erste', sha('AAAA'));
  for (const code of ['AAAA', 'CCCC', '-', '', undefined]) { const r = await ruf('POST /code', { code }); assert.deepEqual([r.st, r.s], [401, undefined], String(code)); }
  assert.equal('zugangscode' in (await ruf('GET /auth/providers')).o, false);
  const s = await rein('dritte'); assert.equal((await ruf('GET /ich', null, { s })).o.ich, 'dritte');
  for (const weg of ['POST /code', 'POST /code/neu', 'POST /code/aus']) assert.equal((await ruf(weg, { code: 'CCCC' }, { s })).st, 404, weg);
});
test('Mahlzeit: nur angemeldet, nur Belegtes, Ausfall wird gemeldet', async () => {
  assert.equal((await ruf('POST /mahlzeit', { text: 'Pasta mit Pesto' })).st, 401);
  const s = await rein('zweite'), frag = text => ruf('POST /mahlzeit', { text }, { s });
  assert.equal((await frag('Pasta mit Pesto')).st, 503); // ohne Schlüssel
  mistral(env, () => '- Pasta\nPesto\n2 Scheiben Brot\nPasta\nDas kann ich nicht.\n-');
  assert.deepEqual((await frag('pasta mit pesto und zwei scheiben brot')).o, { teile: ['Pasta', 'Pesto', '2 Scheiben Brot'] });
  assert.equal((await frag(' ')).st, 400);
  assert.equal((await frag('x'.repeat(501))).st, 400);
  mistral(env, () => { throw new Error('Kontingent'); });
  assert.equal((await frag('Pasta mit Pesto')).st, 503);
});
test('Empfehlungen: erst nach eigenem Einschalten, ohne Zahlen und Medizinisches', async () => {
  const a = await rein('zweite'), frag = (zeilen, s = a) => ruf('POST /empfehlungen', { zeilen }, { s });
  let bekam = ''; mistral(env, m => { bekam = m.at(-1).content; return '1: Mach heute eine Pause.\n1: Doppelt.\n2: Nimm eine Tablette.\n3: Trink 3 Liter.\n9: Gibt es nicht.\nOhne Nummer.'; });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { tipps: true } }, { s: a });
  assert.deepEqual((await frag(['Wut: an 3 Tagen', 'Krämpfe: an 2 Tagen', 'Müdigkeit: an 2 Tagen'])).o, { tipps: [{ zu: 0, text: 'Mach heute eine Pause.' }] });
  assert.equal(bekam, '1: Wut: an 3 Tagen\n2: Krämpfe: an 2 Tagen\n3: Müdigkeit: an 2 Tagen');
  // In der Schwangerschaft gesperrt, danach wieder frei
  await ruf('PUT /doc', { path: 'meta/schwanger', teil: { lauf: { termin: '2027-07-08' } } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  await ruf('PUT /doc', { path: 'meta/schwanger', teil: { lauf: null, vorbei: { '2026-10-01': { ende: '2026-12-25' } } } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 200);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { tipps: false } }, { s: a });
  assert.equal((await frag(['Wut: an 3 Tagen'])).st, 403);
  assert.equal((await frag(['a\nb'])).st, 400);
  assert.equal((await frag([])).st, 400);
});
test('Frei sprechen: erst nach eigenem Einschalten, nur Belegtes, nichts Verneintes', async () => {
  const s = await rein('zweite'), frag = text => ruf('POST /frei', { text }, { s }), sagt = response => mistral(env, () => response);
  assert.equal((await ruf('POST /frei', { text: 'Kopfschmerzen' })).st, 401);
  sagt('-');
  assert.equal((await frag('Kopfschmerzen')).st, 403);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, { s });
  assert.deepEqual((await frag('Kopfschmerzen')).o, { eintraege: [], rest: 'Kopfschmerzen' });

  sagt("Körper | Kopfschmerzen | leicht | - | Kopfschmerzen leicht\nEssen | ? | - | - | hab das gesessen\nStimmung | Gut | - | - | mir geht's gut");
  assert.deepEqual((await frag('ich habe Kopfschmerzen leicht und hab das gesessen mir geht’s gut')).o.eintraege, [
    { kind: 'symptom', name: 'Kopfschmerzen', side: 'k', level: 1 }, { kind: 'essen', teile: [] }, { kind: 'stimmung', level: 4 }]);

  // Übersieht das Modell die Mahlzeit ohne Namen, fragt die App trotzdem nach
  sagt("Stimmung | Gut | - | - | mir geht's gut");
  assert.deepEqual((await frag("hab das gesessen mir geht's gut")).o.eintraege, [{ kind: 'stimmung', level: 4 }, { kind: 'essen', teile: [] }]);
  assert.equal((await frag("hab nichts gegessen mir geht's gut")).o.eintraege.length, 1);

  // Der genannte Tag gilt weiter, auch wenn das Modell ihn weglässt
  sagt('Essen | Käsebrot | - | gestern um halb neun | käsebrot\nEssen | Suppe | - | gestern um eins | suppe\nKörper | Krämpfe | - | abends | krämpfe\nKörper | Müdigkeit | - | heute früh | müde');
  assert.deepEqual((await frag('gestern um halb neun käsebrot und um eins suppe abends krämpfe und heute früh müde')).o.eintraege.map(x => x.wann), ['gestern um halb neun', 'gestern um eins', 'gestern abends', 'heute früh']);

  // Mehrere Uhrzeiten: für jede ein Eintrag, Übersehenes wird nachgefragt oder offen gezeigt, Geplantes nicht
  sagt('Körper | Kopfschmerzen | - | um 9 Uhr | Kopf');
  assert.deepEqual((await frag('Um 8 Uhr gegessen, um 9 Uhr Kopf und um 10 Uhr Dessens, um 22 Uhr will ich schlafen')).o.eintraege, [
    { kind: 'essen', teile: [], wann: 'um 8 uhr' }, { kind: 'symptom', name: 'Kopfschmerzen', side: 'k', wann: 'um 9 Uhr' }, { kind: 'offen', worte: 'dessens', wann: 'um 10 uhr' }]);
  sagt('Essen | Kaffee | - | um 9:30 Uhr | Kaffee\nEssen | Kaffee | - | um 11 | Kaffee');
  assert.deepEqual((await frag('Um 9.30 Uhr Kaffee und um 11 Uhr nochmal Kaffee')).o.eintraege.map(x => x.wann), ['um 9:30 Uhr', 'um 11']);

  // Umgangssprache und relative Zeiten hängen an der zuletzt genannten Uhrzeit, auch wenn das Modell sie übersieht
  const kurz = async text => (await frag(text)).o.eintraege.map(x => [x.name || x.kind, x.wann, x.nach]);
  sagt('Essen | Kaffee | - | heute Morgen um 8 Uhr | Kaffee getrunken\nKörper | Kopfschmerzen | - | - | hatte ich Kopfschmerzen\nKörper | Übelkeit | - | - | mir war übel');
  assert.deepEqual(await kurz('Ich habe heute Morgen um 8 Uhr Kaffee getrunken und kurz danach auf dem Klo, und dann hatte ich Kopfschmerzen, und mir war übel.'), [
    ['essen', 'heute Morgen um 8 Uhr', undefined], ['stuhl', 'heute Morgen um 8 Uhr', 10], ['Kopfschmerzen', 'heute Morgen um 8 Uhr', 25], ['Übelkeit', 'heute Morgen um 8 Uhr', 25]]);
  for (const [wort, nach] of Object.entries({ 'eine Stunde später': 60, 'zwei Stunden danach': 120, 'eine halbe Stunde später': 30, 'zehn Minuten später': 10, 'anderthalb Stunden später': 90, 'kurz davor': -10, 'nach dem Essen': 15, 'kurz nach dem Essen': 10, 'eine Stunde nach dem Essen': 60, dabei: 0 })) {
    sagt(`Essen | Nudeln | - | um 12 | nudeln\nKörper | Übelkeit | - | ${wort} | übel`);
    assert.deepEqual((await kurz(`um 12 nudeln ${wort} war mir übel`))[1], ['Übelkeit', 'um 12', nach], wort);
  }
  sagt('-');
  assert.deepEqual(await kurz('um 7 war ich auf Klo'), [['stuhl', 'um 7', undefined]]);
  for (const t of ['ich war nicht auf dem Klo', 'war auf dem Klo pinkeln', 'ich muss gleich aufs Klo']) assert.deepEqual(await kurz(t), [], t);

  // Sex: Angaben als gesagte Worte dazu, auch wenn das Modell ihn oder den Schutz übersieht. Verneintes, Gewünschtes und "sechs Uhr" nicht
  sagt('Sex | ohne kondom | - | gestern um 22 uhr | sex ohne kondom\nSex | - | - | - | der sex\nKörper | Krämpfe | - | eine stunde später | krämpfe');
  assert.deepEqual((await frag('gestern um 22 Uhr Sex ohne Kondom, der Sex war gut und eine Stunde später Krämpfe')).o.eintraege, [
    { kind: 'sex', worte: 'sex ohne kondom, ohne kondom, ohne kondom', wann: 'gestern um 22 uhr' }, { kind: 'symptom', name: 'Krämpfe', side: 'k', wann: 'gestern um 22 uhr', nach: 60 }]);
  sagt('-');
  assert.deepEqual(await kurz('um 22 Uhr mit meinem Freund geschlafen'), [['sex', 'um 22 uhr', undefined]]);
  assert.deepEqual(await kurz('ohne Kondom Sex gehabt'), [['sex', undefined, undefined]]);
  assert.deepEqual(await kurz('um 9 Kaffee und kurz danach Sex').then(l => l.at(-1)[0]), 'sex');
  sagt('Sex | Sex | - | - | geschlafen\nSex | Sex | - | - | sex');
  for (const t of ['heute kein Sex', 'keine Lust auf Sex', 'ich will heute noch Sex', 'wir haben nicht miteinander geschlafen', 'Sex hatten wir keinen', 'gut geschlafen', 'bis Sex Uhr geschlafen']) assert.deepEqual(await kurz(t), [], t);

  // Erfundenes: Stärke, Zeit, Dosis, Lebensmittel und Zitat ohne Beleg im Text
  sagt(['Körper | Müdigkeit | stark | gestern | bin müde', 'Körper | Kopfschmerzen | - | - | kopfschmerzen', 'Körper | Fieber | - | - | bin müde', 'Gefühl | Traurig | - | - | sehr traurig',
    'Medikament | Buscopan | 2 | vor zwei stunden | zwei buscopan', 'Medikament | Buscopan | 400 mg | - | buscopan', 'Medikament | Aspirin | - | - | buscopan', 'Essen | Apfel, Banane | - | - | apfel', 'Verdauung | normal | - | - | klo normal', 'Hier ein Gedicht.'].join('\n'));
  assert.deepEqual((await frag('keine kopfschmerzen aber bin müde vor zwei stunden zwei buscopan und ein apfel klo normal')).o.eintraege, [
    { kind: 'symptom', name: 'Müdigkeit', side: 'k' }, { kind: 'med', name: 'Buscopan', dose: '2', wann: 'vor zwei stunden' }, { kind: 'med', name: 'Buscopan' }, { kind: 'essen', teile: ['Apfel'] }, { kind: 'stuhl', worte: 'klo normal' }]);

  assert.equal((await frag('x'.repeat(1501))).st, 400);
  mistral(env, () => { throw new Error('Kontingent'); });
  assert.equal((await frag('Kopfschmerzen')).st, 503);
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: false } }, { s });
  assert.equal((await frag('Kopfschmerzen')).st, 403);
});
test('Frei getippt: Stichworte und Tippfehler, auch wenn das Modell im Zitat richtig schreibt', async () => {
  const s = await rein('zweite'), frei = async (text, antwort, sprache = 'de') => { mistral(env, () => antwort); return (await ruf('POST /frei', { text, sprache }, { s })).o.eintraege; };
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, { s });
  const kuchen = [{ kind: 'essen', teile: ['Kuchen'], wann: 'zum Frühstück' }];
  for (const zitat of ['Kuchen zum Fürhstück', 'Kuchen zum Frühstück', 'kuchen']) assert.deepEqual(await frei('Kuchen zum Fürhstück', `Essen | Kuchen | - | zum Frühstück | ${zitat}`), kuchen, zitat);
  for (const zeile of ['- Essen | Kuchen | - | zum Frühstück | Kuchen', '| Essen | Kuchen | - | zum Frühstück | Kuchen |']) assert.deepEqual(await frei('Kuchen zum Fürhstück', zeile), kuchen, zeile);
  assert.deepEqual(await frei('Kuhcen', 'Essen | Kuchen | - | - | Kuchen'), [{ kind: 'essen', teile: ['Kuchen'] }]);
  assert.deepEqual(await frei('satrke Kopfschmerzne seit gesten Abend', 'Körper | Kopfschmerzen | stark | gestern Abend | starke Kopfschmerzen seit gestern Abend'), [{ kind: 'symptom', name: 'Kopfschmerzen', side: 'k', level: 3, wann: 'gestern Abend' }]);
  assert.deepEqual(await frei('Ibuprofin 400', 'Medikament | Ibuprofen | 400 | - | Ibuprofen 400'), [{ kind: 'med', name: 'Ibuprofen', dose: '400' }]);
  assert.deepEqual(await frei('Psata for brekfast', 'Food | Pasta | - | for breakfast | Pasta for breakfast', 'en'), [{ kind: 'essen', teile: ['Pasta'], wann: 'for breakfast' }]);
  // Findet das Modell nichts, fragt die App bei einer genannten Mahlzeit nach
  assert.deepEqual(await frei('Kuchen zum Fürhstück', '-'), [{ kind: 'essen', teile: [], wann: 'frühstück' }]);
  for (const t of ['kein Frühstück', 'ich will noch Mittagessen kochen', 'Hallo']) assert.deepEqual(await frei(t, '-'), [], t);
  // Ähnlich ist nicht gleich: andere Wörter, Zahlen, Tage und Verneintes bleiben draußen
  assert.deepEqual(await frei('Kuchen', 'Essen | Kirschen | - | - | Kirschen'), []);
  assert.deepEqual(await frei('Tee um 9', 'Essen | Tee | - | um 8 | Tee'), [{ kind: 'essen', teile: ['Tee'] }]);
  assert.deepEqual(await frei('Pizza am Sonntag', 'Essen | Pizza | - | am Montag | Pizza'), [{ kind: 'essen', teile: ['Pizza'] }]);
  assert.deepEqual(await frei('keine Kopfschmerzne', 'Körper | Kopfschmerzen | - | - | meine Kopfschmerzen'), []);
  mistral(env, () => 'Nudeln\nTomatensoße\nReis'); assert.deepEqual((await ruf('POST /mahlzeit', { text: 'Nduelm mit Tomatensosse' }, { s })).o.teile, ['Tomatensoße']);
  mistral(env, () => 'Nudeln\nReis'); assert.deepEqual((await ruf('POST /mahlzeit', { text: 'heute Nudlen' }, { s })).o.teile, ['Nudeln']);
});
test('Erzähltes: Auf Wunsch steht dabei, wo im geschickten Text ein Fund steht, sonst bekommt die App nichts Neues', async () => {
  const s = await rein('zweite'), frei = async (text, antwort, sprache = 'de', mehr = { stellen: true }) => { mistral(env, () => antwort); return (await ruf('POST /frei', { text, sprache, aktiv: true, ...mehr }, { s })).o.eintraege; };
  const orte = async (text, ...x) => (await frei(text, ...x)).map(e => text.slice(...e.stelle));
  const text = 'Ich war im Gym,  und dann:\nstarke Kopfschmerzen!', antwort = 'Körper | Kopfschmerzen | stark | - | starke kopfschmerzen';
  assert.deepEqual(await orte(text, antwort), ['Gym', 'starke Kopfschmerzen']); assert.ok((await frei(text, antwort, 'de', {})).every(x => !('stelle' in x)));
  const zwei = 'Um 9 Kopfschmerzen, um 12 Kopfschmerzen'; assert.deepEqual((await frei(zwei, 'Körper | Kopfschmerzen | - | um 9 | kopfschmerzen\nKörper | Kopfschmerzen | - | um 12 | kopfschmerzen')).map(x => x.stelle), [[5, 18], [26, 39]]);
  assert.deepEqual((await frei(zwei, 'Körper | Kopfschmerzen | - | um 12 | kopfschmerzen\nKörper | Kopfschmerzen | - | um 9 | kopfschmerzen')).map(x => [x.wann, x.stelle]), [['um 12', [26, 39]], ['um 9', [5, 18]]], 'auch wenn das Modell die Reihenfolge vertauscht');
  // Diese Uhrzeiten schreibt der Server vor dem Lesen um, die Stelle gilt trotzdem im Text der Person
  assert.deepEqual(await orte('Um 9.30 Uhr Kopfschmerzen', 'Körper | Kopfschmerzen | - | um 9:30 uhr | kopfschmerzen'), ['Kopfschmerzen']);
  assert.deepEqual(await orte('At 8 p.m. a headache', 'Body | Headache | - | at 8 pm | headache', 'en'), ['headache']);
});
test('Frei erzählt: Was in keinen Eintrag passt, kommt wörtlich als Rest zurück', async () => {
  const s = await rein('zweite'), rest = async (text, antwort, sprache = 'de') => { mistral(env, () => antwort); return (await ruf('POST /frei', { text, sprache }, { s })).o.rest; };
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, { s });
  const kopf = 'Körper | Kopfschmerzen | - | - | Kopfschmerzen', nudeln = 'Essen | Nudeln | - | - | Nudeln gegessen';
  assert.equal(await rest('Kopfschmerzen, Nudeln gegessen. Heute war ein langer Tag, Streit bei der Arbeit, aber abends schön spazieren.', kopf + '\n' + nudeln), 'Heute war ein langer Tag, Streit bei der Arbeit, aber abends schön spazieren.');
  // Füllwörter, Zeiten und was das Modell eingetragen, aber nicht zitiert hat, sind kein Rest
  assert.equal(await rest('Also ich hatte heute morgen ein bisschen Kopfschmerzen und hab um 12 Uhr Nudeln gegessen', kopf + '\n' + nudeln), '');
  assert.equal(await rest('Nudeln, Salat und Cola zum Mittagessen', 'Essen | Nudeln, Salat, Cola | - | zum Mittagessen | Nudeln'), '');
  assert.equal(await rest('Kuhcen', 'Essen | Kuchen | - | - | Kuchen'), '');
  // Der Zusammenhang bleibt lesbar, Geplantes und Verneintes geht nicht verloren
  assert.equal(await rest('Kopfschmerzen beim Sport', kopf), 'Kopfschmerzen beim Sport');
  assert.equal(await rest('heute Nudeln gegessen, morgen will ich wieder Nudeln kochen', nudeln), 'Morgen will ich wieder Nudeln kochen');
  assert.equal(await rest('Nudeln gegessen kein Kopfweh mehr', nudeln), 'Kein Kopfweh mehr');
  // Eine Uhrzeit ohne passenden Eintrag, und ein Text ganz ohne Einträge
  assert.equal(await rest('Um 8 Uhr Nudeln gegessen, um 10 Uhr Arzttermin', 'Essen | Nudeln | - | um 8 Uhr | Nudeln gegessen'), 'Um 10 Uhr Arzttermin');
  assert.equal(await rest('Gut geschlafen.\nWar im Kino', '-'), 'Gut geschlafen.\nWar im Kino');
  assert.equal(await rest('Mild headache and I slept badly because of the neighbours', 'Body | Headache | mild | - | Mild headache', 'en'), 'And I slept badly because of the neighbours');
  assert.equal(await rest('gut geschlafen,', '-'), 'Gut geschlafen', 'auch ohne Einträge in derselben Form');
  for (const t of ['Heute nichts gegessen', 'Heute nicht getrunken']) { assert.equal(await rest(t, '-'), t, 'Verneintes sagt etwas'); assert.equal(await rest('Kopfschmerzen. ' + t, kopf), t); }
  for (const t of ['I have not eaten today', 'I ate nothing today']) assert.equal(await rest(t, '-', 'en'), t);
  assert.equal(await rest('Nudeln gegessen, sonst nichts', nudeln), '');
  for (const t of ['Heute um 12 Uhr', 'Also hallo']) assert.equal(await rest(t, '-'), '', 'ohne Inhalt keine Notiz');
  // Verneintes behält seinen Tag und zählt nicht als eingetragen, nur weil das Wort schon vorkam
  for (const t of ['Heute keine Kopfschmerzen', 'Heute ohne Kopfschmerzen', 'Heute hatte ich keine Kopfschmerzen']) assert.equal(await rest('Gestern Kopfschmerzen. ' + t, 'Körper | Kopfschmerzen | - | gestern | Gestern Kopfschmerzen'), t);
  assert.equal(await rest('Nudeln gegessen heute kein Kopfweh', nudeln), 'Heute kein Kopfweh');
  assert.equal(await rest('Nudeln gegessen. Ich bin einsam', nudeln), 'Ich bin einsam', 'einsam ist kein Artikel');
  // Beim Sex zählt als eingetragen, was zitiert wurde, nicht was nur zum Deuten danebensteht
  assert.equal(await rest('Sex gehabt. Gut geschlafen.', '-'), 'Gut geschlafen.');
  assert.equal(await rest('Sex gehabt ohne Kondom hat ein bisschen wehgetan', 'Sex | ohne Kondom, ein bisschen wehgetan | - | - | Sex gehabt ohne Kondom hat ein bisschen wehgetan'), '');
  // Mehr als 20 Einträge gehen nicht zurück, was darüber liegt, bleibt im Rest
  const viele = 'Apfel Birne Kiwi Mango Brot Käse Reis Linsen Bohnen Mais Gurke Tomate Paprika Zwiebel Spinat Quark Joghurt Honig Nüsse Tofu Hummus'.split(' ');
  assert.equal(await rest(viele.join(', '), viele.map(x => `Essen | ${x} | - | - | ${x}`).join('\n')), 'Hummus');
});
test('Unslip: Schlüssel schreibt nur eigene Einträge einer Person', async () => {
  const s = await rein('zweite'), key = 'k'.repeat(43), sende = (body, k = key, origin = '') => ruf('POST /unslip', body, { authorization: 'Bearer ' + k, origin });
  const alle = async () => (await ruf('GET /all', null, { s })).o.docs, t = '2026-12-25T10:00:00.000Z', einheit = { kind: 'unslip', name: 'Einheit Beweglich', t, tags: ['etwa 12 Min.'] };
  assert.equal((await sende({ id: 'a', data: einheit })).st, 401); // ohne Secret ist der Zugang zu
  env.UNSLIP_KEY = key;
  assert.equal((await sende({ id: 'a', data: einheit })).st, 401); // noch niemand dafür freigegeben
  env.DB.roh.exec("UPDATE personen SET unslip=1 WHERE id='zweite'");
  for (const k of ['', 'falsch', key + 'x']) assert.equal((await sende({ id: 'a', data: einheit }, k)).st, 401);
  assert.equal((await sende({ id: 'a', data: { ...einheit, boese: 1 } })).st, 200);
  assert.deepEqual((await alle())['log/unslip-a'], einheit);
  // Spätere Änderung: ein Eintrag bleibt ein Eintrag, die eigene Notiz bleibt stehen
  await ruf('PUT /doc', { path: 'log/unslip-a', data: { ...einheit, note: 'meine' } }, { s });
  await sende({ id: 'a', data: { ...einheit, tags: ['danach besser'] } });
  assert.deepEqual((await alle())['log/unslip-a'], { ...einheit, tags: ['danach besser'], note: 'meine' });
  await sende({ id: 'b', data: { kind: 'symptom', name: 'Rückenschmerzen', level: 2, t } });
  assert.deepEqual((await alle())['log/unslip-b'], { kind: 'symptom', side: 'k', name: 'Rückenschmerzen', level: 2, t });
  for (const b of [{ id: '../x', data: einheit }, { id: 'c', data: { ...einheit, kind: 'med' } }, { id: 'c', data: { ...einheit, t: 'x' } }, { id: 'c', data: { ...einheit, tags: [1] } }, { id: 'c', data: { ...einheit, kind: 'symptom', level: 4 } }, { id: 'c' }, null]) assert.equal((await sende(b)).st, 400);
  await ruf('PUT /doc', { path: 'log/eigener', data: { kind: 'med', name: 'X', t } }, { s });
  // Ausgeschaltet nimmt der Server nichts an, Löschen geht weiter
  const schalte = an => ruf('PUT /doc', { path: 'meta/unslip', teil: { an } }, { s });
  await schalte(false); assert.equal((await sende({ id: 'd', data: einheit })).st, 423); assert.ok(!(await alle())['log/unslip-d']);
  await schalte(true); assert.equal((await sende({ id: 'd', data: einheit })).st, 200); await schalte(false); assert.equal((await sende({ id: 'd', data: null })).st, 200); assert.ok(!(await alle())['log/unslip-d']);
  assert.equal((await ruf('GET /all', null, { s })).o.ich.unslip, true);
  await sende({ id: 'b', data: null }); await sende({ id: 'eigener', data: null });
  assert.ok((await alle())['log/eigener'] && !(await alle())['log/unslip-b']);
  assert.equal(env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='erste' AND path LIKE 'log/unslip-%'").get().n, 0);
  assert.equal((await ruf('GET /all', null, { authorization: 'Bearer ' + key })).st, 401); // lesen geht damit nicht
});
// So nimmt die App auf (public/app.js): Kopf mit 44 Bytes, mono, 16 kHz, 16 Bit
function wav({ rate = 16000, art = 1, kanaele = 1 } = {}) {
  const b = Buffer.alloc(48); b.write('RIFF', 0); b.writeUInt32LE(40, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(art, 20); b.writeUInt16LE(kanaele, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(4, 40); return b.toString('base64');
}
const WAV = wav();
test('Aufnahme: eigene Zustimmung nötig, geht an Mistral in der EU, Stille ergibt keinen Text', async () => {
  const s = await rein('zweite'), frag = ton => ruf('POST /ton', { ton }, { s }), echt = globalThis.fetch; let bekam; delete env.MISTRAL_KEY;
  const sagt = (text, status = 200) => { globalThis.fetch = async (url, o) => { bekam = { url, ...o }; return Response.json({ text }, { status }); }; };
  try {
    sagt(' Um 9 Uhr Kopfschmerzen. ');
    assert.equal((await ruf('POST /ton', { ton: WAV })).st, 401);
    await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true } }, { s });
    assert.equal((await frag(WAV)).st, 403); // die Zustimmung zum Text reicht nicht für die Stimme
    await ruf('PUT /doc', { path: 'meta/ki', teil: { ton: true } }, { s });
    assert.deepEqual([(await frag(WAV)).o.fehler, bekam], ['schluessel', undefined]); // ohne Schlüssel geht nichts raus
    env.MISTRAL_KEY = 'geheim';
    assert.deepEqual((await frag(WAV)).o, { text: 'Um 9 Uhr Kopfschmerzen.' });
    assert.match(bekam.url, /^https:\/\/api\.eu\.mistral\.ai\//); assert.equal(bekam.headers.authorization, 'Bearer geheim');
    assert.equal(bekam.body.get('language'), 'de'); assert.ok(bekam.body.getAll('context_bias').includes('Kopfschmerzen'));
    assert.equal((await bekam.body.get('file').text()).slice(0, 4), 'RIFF'); assert.equal(bekam.body.get('file').name, 'aufnahme.wav');
    for (const t of ['', 'kein base64!', null, 'A'.repeat(5.3e6 + 1), 'QUJD', btoa('OggS' + '\0'.repeat(60)), wav({ rate: 8000 }), wav({ art: 85 }), wav({ kanaele: 2 })]) assert.equal((await frag(t)).st, 400);
    for (const t of ['', '...', 'Untertitel der Amara.org-Community', 'Vielen Dank.']) { sagt(t); assert.equal((await frag(WAV)).o.text, ''); }
    sagt('', 401); assert.equal((await frag(WAV)).st, 503);
  } finally { globalThis.fetch = echt; delete env.MISTRAL_KEY; }
});
test('Auf Englisch: eigene Regeln, gespeichert werden die deutschen Namen, nur Belegtes', async () => {
  const s = await rein('zweite'), frag = (weg, x) => ruf('POST ' + weg, { ...x, sprache: 'en' }, { s }); let system = '';
  const sagt = response => mistral(env, m => { system = m[0].content; return response; });
  await ruf('PUT /doc', { path: 'meta/ki', teil: { frei: true, tipps: true } }, { s });
  const frei = async (text, antwort) => { sagt(antwort); return (await frag('/frei', { text })).o.eintraege; };
  assert.deepEqual(await frei("Yesterday at 8 I had a bad headache and at 9.30 a.m. two ibuprofen, today I'm feeling good", 'Body | Headache | strong | yesterday at 8 | bad headache\nMedicine | Ibuprofen | 2 | yesterday at 9:30 am | two ibuprofen\nMood | Good | - | today | feeling good\nBody | Fever | - | - | bad headache'), [
    { kind: 'symptom', name: 'Kopfschmerzen', side: 'k', level: 3, wann: 'yesterday at 8' }, { kind: 'med', name: 'Ibuprofen', dose: '2', wann: 'yesterday at 9:30 am' }, { kind: 'stimmung', level: 4, wann: 'today' }]);
  assert.match(system, /^You read/);
  // Verneintes fällt weg, das Nächste bleibt
  assert.deepEqual((await frei('no headache but nausea and I don’t have any cramps', 'Body | Headache | - | - | headache\nBody | Nausea | - | - | nausea\nBody | Cramps | - | - | cramps')).map(x => x.name), ['Übelkeit']);
  // Relative Zeiten und das Klo, auch wenn das Modell es übersieht
  assert.deepEqual(await frei('at 10 I had a tea shortly after I had to go to the loo and an hour later I felt dizzy', 'Food | Tea | - | at 10 | had a tea\nBody | Dizziness | - | an hour later | felt dizzy'), [
    { kind: 'essen', teile: ['Tea'], wann: 'at 10' }, { kind: 'stuhl', worte: 'to the loo', wann: 'at 10', nach: 10 }, { kind: 'symptom', name: 'Schwindel', side: 'k', wann: 'at 10', nach: 70 }]);
  assert.deepEqual(await frei('went to the bathroom to pee and I will clean the toilet', '-'), []);
  assert.deepEqual(await frei('last night had sex without a condom and an hour later cramps', 'Sex | without a condom | - | last night | had sex without a condom\nBody | Cramps | - | an hour later | cramps'), [
    { kind: 'sex', worte: 'had sex without a condom, without a condom, without a condom', wann: 'last night' }, { kind: 'symptom', name: 'Krämpfe', side: 'k', wann: 'last night', nach: 60 }]);
  for (const t of ['no sex today', "we didn't have sex", 'I want to have sex', 'not in the mood for sex', 'slept well', 'low sex drive']) assert.deepEqual(await frei(t, 'Sex | sex | - | - | sex'), [], t);
  // Übersehene Uhrzeiten und der weitergeltende Tag
  assert.deepEqual(await frei('yesterday at 8 breakfast at 9 desserts and at 10 pm I want to sleep', '-'), [{ kind: 'essen', teile: [], wann: 'yesterday at 8' }, { kind: 'offen', worte: 'desserts and', wann: 'yesterday at 9' }]);
  // Antwort des echten Modells auf einen erfundenen Text: "really bad" heißt stark
  assert.deepEqual((await frei("Yesterday at 8 pm I had pizza and a beer, an hour later I got really bad stomach cramps and took two buscopan. Today I'm feeling pretty good.", 'Food | Pizza, Beer | - | yesterday at 8 pm | had pizza and a beer\nBody | Cramps | really bad | an hour later | bad stomach cramps\nMedicine | Buscopan | 2 | an hour later | took two buscopan\nMood | Good | - | today | feeling pretty good')).map(x => [x.name || x.teile?.join() || x.level, x.level, x.dose, x.wann, x.nach]), [
    ['Pizza,Beer', undefined, undefined, 'yesterday at 8 pm', undefined], ['Krämpfe', 3, undefined, 'yesterday at 8 pm', 60], ['Buscopan', undefined, '2', 'yesterday at 8 pm', 60], [4, 4, undefined, 'today', undefined]]);
  assert.deepEqual(await frei('I ate that', '-'), [{ kind: 'essen', teile: [] }]);

  sagt('Pasta\nPesto\nEier'); assert.deepEqual((await frag('/mahlzeit', { text: 'pasta with pesto' })).o, { teile: ['Pasta', 'Pesto'] }); assert.match(system, /^You split/);
  sagt('1: Take a break today.\n2: Take a painkiller.\n3: Try a supplement.'); assert.deepEqual((await frag('/empfehlungen', { zeilen: ['Anger: on 3 days', 'Cramps: on 2 days', 'Sad: on 2 days'] })).o, { tipps: [{ zu: 0, text: 'Take a break today.' }] });

  const echt = globalThis.fetch; let form;
  try {
    env.MISTRAL_KEY = 'geheim'; await ruf('PUT /doc', { path: 'meta/ki', teil: { ton: true } }, { s });
    globalThis.fetch = async (_, o) => { form = o.body; return Response.json({ text: 'Thank you.' }); };
    assert.equal((await frag('/ton', { ton: WAV })).o.text, ''); assert.equal(form.get('language'), 'en'); assert.ok(form.getAll('context_bias').includes('Headache'));
  } finally { globalThis.fetch = echt; delete env.MISTRAL_KEY; }
});
test('Passkeys: Der Server nennt nur die eigenen, damit ein Gerät keinen zweiten anlegt', async () => {
  person('pk1', 'P', 'PPPP'); person('pk2', 'Q', 'QQQQ');
  const s = await rein('pk1'), fremd = await rein('pk2'), neu = env.DB.roh.prepare('INSERT INTO passkeys VALUES(?,?,?,?)');
  neu.run('eigener', 'pk1', 'x', -7); neu.run('fremder', 'pk2', 'x', -7);
  assert.deepEqual((await ruf('POST /passkey/start', {}, { s })).o.ids, ['eigener']);
  assert.deepEqual((await ruf('POST /passkey/start', {}, { s: fremd })).o.ids, ['fremder']);
  assert.equal((await ruf('POST /passkey/start')).st, 401);
});
test('Eine abgebrochene erste Anfrage hält die nächsten nicht auf, danach werden die Tabellen nicht nochmal angelegt', async () => {
  const db = d1(), batch = db.batch.bind(db); let n = 0;
  db.batch = l => ++n === 1 ? new Promise(() => {}) : batch(l);
  const hol = () => worker.fetch(new Request(O + '/api/all', { headers: { origin: O } }), { ...env, DB: db });
  hol();
  let uhr; const zweite = await Promise.race([hol(), new Promise(ok => { uhr = setTimeout(ok, 1000, { status: 'hängt' }); })]); clearTimeout(uhr);
  assert.equal(zweite.status, 401);
  const danach = n; assert.equal((await hol()).status, 401); assert.equal(n, danach);
});
