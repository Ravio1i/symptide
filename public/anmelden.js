// Das Formular zum Anmelden: an der Tür, als Ersatz hinter der Sperre des Privatmodus und zum Verbinden einer E-Mail-Adresse.
// Welche Wege es gibt, sagt der Server. Kennt er nur den Zugangscode, steht gleich dessen Feld da
window.Anmelden = (() => {
  const NAMEN = { google: 'Google', apple: 'Apple', email: 'E-Mail' }, E = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  let da = null;
  // Ohne Antwort bleibt der Zugangscode. Gemerkt wird nur, was wirklich vom Server kam
  const anbieter = async () => da ??= await Konto.anbieter().catch(() => null);
  // Was in ?login= steht, wenn Google oder Apple zurückschicken
  const meldung = grund => ({
    verbunden: T`Verbunden`, vergeben: T`Damit ist schon ein anderes Konto verbunden.`, 'schon-da': T`Davon ist schon eines verbunden. Trenne es erst.`,
    'kein-konto': T`Dazu gibt es noch kein Konto. Melde dich mit deinem Zugangscode an und verbinde den Weg in den Einstellungen.`, 'zu-oft': T`Zu viele Versuche. Probier es später nochmal.`, fehler: T`Die Anmeldung hat nicht geklappt.`,
  })[grund];
  const fehlerText = e => !e.status ? T`Keine Verbindung.` : ({
    code: T`Der Code stimmt nicht.`, adresse: T`Das ist keine E-Mail-Adresse.`, mail: T`Die Mail ließ sich gerade nicht verschicken. Versuch es gleich nochmal.`, passkey: T`Diesen Passkey kenne ich nicht. Nimm einen anderen Weg.`,
    'zu oft': T`Zu viele Versuche. Probier es später nochmal.`, 'kein konto': meldung('kein-konto'), vergeben: meldung('vergeben'), 'schon da': meldung('schon-da'), fremd: T`Das ist ein anderes Konto. Die Einträge auf diesem Gerät gehören zu deinem bisherigen.`,
  })[e.message] || meldung('fehler');

  // form: leeres <form>. fertig(code) läuft nach der Anmeldung, code ist der neue eigene Code nach einem Startcode.
  // knapp: für den Startscreen. Passkey groß, alle anderen Wege in einer Reihe, jedes Feld erst im nächsten Schritt
  // passkey: mit Passkey-Knopf. zurueck: was der Knopf Zurück im ersten Schritt tut. verbinden: nur E-Mail, für das angemeldete Konto
  async function zeige(form, { fertig, passkey = true, zurueck = null, verbinden = false, knapp = false, hinweis = '' }) {
    form.noValidate = true;
    let schritt = '', challenge = '', email = '';
    const w = await anbieter() || {}, nurCode = !verbinden && !w.google && !w.apple && !w.email;
    if (!form.isConnected) return;
    const fehler = t => { form.querySelector('.err').textContent = t; };
    const err = '<p class="cap err" role="alert"></p>', zu = `<button type="button" class="btn2" data-an="zurueck">${T`Zurück`}</button>`;
    const zugang = `<label class="lab" for="code">${T`Zugangscode`}</label><input id="code" class="card feld" autocomplete="off" autocapitalize="characters" spellcheck="false">`;
    const mitPasskey = passkey ? `<button type="button" class="btn2" data-an="passkey">${T`Mit Passkey anmelden`}</button>` : '';
    const adresse = () => `<label class="lab" for="email">${T`E-Mail-Adresse`}</label><input id="email" class="card feld" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${E(email)}">`;
    const wege = () => ['google', 'apple', 'email'].filter(n => w[n]).map(n => [n, T(NAMEN[n]), n === 'email' ? T`Mit E-Mail anmelden` : T`Mit ${NAMEN[n]} anmelden`]).concat([['zugang', T`Code`, T`Mit Zugangscode anmelden`]]);
    const INNEN = {
      tuer: () => `<button type="button" class="btn" data-an="passkey">${T`Mit Passkey anmelden`}</button>${err}${nurCode ? `<button type="button" class="btn2" data-an="zugang">${T`Mit Zugangscode anmelden`}</button>` : `<div class="wege">${wege().map(([n, kurz, lang]) => `<button type="button" class="c" data-an="${n}" aria-label="${lang}">${kurz}</button>`).join('')}</div>`}`,
      adresse: () => `${adresse()}${err}<button class="btn">${T`Code schicken`}</button>${zu}`,
      start: () => nurCode ? `${zugang}${err}<button class="btn">${T`Mit Code anmelden`}</button>${mitPasskey}${zurueck ? zu : ''}`
        : `${verbinden ? '' : ['google', 'apple'].filter(n => w[n]).map(n => `<button type="button" class="btn rand" data-an="${n}">${T`Mit ${NAMEN[n]} anmelden`}</button>`).join('')}${w.email ? adresse() : ''}${err}${w.email ? `<button class="btn">${T`Code schicken`}</button>` : ''}${verbinden ? '' : mitPasskey + `<button type="button" class="btn2" data-an="zugang">${T`Mit Zugangscode anmelden`}</button>`}${zurueck ? zu : ''}`,
      mail: () => `<p class="body">${T`Der Code ist unterwegs an ${E(email)}. Er gilt zehn Minuten.`}</p><label class="lab" for="mailcode">${T`Code aus der Mail`}</label><input id="mailcode" class="card feld" inputmode="numeric" autocomplete="one-time-code" maxlength="7">${err}<button class="btn">${verbinden ? T`Verbinden` : T`Anmelden`}</button>${zu}`,
      zugang: () => `${zugang}${err}<button class="btn">${T`Mit Code anmelden`}</button>${zu}`,
    };
    const geh = (s, fokus = true) => { schritt = s; form.innerHTML = INNEN[s](); if (fokus) form.querySelector('input,button')?.focus(); };
    const versuch = async f => {
      const l = [...form.querySelectorAll('button')]; l.forEach(b => { b.disabled = true; }); fehler('');
      try { await f(); } catch (e) { if (e.name !== 'NotAllowedError' && form.querySelector('.err')) fehler(fehlerText(e)); } finally { l.forEach(b => { b.disabled = false; }); }
    };
    const erster = knapp ? 'tuer' : 'start';
    form.onclick = ev => {
      const k = ev.target.closest('[data-an]'); if (!k) return;
      ev.stopPropagation(); const was = k.dataset.an;
      if (was === 'zugang') geh('zugang');
      else if (was === 'email') geh('adresse');
      else if (was === 'zurueck') { if (schritt === 'start') zurueck(); else geh(knapp && schritt === 'mail' ? 'adresse' : erster); }
      else if (was === 'passkey') versuch(async () => { await Konto.login(); await fertig(); });
      else location.href = `/api/auth/${was}/start`;
    };
    form.onsubmit = ev => {
      ev.preventDefault(); ev.stopPropagation(); const wert = form.querySelector('input')?.value.trim(); if (!wert) return;
      versuch(async () => {
        if (schritt === 'zugang' || nurCode) return fertig(await Konto.code(wert));
        if (schritt === 'start' || schritt === 'adresse') { email = wert; challenge = (await Konto.mailStart(wert, Sprachen.ist())).challenge; return geh('mail'); }
        await (verbinden ? Konto.mailVerbinden(challenge, wert) : Konto.mailLogin(challenge, wert)); await fertig();
      });
    };
    geh(erster, false); if (hinweis) fehler(hinweis);
  }
  return { zeige, anbieter, meldung, fehlerText, NAMEN };
})();
