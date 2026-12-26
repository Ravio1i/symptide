// Privatmodus: Die App liegt hinter dem Fingerabdruck, dem Gesicht oder der Bildschirmsperre dieses Geräts.
// Geprüft wird auf dem Gerät, darum geht das auch ohne Netz. Es ist ein Sichtschutz, die Kopie der Einträge wird nicht verschlüsselt.
// Das Schloss liegt über der App statt sie zu leeren, damit ein angefangener Eintrag die Pause übersteht
window.Schloss = (() => {
  const MERK = 'tide-schloss', GLEICH = 'tide-gleich', PAUSE = 6e4, wurzel = document.documentElement; // MERK auch in store.js
  const passkey = () => { try { return JSON.parse(localStorage.getItem(MERK)); } catch (_) { return null; } };
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const d = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'schloss' }));
  d.setAttribute('aria-labelledby', 'schlosstitel'); d.setAttribute('closedby', 'none');
  let zu = false, weg = 0, uhr = 0, fragt = false, gefragt = false, tun = {};
  const verdecke = an => wurzel.toggleAttribute('data-verdeckt', an);
  const farbe = document.querySelector('meta[name=theme-color]');

  const FINGER = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 7.500a8 8 0 0 1 13 0M4 13a8 8 0 0 1 16 0c0 2-.2 3.600-.7 5M7.200 18.500c.5-1.600.8-3.400.8-5.500a4 4 0 0 1 8 0c0 3-.4 5.500-1.300 7.700M12 13c0 3-.4 5.600-1.400 8"/></svg>';
  function zeige(mitCode) {
    d.innerHTML = `<img src="/icon-192.png" alt=""><h1 class="h1" id="schlosstitel" tabindex="-1">${T`Symptide ist gesperrt`}</h1>
    <form class="unten">${mitCode ? `<label class="lab" for="schlosscode">${T`Zugangscode`}</label><input id="schlosscode" class="card feld" autocomplete="off" autocapitalize="characters" spellcheck="false"><p class="cap">${T`Der Privatmodus geht dabei aus. Du kannst ihn danach neu einschalten.`}</p>` : ''}<p class="cap err" role="alert"></p>
    ${mitCode ? `<button class="btn">${T`Mit Code öffnen`}</button><button type="button" class="btn2" data-finger>${T`Zurück`}</button>` : `<button type="button" class="btn" data-auf>${FINGER}${T`Entsperren`}</button><button type="button" class="btn2" data-code>${T`Mit Zugangscode öffnen`}</button>`}</form>`;
    d.querySelector(mitCode ? 'input' : 'h1').focus();
  }
  const fehler = text => { const f = d.querySelector('.err'); if (f) f.textContent = text; };
  function sperre() {
    if (zu || !passkey()) return;
    zu = true; gefragt = false; verdecke(true); farbe.content = '#14113A';
    d.showModal(); zeige();
  }
  function oeffne() {
    if (!zu) return;
    zu = false; d.close(); d.innerHTML = ''; verdecke(false); tun.offen?.();
  }
  // Dieselbe Prüfung, mit der das Gerät einen Passkey freigibt. Die Antwort bleibt hier, der Server erfährt nichts
  async function pruefe(ids) {
    const c = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: 'required', allowCredentials: ids.map(id => ({ type: 'public-key', id: unb64(id) })) } });
    if (!ids.includes(c.id) || !(new Uint8Array(c.response.authenticatorData)[32] & 4)) throw new Error('schloss');
    return c.id;
  }
  async function frage(selbst) {
    if (fragt || !zu) return;
    fragt = gefragt = true; fehler('');
    try { await pruefe([passkey()]); oeffne(); }
    catch (_) { if (selbst) fehler(T`Das hat nicht geklappt. Versuch es nochmal oder nimm deinen Zugangscode.`); }
    finally { fragt = false; }
  }
  // Von selbst nur einmal je Sperre, sonst käme die Abfrage nach jedem Abbrechen wieder. Der Browser verlangt den Fokus
  const vonSelbst = () => { if (!zu || gefragt || document.hidden) return; if (document.hasFocus()) frage(); else addEventListener('focus', vonSelbst, { once: true }); };

  d.addEventListener('click', ev => {
    const k = ev.target.closest('button'); ev.stopPropagation(); if (!k) return;
    if ('auf' in k.dataset) frage(true); else if ('code' in k.dataset) zeige(true); else if ('finger' in k.dataset) zeige();
  });
  d.addEventListener('submit', async ev => {
    ev.preventDefault(); ev.stopPropagation(); const k = d.querySelector('.btn'), code = d.querySelector('#schlosscode')?.value; if (!code) return;
    k.disabled = true; fehler('');
    try { await tun.code(code); }
    catch (e) { fehler(e.status === 401 ? T`Der Code stimmt nicht.` : e.status === 429 ? T`Zu viele Versuche. Warte eine Minute.` : T`Keine Verbindung.`); }
    finally { k.disabled = false; }
  });
  // Die Zurück-Geste darf nicht an der Sperre vorbeiführen. Manche Browser schließen trotzdem, dann geht sie gleich wieder auf
  d.addEventListener('cancel', ev => ev.preventDefault());
  d.addEventListener('close', () => { if (zu) d.showModal(); });
  // Im Hintergrund ist sofort alles verdeckt, gesperrt wird nach einer Minute. Die Uhrzeit zählt mit, falls das Gerät den Wecker anhält
  document.addEventListener('visibilitychange', () => {
    clearTimeout(uhr);
    if (document.hidden) { if (!passkey()) return; weg = Date.now(); verdecke(true); uhr = setTimeout(sperre, PAUSE); return; }
    if (weg && Math.abs(Date.now() - weg) >= PAUSE) { if (zu) gefragt = false; else sperre(); }
    weg = 0; if (!zu) verdecke(false);
    vonSelbst();
  });

  return {
    an: () => !!passkey(), zu: () => zu, oeffne, pruefe,
    ein(id) { localStorage.setItem(MERK, JSON.stringify(id)); },
    aus() { try { localStorage.removeItem(MERK); } catch (_) {} },
    // Hat das Gerät überhaupt eine Bildschirmsperre oder einen Sensor?
    kann: async () => !!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().catch(() => false),
    // Lädt die App selbst neu, soll sie nicht gleich wieder fragen
    gleichWieder() { try { sessionStorage.setItem(GLEICH, Date.now()); } catch (_) {} },
    // offen: nach dem Entsperren, code: öffnet mit dem Zugangscode über den Server
    start(t) {
      tun = t; let gleich = 0;
      try { gleich = +sessionStorage.getItem(GLEICH); sessionStorage.removeItem(GLEICH); } catch (_) {}
      if (Math.abs(Date.now() - gleich) < 1e4) return;
      sperre(); vonSelbst();
    },
  };
})();
