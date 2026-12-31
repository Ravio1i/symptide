import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { angaben, fertig, GRENZEN, PREISE } from '../deploy/webseite.mjs';
import { STANDARD } from '../src/premium.js';

const wurzel = join(import.meta.dirname, '..'), ordner = join(wurzel, 'website');
const lies = (...n) => readFileSync(join(...n), 'utf8');
const seiten = readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.html'));
const TEST = 'Test Person\nTestweg 1\n12345 Teststadt\ntest@example.com\n';
const kopie = () => { const z = mkdtempSync(join(tmpdir(), 'webseite-')); cpSync(ordner, z, { recursive: true }); return z; };

test('Im Repo stehen Name und Anschrift nur als Platzhalter', () => {
  for (const n of ['impressum/index.html', 'datenschutz/index.html', 'en/legal-notice/index.html', 'en/privacy/index.html'])
    for (const f of ['NAME', 'STRASSE', 'ORT', 'MAIL']) assert.ok(lies(ordner, n).includes(`{{${f}}}`), `${n}: ${f}`);
  for (const n of seiten) {
    assert.doesNotMatch(lies(ordner, n), /[\w.+-]+@[\w-]+\.\w/, `${n}: E-Mail-Adresse`);
    assert.doesNotMatch(lies(ordner, n), /\b\d{5} \p{Lu}/u, `${n}: Postleitzahl mit Ort`);
  }
});

