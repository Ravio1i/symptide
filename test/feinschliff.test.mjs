import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['sprache', 'englisch', 'daten', 'zyklus']) await import(`../public/${f}.js`);
const { DATEN: D, Zyklus: Z } = globalThis;
const css = readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('Kalender: Pfeile gehen einen Tag und eine Woche, Kürzel des Browsers bleiben frei', () => {
  assert.deepEqual(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map(key => D.kalPfeil({ key })), [-1, 1, -7, 7]);
  for (const key of ['Enter', ' ', 'Tab', 'a']) assert.equal(D.kalPfeil({ key }), 0, key);
  for (const k of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) assert.equal(D.kalPfeil({ key: 'ArrowLeft', [k]: true }), 0, k);
});
test('Kalender: die Tabtaste hält am gewählten Tag, sonst heute, sonst am ersten', () => {
  const tage = ['2026-12-01', '2026-12-02', '2026-12-03'];
  assert.equal(D.kalHalt(tage, '2026-12-02', '2026-12-03'), '2026-12-02');
  assert.equal(D.kalHalt(tage, null, '2026-12-03'), '2026-12-03');
  assert.equal(D.kalHalt(tage, '2026-11-30', '2027-01-05'), '2026-12-01'); // Wahl aus einem anderen Monat
  assert.equal(D.kalHalt([], null, '2026-12-03'), null);
});
test('Kalender: ein Pfeil bleibt im Monat und überspringt keinen gesperrten Tag', () => {
  const tage = Array.from({ length: 29 }, (_, i) => Z.plus('2026-12-01', i)); // bis heute, der Rest ist gesperrt
  assert.equal(D.kalZiel(tage, '2026-12-10', 1, Z.plus), '2026-12-11');
  assert.equal(D.kalZiel(tage, '2026-12-10', -7, Z.plus), '2026-12-03');
  assert.equal(D.kalZiel(tage, '2026-12-01', -1, Z.plus), null); // davor liegt der November
  assert.equal(D.kalZiel(tage, '2026-12-29', 1, Z.plus), null); // morgen ist gesperrt
  assert.equal(D.kalZiel(tage, '2026-12-25', 7, Z.plus), null);
});
test('Kalender: die Tage sind ein einziger Halt, die App setzt ihn nach Zeichnen und Wahl', () => {
  assert.match(js, /data-ktag="\$\{t\}"[^\n]*tabindex="-1"/);
  assert.match(js, /b\.tabIndex = b\.dataset\.ktag === ziel \? 0 : -1/);
  assert.match(js, /\$\('\.kal'\)\.scrollTop = pos; kalHalt\(\);/);
  assert.match(js, /kalHalt\(t\); \$\('#ktag'\)\.innerHTML = tagKarte\(\);/);
});
test('Das Plus ruft nur, solange heute nichts eingetragen ist', () => {
  assert.doesNotMatch(css.match(/\.plus\{[^}]*\}/)[0], /animation/);
  assert.match(css, /\.plus\.ruft\{animation:pulse/);
  assert.match(js, /class="plus\$\{l\.some\(e => Z\.tag\(e\.t\) === heute\(\)\) \? '' : ' ruft'\}"/);
});
test('Die Meldung liegt oben, nie auf dem Plus', () => {
  const t = css.match(/#toast\{[^}]*\}/)[0];
  assert.match(t, /top:calc\(14px \+ env\(safe-area-inset-top\)\)/);
  assert.doesNotMatch(t, /bottom:/);
});
test('Kalender und Wissen haben dieselbe linke Kante wie der Kopf', () => {
  assert.match(css, /header\{padding:14px 24px/);
  assert.match(css, /\.kal\{[^}]*padding:0 24px/);
  assert.match(css, /\.wissen\{padding:4px 24px/);
  assert.doesNotMatch(css.match(/\.monat\{[^}]*\}/)[0], /margin/);
});
test('Kleine Knöpfe haben eine Trefferfläche von 44 px', () => {
  assert.match(css, /\.stift\.rund:after\{content:"";position:absolute;inset:-6px\}/); // 32 + 12
  assert.match(css, /#app>\.sprache button:after\{inset:-7px 0\}/); // 30 + 14
  assert.match(css, /\.tage button\{height:44px/);
});

test('Schrift: sechs Stufen in rem, nichts unter 13, Fließtext in Blättern 16', () => {
  const stufen = Object.fromEntries([...css.matchAll(/--(t\d):([\d.]+)rem/g)].map(m => [m[1], +m[2] * 16]));
  assert.deepEqual(stufen, { t1: 13, t2: 14, t3: 15, t4: 16, t5: 19, t6: 26 });
  // Außerhalb des Drucks steht keine feste Größe mehr, damit die Schrift mit der Einstellung des Browsers wächst
  const schirm = css.replace(/@media print\{[\s\S]*$/, '');
  assert.doesNotMatch(schirm, /font-size:\s*[\d.]+(px|pt)/);
  assert.doesNotMatch(schirm, /font:[^;}]*\d(px|pt)/);
  for (const m of schirm.matchAll(/font-size:([^;}]+)/g)) assert.match(m[1], /^var\(--t[1-6]\)$/, m[0]);
  assert.match(css, /dialog \.body,dialog p:not\(\[class\]\)\{font-size:var\(--t4\)\}/);
  // Eingabefelder bleiben bei 16, sonst zoomt iOS
  assert.match(css, /\.feld\{[^}]*font-size:var\(--t4\)/);
});

// Issue 90: Der Weg auf den Startbildschirm stand nur in den Einstellungen. Jetzt kommt er einmal nach dem ersten Eintrag
test('Startbildschirm: Karte erst mit einem Eintrag, nur mit einem Weg, nie neben einer anderen Karte und nie installiert', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const { einbauWeg, einbauZeigen } = new Function(js.match(/const EINBAU_ZU = .*\nconst einbauZeigen = .*\n/)[0] + 'return { einbauWeg, einbauZeigen };')();
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', android = 'Mozilla/5.0 (Linux; Android 15)';
  assert.equal(einbauWeg(true, android, 5), 'frage');
  assert.equal(einbauWeg(false, iphone, 5), 'iphone');
  assert.equal(einbauWeg(false, mac, 5), 'iphone', 'das iPad gibt sich als Mac aus');
  assert.equal(einbauWeg(false, mac, 0), '');
  assert.equal(einbauWeg(false, android, 5), '', 'ohne die Frage des Browsers gibt es nichts zu tun');
  assert.equal(einbauZeigen('iphone', false, false, 1, false), true);
  assert.equal(einbauZeigen('frage', false, false, 3, false), true);
  assert.equal(einbauZeigen('iphone', false, false, 0, false), false, 'nicht vor dem ersten Eintrag');
  assert.equal(einbauZeigen('iphone', false, true, 1, false), false, 'weggelegt bleibt weggelegt');
  assert.equal(einbauZeigen('iphone', true, false, 1, false), false, 'nicht in der installierten App');
  assert.equal(einbauZeigen('iphone', false, false, 1, true), false, 'nicht neben einer anderen Karte');
  assert.equal(einbauZeigen('', false, false, 1, false), false, 'kein Weg, keine Karte');
  // Sie steht nach den anderen Karten und weiß von ihnen. Ohne Speicher gilt sie als weggelegt
  assert.ok(js.includes('${rueckKarte()}${musterKarte()}${mahnStand = mahnInnen()}${einbauKarte(!!(rueckAngebot() || musterOffen() || mahnStand))}'));
  assert.match(js, /einbauZu = \(\) => \{ try \{ return !!localStorage\.getItem\(EINBAU_ZU\); \} catch \(_\) \{ return true; \} \}/);
  // Beide Knöpfe legen sie für immer weg, die Frage des Browsers kommt nur nach einem Tipp
  assert.ok(js.includes("else if ('einbauan' in d || 'einbauweg' in d) { merkeEinbau(); if ('einbauan' in d && einbau) { einbau.prompt(); einbau = null; } zeitstrahl();"));
  assert.equal(js.match(/einbau\.prompt\(\)/g).length, 2, 'in der Karte und in den Einstellungen');
  assert.match(js, /addEventListener\('appinstalled', \(\) => \{ einbau = null; \}\);/);
  // Gemerkt wird nur auf dem Gerät, und die Datenschutzerklärung sagt es in beiden Sprachen
  assert.match(readFileSync(new URL('../website/datenschutz/index.html', import.meta.url), 'utf8'), /ob du den Hinweis zum Startbildschirm weggelegt hast, sobald die App ihn zeigt/);
  assert.match(readFileSync(new URL('../website/en/privacy/index.html', import.meta.url), 'utf8'), /whether you have dismissed the hint about the home screen, once the app shows it/);
  const m = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(m.shortcuts.length >= 1 && m.shortcuts.length <= 3); assert.equal(m.shortcuts[0].url, '/#eintragen');
});

// Issue 67: „mittracken“ war das einzige halbe englische Wort der App, und der Drift-Knopf war ohne Wort nicht zu erraten.
// Seit Suche daneben steht, zeigen beide nur ihr Zeichen und den Namen bei langem Druck (Wunsch des Inhabers)
test('Der Zyklus wird dazugenommen, Drift und Suche zeigen ihren Namen bei langem Druck', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), en = readFileSync(new URL('../public/englisch.js', import.meta.url), 'utf8');
  for (const t of [js, en]) assert.doesNotMatch(t, /mittrack/);
  assert.match(js, /T`Möchtest du deinen Zyklus dazunehmen\?`/); assert.match(js, /T`Zyklus wieder herausnehmen`/);
  // Vorgelesen wird der Name immer, zu sehen ist er bei langem Druck, mit der Maus und mit der Tastatur
  assert.match(js, /id="fahrtein" data-fahrt aria-label="\$\{T`Drift: durch deine Vergangenheit fahren`\}">\$\{icon\('fahrt'\)\}<span aria-hidden="true">Drift<\/span><\/button>/);
  assert.match(js, /id="lupein" data-lupe aria-label="\$\{T`Suche`\}">\$\{icon\('lupe'\)\}<span aria-hidden="true">\$\{T`Suche`\}<\/span><\/button>/);
  for (const id of ['fahrtein', 'lupein']) assert.match(css, new RegExp(`#${id}\\{[^}]*min-width:44px;height:44px;[^}]*display:flex;[^}]*font-size:var\\(--t1\\)`));
  assert.match(css, /:is\(#lupein,#fahrtein\) span\{max-width:0;[^}]*opacity:0/); assert.match(css, /:is\(\.mitwort,:focus-visible\) span\{max-width:120px;[^}]*opacity:1/);
  assert.match(js, /k\.classList\.add\('mitwort'\)/); assert.match(js, /#nachfrage,#fahrtein,#lupein'\)\) \{ lief = false; return/); // Loslassen nach langem Druck öffnet nichts
});

// „Ja, mit Zyklus“ am Anfang tat nichts mehr: Das Ja der Rückfrage hieß auch data-ja und stand in der Kette davor
test('Kein Knopf wird in der Kette der Klicks von einem gleichnamigen davor abgefangen', () => {
  const von = js.indexOf("addEventListener('click', async ev => {"), kette = js.slice(von, js.indexOf('\n});', von));
  assert.ok(kette.includes("else if ('ja' in d) { merkePeriode(")); assert.ok(kette.includes("else if ('frageja' in d) { nachfrage.close(); jaTun(); }"));
  const namen = [...kette.matchAll(/^\s*(?:else )?if \('([a-zA-Z]+)' in d\)/gm)].map(m => m[1]);
  assert.ok(namen.length > 20); assert.deepEqual(namen.filter((n, i) => namen.indexOf(n) !== i), []);
  assert.match(js, /data-ja data-pok disabled>\$\{T`Ja, mit Zyklus`\}/); assert.equal(js.split('data-frageja>').length, 3);
});

// Issue 65: Bei 320 px stand oben „Lutealphase · T…“, die Zahl des Tages war abgeschnitten
test('Im Phasen-Chip bleibt der Tag ganz, bei schmalem Bildschirm steht der kurze Name der Phase', () => {
  const teile = new Function(js.match(/const chipTeile = [^\n]*/)[0] + ' return chipTeile;')();
  assert.deepEqual(teile('Lutealphase · Tag 24'), ['Lutealphase', ' · Tag 24']);
  assert.deepEqual(teile('12. Woche · 2. Drittel · x'), ['12. Woche · 2. Drittel', ' · x']);
  assert.deepEqual(teile('Zyklus'), ['Zyklus']);
  assert.equal(teile('Luteal · Tag 3').join(''), 'Luteal · Tag 3', 'zusammen steht derselbe Text da, kopfzeile() vergleicht ihn');
  assert.ok(js.includes("chipTeile(art).map(x => `<span>${x}</span>`).join('')"));
  assert.ok(js.includes('D.phasen[p.art][kopf.length > 10 || innerWidth < 360 ? 3 : 2]'));
  assert.ok(css.includes('#phase .tag span{overflow:hidden;text-overflow:ellipsis}#phase .tag{gap:0}#phase .tag span+span{flex:none;white-space:pre}'));
});

// Issue 65: Ab 521 px läuft der Strom unten aus. „Jetzt · Uhrzeit“ stand genau in diesem Auslauf, im Querformat am Handy war es kaum zu lesen
test('Auf breiten Bildschirmen steht „Jetzt“ über dem Auslauf des Stroms', () => {
  assert.ok(css.includes('@media (min-width:521px){#strahl{--unten:transparent}#fluss{padding-bottom:26px}'));
  assert.match(css, /#000 calc\(100% - 16px\),var\(--unten\)\)/, 'der Auslauf ist 16 px hoch, der Abstand darunter muss größer sein');
});

// Issue 65: Die Wellenlinie für „Ok“ las sich bei 20 px bedrückt. Eine gerade Linie ist in jeder Größe neutral
test('Das Gesicht für „Ok“ hat einen geraden Mund, die anderen vier bleiben', () => {
  const mund = new Function(js.match(/const MUND = \[[^\n]*\];/)[0] + ' return MUND;')();
  assert.equal(mund.length, 5); assert.equal(mund[2], 'M14 25.500h12');
  assert.ok(mund[1].includes('c3.500-4.600') && mund[3].includes('c3.700 4.800'), 'Schlecht und Gut behalten ihre Bögen');
  assert.equal(new Set(mund).size, 5);
});

test('Im Kalender ist die Phase das Muster der Linie, die Farbe gehört der Stimmung, die Legende zeigt beides', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../public/app.css', import.meta.url), 'utf8');
  const js = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const { DATEN } = await import('../public/daten.js').then(() => globalThis);
  // Keine Linie unter der Woche und im Rückblick trägt noch eine Phasenfarbe
  for (const art of ['m', 'v', 'f', 'o', 'l']) {
    const regel = css.match(new RegExp(`\\.woche \\.${art}:after\\{([^}]*)\\}`))[1];
    assert.match(regel, /var\(--zl\)/);
    for (const [, akzent] of Object.values(DATEN.phasen)) assert.ok(!regel.toUpperCase().includes(akzent));
  }
  for (const art of ['m', 'f', 'o', 'l']) assert.match(css.match(new RegExp(`\\.zlinie \\.${art}\\{([^}]*)\\}`))[1], /var\(--zl\)/);
  // Vier Phasen, vier verschiedene Muster
  const muster = ['m', 'f', 'o', 'l'].map(a => css.match(new RegExp(`\\.woche \\.${a}:after\\{([^}]*)\\}`))[1].replace(/bottom:[^;]*;?/, ''));
  assert.equal(new Set(muster).size, 4);
  // Die Legende: Linien für die Phasen, Punkte in den Farben der Stimmung, so wie in daten.js
  assert.match(js, /const legende = \(arten, krank\) => [^\n]*farben\(arten, 1\)[^\n]*launen\(\)/);
  assert.equal(js.match(/\$\{legende\(/g).length, 2);
  DATEN.stimmen.forEach(([, f], i) => assert.ok(css.includes(`.lg .g${i + 1}{background:var(--g${i + 1})}`) && css.includes(`--g${i + 1}:${f};`)));
  for (const art of ['m', 'f', 'o', 'l']) assert.match(css, new RegExp(`\\.lg\\.zl \\.${art}\\{[^}]*var\\(--zl\\)`));
  // Kein style-Attribut: die Seite erlaubt nur Stile aus der Datei
  assert.ok(!/const launen[^\n]*style=/.test(js));
});

test('Ende der Testphase: je eine Karte zwei Tage vorher und danach, weggetippt für immer und nie nach einem bezahlten Premium', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), TAG = 864e5, jetzt = Date.now();
  const phase = new Function(js.match(/const testPhase = .*/)[0] + ' return testPhase;')(), test = tage => ({ stufe: 'test', bis: jetzt + tage * TAG }), basis = tage => ({ stufe: 'basis', bis: jetzt - tage * TAG });
  for (const [k, gesehen, soll] of [[null, null, ''], [{ stufe: 'test' }, null, ''], [{ stufe: 'voll' }, null, ''], [test(3), null, ''], [test(2), null, 'bald'], [test(1), { bald: true }, ''], [basis(0), { bald: true }, 'ende'], [basis(13), null, 'ende'], [basis(1), { ende: true }, ''], [basis(15), null, '']])
    assert.equal(phase(k, gesehen, jetzt), soll, JSON.stringify([k, gesehen]));
  // Nie neben einer anderen Karte, und der Tipp des Tages wartet
  assert.match(js, /const testJetzt = \(\) => rueckAngebot\(\) \|\| musterOffen\(\) \|\| mahnInnen\(\) \|\| einbauKarte\(false\) \|\| Krank\.laeuft\(krankAlle\(\), heute\(\)\)\.some\(s => !krIstZu\(s\)\) \? ''/); assert.match(js, /tippStand = x\?\.id; return x && !testJetzt\(\) \?/);
  assert.match(js, /db\.ergaenze\('meta\/ki', \{ testkarte: \{ \[d\.testan \|\| d\.testweg\]: true \} \}\)/);
});
test('Ist das Erzählen für heute verbraucht, führt ein Knopf zu Premium und der Text bleibt als Entwurf', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), f = js.match(/function premiumMitEntwurf\(\) \{[\s\S]*?\n}/)[0];
  const lauf = b => new Function('B', `let entwurf = null, grund; const davor = () => Object.assign(B.davor, { wort: B.text }), neuerB = () => ({ kind: 'symptom' }), hatInhalt = () => !!B.wort, premiumBlatt = g => { grund = g; }; ${f} premiumMitEntwurf(); return [grund, entwurf?.b.wort ?? null, entwurf?.b.wstand ?? null, ...(entwurf?.b.zeitFest ? [entwurf.b.t] : [])];`)(b);
  assert.deepEqual(lauf({ kind: 'frei', text: 'Kopfweh' }), ['erzaehlen', 'Kopfweh', '']); assert.deepEqual(lauf({ kind: 'frei', text: 'Kopfweh', davor: { kind: 'symptom' } }), ['erzaehlen', 'Kopfweh', '']);
  assert.deepEqual(lauf({ kind: 'symptom', wort: 'Kopfweh', wstand: 'grenze' }), ['erzaehlen', 'Kopfweh', '']); assert.deepEqual(lauf({ kind: 'frei', text: ' ' }), ['erzaehlen', null, null]);
  assert.deepEqual(lauf({ kind: 'frei', text: 'Kopfweh', t: 'gestern', zeitFest: true }), ['erzaehlen', 'Kopfweh', '', 'gestern'], 'eine selbst gewählte Zeit bleibt');
});
