import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'zyklus', 'rueckblick', 'daten', 'muster']) await import(`../public/${f}.js`);
const { DATEN: D, Zyklus: Z, Rueckblick, Muster } = globalThis, js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const abend = 'Was war gut?\nWas war schwer?', arzt = 'Beschwerden seit:';

test('Eine Vorlage füllt die leere Notiz, geschrieben wird hinter ihrer ersten Zeile weiter', () => {
  assert.deepEqual(D.mitVorlage('', abend, [abend, arzt]), { text: abend, stelle: 'Was war gut?'.length });
  assert.deepEqual(D.mitVorlage(' \n', arzt, [arzt]), { text: arzt, stelle: arzt.length });
});
test('Geschriebenes bleibt stehen, nur eine unberührte Vorlage wird ersetzt', () => {
  assert.equal(D.mitVorlage(abend, arzt, [abend, arzt]).text, arzt);
  const { text, stelle } = D.mitVorlage('Müde heute. ', abend, [abend]);
  assert.equal(text, 'Müde heute.\n\n' + abend); assert.equal(text.slice(0, stelle), 'Müde heute.\n\nWas war gut?');
  assert.ok(D.mitVorlage(abend + ' Der See', arzt, [abend, arzt]).text.startsWith(abend + ' Der See\n\n'));
});

// Zählt nach, was aus einem Entwurf wird, mit den echten Zeilen aus app.js
const zeile = name => js.match(new RegExp(`^const ${name} = .*$`, 'm'))[0];
const zaehle = new Function('B', 'gewaehlt', 'ereignisse', ['freiDa', 'andere', 'notizAllein', 'zeilen', 'anzahl', 'nurHaken'].map(zeile).join('\n') + '\nreturn { allein: notizAllein(), anzahl: anzahl(), haken: nurHaken() };');
const entwurf = (B, sym = 0, dazu = 0) => zaehle(B, () => Array(sym).fill(0), () => Array(dazu).fill(0));
test('Eine Notiz geht auch ohne anderen Eintrag, bei genau einem steht sie dabei, bei mehreren nur einmal', () => {
  assert.deepEqual(entwurf({ note: 'x' }), { allein: true, anzahl: 1, haken: false });
  assert.deepEqual(entwurf({ note: 'x', stim: 4 }), { allein: false, anzahl: 1, haken: false });
  assert.deepEqual(entwurf({ note: 'x', stim: 4 }, 1, 1), { allein: true, anzahl: 4, haken: false });
  assert.deepEqual(entwurf({ note: 'x', periode: 'start' }), { allein: true, anzahl: 2, haken: false });
  assert.deepEqual(entwurf({ note: '  ' }), { allein: false, anzahl: 0, haken: false });
});
test('Beim Abhaken einer Erinnerung bleibt die Notiz beim Haken', () => assert.deepEqual(entwurf({ note: 'x', mahn: { haken: true } }), { allein: false, anzahl: 0, haken: true }));

test('Notizen zählen weder im Rückblick noch bei den Zusammenhängen und gehen nicht an die KI', () => {
  const heute = '2026-12-26', am = (n, x) => ({ t: Z.plus(heute, -n) + 'T12:00:00', ...x }), s = n => am(n, { kind: 'symptom', name: 'Müdigkeit', side: 'k', level: 2 }), notiz = n => am(n, { kind: 'notiz', note: 'geheim' });
  const ohne = [s(2), s(3), s(4)], mit = [...ohne, notiz(0), notiz(1), notiz(5)], r = l => Rueckblick(l, {}, heute, 'woche', D.stimmen.map(x => x[0]));
  assert.deepEqual(r(mit), r(ohne)); assert.ok(!JSON.stringify(r(mit)).includes('geheim'));
  const lang = Array.from({ length: 40 }, (_, n) => n % 2 ? [s(n), am(n, { kind: 'stimmung', level: 2 })] : [am(n, { kind: 'stimmung', level: 4 })]).flat();
  assert.deepEqual(Muster([...lang, ...Array.from({ length: 60 }, (_, n) => notiz(n))], heute), Muster(lang, heute));
});
test('Jede Vorlage hat ein eigenes Dokument, das der Server annimmt', () => {
  assert.match('meta/vorlage-' + Date.now().toString(36) + 'abcd', /^(log|meta)\/[\w-]{1,60}$/);
  assert.match(js, /db\.setze\('meta\/' \+ \(V\.id \|\| 'vorlage-' \+ neueId\(\)\)/);
});
test('Die leere Notiz ist nur ein kleiner Knopf, damit im Blatt nichts wie ein zweites Textfeld aussieht. Geschriebenes steht da', () => {
  const bau = new Function('B', 'T', 'E', 'icon', 'kopfOhr', 'notizFeld', js.match(/^const notiz = [\s\S]*?;$/m)[0] + ' return notiz();'), zeig = B => bau(B, s => s[0], x => x, () => '', () => '', () => '[Feld]');
  assert.equal(zeig({ kind: 'symptom', note: ' ' }), '', 'auf der Startseite steht dafür die Kachel'); assert.match(js, /<div class="kacheln">[^\n]*<button type="button" data-art="notiz"/);
  for (const kind of ['essen', 'med']) assert.match(zeig({ kind, note: ' ' }), /^<button type="button" class="c nneu" data-art="notiz">\+ Notiz<\/button>$/);
  assert.match(zeig({ kind: 'symptom', note: 'Langer Tag' }), /class="card nkarte" data-art="notiz"><span>Langer Tag<\/span>/);
  assert.match(zeig({ kind: 'symptom', id: 'x', note: '' }), /\[Feld\]/, 'beim Bearbeiten steht das Feld gleich da'); assert.equal(zeig({ kind: 'notiz', note: '' }), '');
});