test('Der Deploy setzt die Angaben ein, auch mit Sonderzeichen', () => {
  const z = kopie();
  fertig(z, '1.2.3', TEST.replace('Test Person', 'Test & <Person>'));
  for (const n of seiten) assert.doesNotMatch(lies(z, n), /\{\{/, n);
  assert.match(lies(z, 'impressum/index.html'), /Test &#38; &#60;Person&#62;<br>\s*Testweg 1<br>\s*12345 Teststadt<br>/);
  assert.match(lies(z, 'datenschutz/index.html'), /href="mailto:test@example\.com"/);
  assert.equal(JSON.parse(lies(z, 'version.json')).version, '1.2.3');
});

test('Oben läuft dasselbe Startbild wie in der App, in denselben Farben', async () => {
  const z = kopie(), seite = lies(ordner, 'seite.js');
  fertig(z, '1.2.3', TEST);
  assert.equal(lies(z, 'start.js'), lies(wurzel, 'public/start.js'));
  await import('../public/daten.js');
  const farben = [...lies(ordner, 'farben.js').matchAll(/#[0-9A-F]{6}/g)].map(x => x[0]);
  assert.deepEqual(farben, [...DATEN.stimmen.map(x => x[1]), ...Object.values(DATEN.phasen).flatMap(x => x.slice(0, 2))]);
  assert.doesNotMatch(seite + lies(ordner, 'farben.js'), /fetch\(|cookie|localStorage|sendBeacon|https?:/);
});

test('Der Regler geht durch dieselben Phasen und Namen wie die App', async () => {
  for (const n of ['daten', 'englisch', 'zyklus']) await import(`../public/${n}.js`);
  await import('../website/seite.js');
  const { TAGE, phase, rund, weiter } = Seite, start = '2026-12-01';
  assert.equal(TAGE, Zyklus.laenge({}));
  for (let t = 1; t <= TAGE; t++) assert.equal(phase(t), Zyklus.phase({ [start]: {} }, Zyklus.plus(start, t - 1)).art, `Tag ${t}`);
  assert.deepEqual([0, 1, 28, 29, -1].map(rund), [28, 1, 28, 1, 27]);
  // Jeder Druck auf eine Pfeiltaste führt in die nächste Phase, von jedem Tag aus und im Kreis
  const folge = ['m', 'f', 'o', 'l'];
  for (let t = 1; t <= TAGE; t++) for (const r of [1, -1]) assert.equal(phase(weiter(t, r)), folge[(folge.indexOf(phase(t)) + r + 4) % 4], `Tag ${t}, ${r}`);
  for (const [n, name] of [['index.html', x => x], ['en/index.html', x => ENGLISCH.texte[x]]]) {
    const t = lies(ordner, n), p = DATEN.phasen;
    for (const k of folge) assert.ok(t.includes(`data-${k}="${name(k === 'm' ? p.m[3] : p[k][2])}"`), `${n}: ${k}`);
  }
});

test('Jede Seite gibt es auf Deutsch und Englisch, gleich aufgebaut und miteinander verlinkt', () => {
  const paare = [['', 'en/'], ['impressum/', 'en/legal-notice/'], ['datenschutz/', 'en/privacy/'], ['preise/', 'en/prices/'], ['konto-loeschen/', 'en/delete-account/']];
  assert.deepEqual(seiten.toSorted(), paare.flat().map(p => p + 'index.html').toSorted());
  // Verglichen werden die Elemente in ihrer Reihenfolge und die Links nach draußen. So fällt auf, wenn ein Absatz nur in einer Sprache dazukommt
  const bau = t => [...t.matchAll(/<(\w+)|href="(https:\/\/(?!get\.sympti)[^"]+|mailto:[^"]+|\/los)"/g)].map(x => x[1] || x[2]);
  for (const [de, en] of paare) {
    const a = lies(ordner, de, 'index.html'), b = lies(ordner, en, 'index.html');
    assert.match(a, /<html lang="de">/); assert.match(b, /<html lang="en">/);
    assert.deepEqual(bau(b), bau(a), en);
    for (const [t, eigen] of [[a, de], [b, en]]) {
      assert.ok(t.includes(`rel="canonical" href="https://get.sympti.de/${eigen}"`));
      for (const [l, p] of [['de', de], ['en', en]]) assert.ok(t.includes(`rel="alternate" hreflang="${l}" href="https://get.sympti.de/${p}"`), `${eigen}: ${l}`);
    }
    const zu = (t, l) => new URL(t.match(new RegExp(`<a href="([^"]+)" lang="${l}"`))[1], `https://x/${t === a ? de : en}`).pathname;
    assert.equal(zu(a, 'en'), '/' + en); assert.equal(zu(b, 'de'), '/' + de);
  }
});

test('Die Absenderzeile führt auf jeder Seite zur Übersicht der Apps, nicht auf die Startseite von Trashures', () => {
  for (const n of seiten) {
    const t = lies(ordner, n), zeile = n.startsWith('en/') ? 'a project by' : 'ein Projekt von';
    assert.ok(t.includes(`Symptide, ${zeile} <a href="https://get.trashures.app/projekte/">Trashures</a></span>`), n);
    assert.equal(t.split('https://get.trashures.app').length, 2, `${n}: genau ein Link zu Trashures`);
  }
});

test('Die Webseite geht mit jedem Merge auf main online, nur unter sympti.de, dort prüft sie der Deploy', () => {
  const w = lies(wurzel, 'wrangler.website.jsonc');
  assert.match(w, /"workers_dev": false/); assert.doesNotMatch(w, /"env"|"workers_dev": true/);
  const schritt = lies(wurzel, '.github/workflows/_deploy.yml').split('- name: ').find(x => x.startsWith('Webseite deployen'));
  assert.match(schritt, /^ +if: env\.ZIEL == 'dev'$/m);
  assert.ok(schritt.includes('webseite-test.sh" https://get.sympti.de "$VERSION"'));
});

test('Ohne vollständige Angaben bricht der Deploy ab und verrät keinen Wert', () => {
  for (const roh of [undefined, '', 'Test Person\nTestweg 1\n12345 Teststadt']) assert.throws(() => angaben(roh), /vier oder fünf Zeilen/);
  const falsch = TEST.replace('12345 ', '');
  assert.throws(() => angaben(falsch), /Zeile 3/);
  const r = spawnSync(process.execPath, [join(wurzel, 'deploy/webseite.mjs'), '1.2.3', kopie()], { env: { ...process.env, IMPRESSUM: falsch }, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stdout + r.stderr, /Person|Testweg|Teststadt|example/);
});

test('Die App geht nur auf Prod, wenn die Webseite mindestens so neu ist, und ohne Impressum geht die Webseite nicht online', () => {
  const y = lies(wurzel, '.github/workflows/_deploy.yml');
  assert.match(y, /\[ "\$ZIEL" != dev \] \|\| \[ -n "\$IMPRESSUM" \] \|\| stop /);
  assert.match(lies(wurzel, '.github/workflows/deploy.yml'), /IMPRESSUM: \$\{\{ secrets\.IMPRESSUM \}\}/);
  const schritt = y.split('- name: ').find(x => x.startsWith('Webseite ist mindestens so neu'));
  assert.match(schritt, /^ +if: env\.ZIEL == 'prod'$/m); assert.ok(schritt.includes('webseite-stand.sh" https://get.sympti.de'));
  assert.ok(y.indexOf('- name: Webseite ist mindestens so neu') < y.indexOf('- name: Worker deployen'));

  // Mit einem kleinen Verlauf und einem erfundenen curl: gleich alt oder neuer geht, älter oder ohne Commit nicht
  const ort = mkdtempSync(join(tmpdir(), 'stand-')), git = (...a) => spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: ort, encoding: 'utf8' }).stdout.trim();
  git('init', '-q'); const commits = [1, 2, 3].map(n => { git('commit', '-q', '--allow-empty', '-m', `Stand ${n}`); return git('rev-parse', '--short=7', 'HEAD'); });
  git('checkout', '-q', commits[1]);
  writeFileSync(join(ort, 'curl'), '#!/bin/sh\necho "{\\"version\\":\\"$STAND\\"}"\n', { mode: 0o755 });
  const geht = STAND => spawnSync('bash', [join(wurzel, 'deploy/webseite-stand.sh'), 'https://example.com'], { cwd: ort, env: { ...process.env, PATH: `${ort}:${process.env.PATH}`, STAND } }).status === 0;
  assert.deepEqual([`0.1.0-dev+${commits[1]}`, `0.1.0-dev+${commits[2]}`, `0.1.0-dev+${commits[0]}`, '0.1.0'].map(geht), [true, true, false, false]);
});

test('Die Zählung speichert nichts, woran man jemanden erkennt', async () => {
  const { default: worker } = await import('../src/webseite.js');
  const punkte = [], env = {
    BESUCHE: { writeDataPoint: p => punkte.push(p) },
    ASSETS: { fetch: async r => new URL(r.url).pathname === '/fehlt' ? new Response('', { status: 404 }) : new Response('<h1>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) },
  };
  const ruf = (pfad, kopf = {}, e = env) => worker.fetch(Object.assign(new Request('https://get.sympti.de' + pfad, { headers: { 'User-Agent': 'Mozilla/5.0 (Test)', 'CF-Connecting-IP': '192.0.2.7', Cookie: 'a=geheim', ...kopf } }), { cf: { country: 'DE', city: 'Teststadt' } }), e);
  await ruf('/?src=Instagram&q=geheim', { Referer: 'https://www.example.com/forum/geheim?q=geheim' });
  assert.deepEqual(punkte.pop(), { indexes: ['seite'], blobs: ['seite', '/', 'example.com', 'instagram', 'DE', 'mensch'], doubles: [1] });
  await ruf('/datenschutz/?src=geheim%20test', { Referer: 'https://get.sympti.de/', 'User-Agent': 'Googlebot/2.1' });
  assert.deepEqual(punkte.pop().blobs, ['seite', '/datenschutz/', '', '', 'DE', 'bot']);
  const los = await ruf('/los');
  assert.equal(los.status, 302); assert.equal(los.headers.get('Location'), 'https://app.sympti.de/');
  assert.deepEqual(punkte.pop().blobs, ['app', '/los', '', '', 'DE', 'mensch']);
  assert.equal((await ruf('/fehlt')).status, 404); assert.equal(punkte.length, 0);
  assert.equal((await ruf('/', {}, { ASSETS: env.ASSETS })).status, 200, 'ohne Zählung läuft die Seite weiter');
});

test('Die Datenschutzerklärung nennt die Zählung, und nur die Webseite zählt', () => {
  assert.match(lies(ordner, 'datenschutz/index.html'), /<h3>Anonyme Zählung<\/h3>/);
  assert.match(lies(ordner, 'en/privacy/index.html'), /<h3>Anonymous count<\/h3>/);
  assert.match(lies(wurzel, 'wrangler.website.jsonc'), /analytics_engine_datasets/);
  assert.doesNotMatch(lies(wurzel, 'wrangler.jsonc'), /analytics_engine_datasets/);
});

test('Nur die eigenen Skripte, nichts von fremden Servern, keine Gedankenstriche, und jede Datei gibt es', () => {
  for (const n of seiten) {
    const t = lies(ordner, n);
    assert.doesNotMatch(t, /\sstyle="|\son\w+="/, n);
    const skripte = t.toLowerCase().split('<script').slice(1).map(x => x.split('\n')[0]);
    assert.deepEqual(skripte, ['index.html', 'en/index.html'].includes(n) ? ['farben', 'start', 'seite'].map(x => ` src="${n === 'index.html' ? '' : '../'}${x}.js" defer></script>`) : [], n);
    assert.doesNotMatch(t, /[–—]/, n);
    assert.doesNotMatch(t, /<(img|iframe|source|audio|video|embed)[^>]*src="(https?:)?\/\/|<link[^>]*rel="(stylesheet|preload|icon|apple-touch-icon)"[^>]*href="(https?:)?\/\//, n);
    for (const [, ziel] of t.matchAll(/(?:src|href)="([^"#:?{]+)"/g)) {
      const datei = join(ordner, n, '..', ziel);
      assert.ok(['start.js', '../start.js', '/los'].includes(ziel) || existsSync(ziel.endsWith('/') ? join(datei, 'index.html') : datei), `${n}: ${ziel}`);
    }
  }
  assert.doesNotMatch(lies(ordner, 'styles.css'), /@import|url\(["']?(https?:)?\/\//);
});

test('Zuerst kommt das Sprechen, und dort steht, was man dafür braucht', () => {
  for (const [n, bild, konto, ki] of [['index.html', 'sprechen.webp', /brauchst du ein Konto/, /an eine KI/], ['en/index.html', 'sprechen-en.webp', /need an account/, /to an AI/]]) {
    const erster = lies(ordner, n).split('<section ')[1];
    assert.ok(erster.includes(bild) && erster.includes('<blockquote>'), n); assert.match(erster, konto, n); assert.match(erster, ki, n);
    assert.ok(existsSync(join(ordner, 'assets', bild)), bild);
  }
});

test('Preisseite: dieselben Bedingungen und Preise wie in der App, mit Anbieter', async () => {
  const z = kopie(); fertig(z, '1.2.3', TEST + '+49 30 23125 000'); await import('../public/bedingungen.js');
  assert.deepEqual(GRENZEN, { alles: STANDARD.alles, ton: STANDARD.ton });
  for (const [n, en, preis] of [['preise', false, '2,99 € im Monat'], ['en/prices', true, '€24.99 once for 12 months']]) {
    const t = lies(z, n, 'index.html').replaceAll('&#34;', '"'); assert.ok(t.includes(`<dt>${preis}</dt>`));
    for (const [titel] of Bedingungen.text({ telefon: 'x' }, PREISE, en, GRENZEN)) assert.ok(t.includes(`<h3>${titel}</h3>`), titel);
    assert.match(t, /Test Person, Testweg 1, 12345 Teststadt, .*test@example\.com, (Telefon|phone): \+49 30 23125 000/); assert.doesNotMatch(t, /undefined|\{\{/);
    assert.match(t, en ? /You buy Premium in the app/ : /Premium kaufst du in der App/); assert.doesNotMatch(t, /not on sale yet|noch nicht kaufen/);
  }
});
test('Die Telefonnummer steht im Impressum, wenn es eine gibt, sonst fehlt nur ihre Zeile', () => {
  const mit = kopie(), ohne = kopie(); fertig(mit, '1.2.3', TEST + '+49 30 23125 000'); fertig(ohne, '1.2.3', TEST);
  for (const n of ['impressum', 'en/legal-notice']) { assert.match(lies(mit, n, 'index.html'), /<a href="tel:\+49 30 23125 000">/); assert.doesNotMatch(lies(ohne, n, 'index.html'), /tel:|Telefon|Phone|\{\{/); }
  assert.throws(() => angaben(TEST + 'keine Nummer'), /Zeile 5/);
});
test('Suche und Sternenhimmel: rechnet das Gerät, keine Ursache, und die Startseite nennt dieselben Preise wie die App', () => {
  const z = kopie(); fertig(z, '1.2.3', TEST);
  for (const [n, geraet, ursache, zyklus, preise] of [
    ['index.html', /auf deinem Gerät, ohne KI/, /Eine Linie heißt nicht, dass das eine vom anderen kommt/, /eine Schätzung und nicht zur Verhütung gedacht/, ['2,99 € im Monat', '24,99 €']],
    ['en/index.html', /on your device, without AI/, /A line does not mean that one comes from the other/, /an estimate that is not meant for contraception/, ['€2.99', '€24.99']],
  ]) {
    const t = lies(z, n), teil = k => t.split('<section class="tag ').find(x => x.startsWith(k));
    assert.match(teil('h6'), geraet, n); assert.match(teil('h7'), ursache, n); assert.match(teil('h8'), zyklus, n);
    for (const p of preise) assert.ok(t.includes(p), `${n}: ${p}`);
  }
});
