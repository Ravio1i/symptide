// Kündigen (§ 312k BGB) und widerrufen (§ 356a BGB), eine eigene Seite ohne Anmeldung.
// Die Antwort des Servers ist immer gleich, was aus der Erklärung wird, steht in der Mail (src/premium.js)
(() => {
  const main = document.querySelector('main'), E = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), suche = new URLSearchParams(location.search);
  // Die App merkt sich die Adresse der Bestellung auf dem Gerät (store.js). Wer woanders kündigt, tippt sie ein
  let gemerkt = ''; try { gemerkt = String(JSON.parse(localStorage.getItem('tide-kaufmail')) || ''); } catch (_) {}
  const X = { art: suche.get('art') === 'widerruf' ? 'widerruf' : 'ordentlich', nummer: suche.get('nr') || '', name: '', email: gemerkt, zum: '', grund: '' };
  const feld = (n, text, mehr = '', cap = '') => `<div class="gr"><label class="lab" for="${n}">${text}</label><input id="${n}" name="${n}" class="card feld" value="${E(X[n])}" ${mehr}>${cap && `<p class="cap">${cap}</p>`}</div>`;
  const sprachen = () => `<div class="seg sprache" role="group" aria-label="${T`Sprache`}">${[['de', 'Deutsch'], ['en', 'English']].map(([k, n]) => `<button type="button" data-sprache="${k}" lang="${k}" aria-pressed="${Sprachen.ist() === k}"${Sprachen.ist() === k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>`;
  const ARTEN = () => ({ ordentlich: T`Ordentliche Kündigung`, wichtig: T`Kündigung aus wichtigem Grund`, widerruf: T`Widerruf` });
  function male() {
    const w = X.art === 'widerruf';
    document.title = w ? T`Vertrag widerrufen` : T`Verträge hier kündigen`;
    main.innerHTML = `<h1 class="h1" tabindex="-1">${w ? T`Vertrag widerrufen` : T`Verträge hier kündigen`}</h1>
    <p class="body">${w ? T`Symptide Premium kannst du 14 Tage lang ohne Grund widerrufen. Du bekommst den vollen Betrag zurück, und Premium endet sofort.` : T`Symptide Premium endet dann mit dem bezahlten Zeitraum, bis dahin bleibt es an.`}</p>
    <form novalidate>${w ? '' : `<div class="gr"><label class="lab" for="art">${T`Art der Kündigung`}</label><select id="art" name="art" class="card feld">${['ordentlich', 'wichtig'].map(a => `<option value="${a}"${X.art === a ? ' selected' : ''}>${ARTEN()[a]}</option>`).join('')}</select></div>`}
    ${X.art === 'wichtig' ? `<div class="gr"><label class="lab" for="grund">${T`Grund`}</label><textarea id="grund" name="grund" class="card feld" maxlength="1000">${E(X.grund)}</textarea><p class="cap">${T`Schreib hier bitte nichts über deine Gesundheit.`}</p></div>` : ''}
    ${feld('name', T`Name`, 'autocomplete="name" maxlength="100"')}
    ${feld('nummer', T`Vertragsnummer`, 'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"', T`Steht in der Bestätigung und in der App unter Premium. Ohne Nummer suchen wir den Vertrag über deine E-Mail-Adresse.`)}
    ${feld('email', T`E-Mail-Adresse`, 'type="email" autocomplete="email" autocapitalize="none" spellcheck="false" required', T`Am besten die von der Bestellung. Dorthin geht die Bestätigung.`)}
    ${X.art === 'ordentlich' ? feld('zum', T`Kündigen zum`, 'type="date"', T`Leer heißt: so früh wie möglich.`) : ''}
    <p class="cap err" role="alert"></p><button class="btn">${w ? T`Widerruf bestätigen` : T`Jetzt kündigen`}</button></form>
    <p class="cap recht"><a href="/kuendigen${w ? '' : '?art=widerruf'}">${w ? T`Verträge hier kündigen` : T`Vertrag widerrufen`}</a> · <a href="/">${T`Zur App`}</a></p>${sprachen()}`;
  }
  const FEHLER = e => ({ adresse: T`Das ist keine E-Mail-Adresse.`, 'zu oft': T`Zu viele Versuche. Probier es später nochmal.` })[e] || T`Das hat nicht geklappt. Versuch es gleich nochmal oder schreib uns, die Adresse steht im Impressum.`;
  async function sende(knopf) {
    knopf.disabled = true; const err = main.querySelector('.err'); err.textContent = '';
    try {
      const r = await fetch('/api/kuendigen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...X, sprache: Sprachen.ist() }), signal: AbortSignal.timeout(25000) }), o = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(o.fehler); beleg(o);
    } catch (e) { err.textContent = e.name === 'Error' ? FEHLER(e.message) : T`Keine Verbindung.`; knopf.disabled = false; }
  }
  // Die Erklärung mit Datum und Uhrzeit zum Aufheben (§ 312k Abs. 3 BGB)
  function beleg({ eingang, mail }) {
    const zeit = new Date(eingang).toLocaleString(Sprachen.gebiet(), { dateStyle: 'long', timeStyle: 'medium' });
    const l = [[T`Eingegangen`, zeit], [T`Art der Erklärung`, ARTEN()[X.art]], [T`Vertrag`, 'Symptide Premium'], [T`Name`, X.name], [T`Vertragsnummer`, X.nummer], [T`E-Mail-Adresse`, X.email], [T`Kündigen zum`, X.art === 'ordentlich' && (X.zum || T`so früh wie möglich`)], [T`Grund`, X.art === 'wichtig' && X.grund]].filter(x => x[1]);
    const w = X.art === 'widerruf', titel = w ? T`Dein Widerruf ist da` : T`Deine Kündigung ist da`, datei = w ? 'symptide-widerruf.txt' : 'symptide-kuendigung.txt';
    // Kam die Mail nicht weg, ist die Datei der einzige Beleg und steht darum vorn
    const app = art => `<a class="${art}" href="/">${T`Zur App`}</a>`, sichern = art => `<button type="button" class="${art}" data-sichern>${T`Als Datei herunterladen`}</button>`;
    main.innerHTML = `<h1 class="h1" tabindex="-1">${titel}</h1><p class="body">${!mail ? T`Die Bestätigung per E-Mail ließ sich gerade nicht verschicken. Lade deine Erklärung darum als Datei herunter.`
      : w ? T`Du musst nichts mehr tun. Die Bestätigung ist unterwegs an ${E(X.email)}. Darin steht, wie es weitergeht.` : T`Du musst nichts mehr tun. Die Bestätigung ist unterwegs an ${E(X.email)}. Darin steht, wann dein Vertrag endet.`}</p>
    <h2 class="lab">${T`Das hast du geschickt`}</h2><div class="card infos beleg">${l.map(([a, b]) => `<div><span class="cap">${a}</span><span class="zeilen">${E(b)}</span></div>`).join('')}</div>
    <div class="unten">${mail ? app('btn') + sichern('btn2') : sichern('btn') + app('btn2')}<p class="cap recht" role="status"></p></div>`;
    main.querySelector('h1').focus();
    main.querySelector('[data-sichern]').onclick = () => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([[titel, '', ...l.map(x => x.join(': '))].join('\n') + '\n'], { type: 'text/plain' })), download: datei }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
      main.querySelector('[role=status]').textContent = T`Die Datei ${datei} liegt bei deinen Downloads.`;
    };
  }
  main.addEventListener('input', ev => { if (ev.target.name in X) X[ev.target.name] = ev.target.value.trim(); if (ev.target.name === 'art') { male(); main.querySelector('#art').focus(); } });
  main.addEventListener('submit', ev => { ev.preventDefault(); sende(ev.target.querySelector('.btn')); });
  main.addEventListener('click', ev => { const s = ev.target.closest('[data-sprache]')?.dataset.sprache; if (s) { Sprachen.setze(s); male(); main.querySelector(`[data-sprache=${s}]`).focus(); } });
  male();
})();
