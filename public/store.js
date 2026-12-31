// Mit Einwilligung liegen Einträge auf dem Server und als Kopie auf dem Gerät. Ohne Netz wird
// hier gesammelt und später nachgereicht, damit kein Eintrag verloren geht.
// Lokal (ADR-0020) heißt: Sie liegen nur hier, und von selbst geht nichts an den Server. KOPIE ist dann der Stand beim Umschalten
// und wird nicht mehr angefasst, alles Neue steht in W. Beides zusammen ist der einzige Bestand, darum darf dort nichts verfallen
window.Konto = (() => {
  // Jede wartende Änderung hat ihren eigenen Schlüssel, damit sich App und Browser-Tab nichts überschreiben
  const KOPIE = 'tide-kopie', W = 'tide-w-', ICH = 'tide-ich', ZU = 'tide-zu', SCHLOSS = 'tide-schloss', PUSH = 'tide-push', LOKAL = 'tide-lokal', TIPPS = 'tide-tipps', KAUFMAIL = 'tide-kaufmail', WER = 'tide-wer', RAEUMEN = 2, hoerer = new Set();
  // Reine Einstellungen. Alles andere hat jemand eingetragen, auch was hier noch niemand kennt: So geht beim Vergessen einer neuen Art nichts verloren
  const EINSTELLUNG = new Set(['sprache', 'ki', 'start', 'nacht', 'seiten', 'aus', 'unslip', 'zyklus', 'tipps'].map(k => 'meta/' + k));
  const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const weg = k => { try { localStorage.removeItem(k); } catch (_) {} };
  const schluessel = () => Object.keys(localStorage).filter(k => k.startsWith(W)).sort();
  let docs = lies(KOPIE, {}), ich = lies(ICH, null), nurHier = [], lokal = !!lies(LOKAL, 0), laeuft = null, raus = () => {}, frisch = false, nr = 0;
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  async function ruf(m, pfad, body, ms = 15000) {
    const kopf = body ? { 'content-type': 'application/json' } : {};
    if (ich?.id) kopf['x-ich'] = ich.id; // Der Server lehnt ab, wenn inzwischen jemand anderes angemeldet ist
    const r = await fetch('/api' + pfad, { method: m, headers: kopf, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const o = await r.json().catch(() => ({}));
    // Was von der KI noch übrig ist, steht in jeder Antwort dazu
    if (o.ki && ich && kopf['x-ich'] === ich.id) { ich = { ...ich, ki: o.ki }; merke(ICH, ich); }
    if (!r.ok) throw Object.assign(new Error(o.fehler || 'server'), { status: r.status });
    return o;
  }
  // Nur die genannten Felder ändern, null löscht. Genauso rechnet json_patch auf dem Server
  const istO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const mische = (a, b) => { if (!istO(b)) return b; const o = istO(a) ? { ...a } : {}; for (const k in b) if (b[k] === null) delete o[k]; else o[k] = mische(o[k], b[k]); return o; };
  const setze = w => { if (w.teil) docs = { ...docs, [w.path]: mische(docs[w.path], w.teil) }; else if (w.data) docs = { ...docs, [w.path]: w.data }; else { docs = { ...docs }; delete docs[w.path]; } };
  const wartet = () => [...schluessel().map(k => ({ k, ...lies(k, {}) })), ...nurHier].filter(w => w.path && (!w.ich || (ich ? w.ich === ich.id : !lokal)));
  // Zwei Änderungen an derselben Stelle zu einer, null bleibt als „löschen“ stehen
  const fasse = (a, b) => { const o = { ...a }; for (const k in b) o[k] = istO(o[k]) && istO(b[k]) ? fasse(o[k], b[k]) : b[k]; return o; };
  wartet().forEach(setze);

  // Der Merker wird frisch gelesen: Ein anderes Fenster kann gerade umgeschaltet haben
  const melde = () => { if (!lies(LOKAL, 0)) merke(KOPIE, docs); hoerer.forEach(f => f()); };
  function werdeLokal(wert = 1) {
    if (!merke(LOKAL, wert)) throw new Error('platz');
    lokal = true; weg(PUSH); navigator.storage?.persist?.().catch(() => {}); // bittet den Browser, bei Platzmangel nicht hier aufzuräumen
  }
  // Beim Umschalten blieb das Löschen auf dem Server offen. 409: Dort gilt inzwischen wieder ein Ja, dann gehören die Einträge dorthin
  async function raeume() {
    if (lies(LOKAL, 0) !== RAEUMEN) return;
    try { await ruf('DELETE', '/eintraege', { sicher: 'ja' }); } catch (e) { if (e.message !== 'eingewilligt') throw e; }
    merke(LOKAL, 1);
  }
  async function abgleich() {
    if (lies(LOKAL, 0)) { if (!lokal) { lokal = true; docs = lies(KOPIE, {}); wartet().forEach(setze); melde(); } return raeume(); }
    for (let w; (w = wartet()[0]);) {
      const { k, ich: _, ...x } = w;
      try { await (w.data || w.teil ? ruf('PUT', '/doc', x) : ruf('DELETE', '/doc', x)); }
      catch (e) { if (e.message === 'einwilligung') break; if (e.status !== 400) throw e; } // ungültiges würde sonst alles Weitere aufhalten
      if (k) weg(k); else nurHier = nurHier.filter(n => n !== w);
    }
    const neu = await ruf('GET', '/all');
    // Auf einem anderen Gerät widerrufen: Der Server ist leer, was hier liegt, bleibt hier
    const kopie = lies(KOPIE, {}), bleibt = !neu.ich.einwilligung && !Object.keys(neu.docs).length && (ich?.einwilligung ? Object.keys(kopie).length : Object.keys(kopie).some(p => !EINSTELLUNG.has(p) && Object.keys(kopie[p]).length));
    ich = neu.ich; merke(ICH, ich); weg(ZU);
    if (bleibt) { werdeLokal(); docs = kopie; } else docs = neu.docs;
    wartet().forEach(setze); frisch = true; melde();
  }
  // Immer nur ein Abgleich gleichzeitig, auch über mehrere Fenster
  const einzeln = f => navigator.locks ? navigator.locks.request('symptide-abgleich', f) : f();
  // Abgemeldet: Die Kopie verschwindet, Ungesendetes bleibt verdeckt liegen, bis dieselbe Person wieder da ist
  const sperre = () => { docs = {}; frisch = false; [KOPIE, TIPPS, KAUFMAIL, WER].forEach(weg); merke(ZU, 1); };
  const versuch = () => laeuft ??= einzeln(abgleich).finally(() => { laeuft = null; });
  const zu = e => e.status === 401 || e.status === 409;
  // Bleibt etwas liegen, kommt von selbst ein neuer Versuch: nach 3 Sekunden, dann immer seltener bis einmal pro Minute
  let wieder = 0, pause = 3000;
  const sync = () => lokal && lies(LOKAL, 0) !== RAEUMEN ? Promise.resolve(true) : versuch().then(() => { pause = 3000; return true; }, e => {
    if (lokal) return false;
    if (zu(e)) { sperre(); raus(); }
    else if (wartet().length) { clearTimeout(wieder); wieder = setTimeout(sync, pause); pause = Math.min(pause * 2, 6e4); }
    return false;
  });
  let spaeter = 0;
  function aendere(w, warte = 0) {
    setze(w);
    // Lokal wartet alles womöglich jahrelang. Damit es nicht unnötig wächst, bleibt je Stelle nur eine Änderung
    const alt = lokal ? wartet().filter(a => a.k && a.path === w.path) : [];
    w = [...alt, w].reduce((a, b) => !b.teil ? b : { path: b.path, ...(a.teil ? { teil: fasse(a.teil, b.teil) } : { data: mische(a.data || {}, b.teil) }) });
    const x = { ...w, ich: ich?.id }, k = W + Date.now().toString(36).padStart(9, '0') + '-' + String(nr++).padStart(5, '0') + '-' + Math.random().toString(36).slice(2, 6);
    let ok = merke(k, x);
    if (!ok && !lokal) { weg(KOPIE); ok = merke(k, x); } // Ungesendetes ist wichtiger als die Kopie
    if (!ok) nurHier.push(x); else alt.forEach(a => weg(a.k));
    melde();
    clearTimeout(spaeter); spaeter = setTimeout(() => (laeuft || Promise.resolve()).then(sync, sync), warte);
    return ok;
  }
  // Die Adresse, mit der sich diese Person hier angemeldet hat. Sie bleibt auf dem Gerät, der Server kennt nur ihren Prüfwert
  const merkeWer = mail => { if (mail && ich) merke(WER, { ich: ich.id, mail }); };
  const leere = () => { docs = {}; nurHier = []; ich = null; frisch = false; lokal = false; [KOPIE, ICH, ZU, SCHLOSS, PUSH, LOKAL, TIPPS, KAUFMAIL, WER, ...schluessel()].forEach(weg); };
  // Meldet sich auf dem Gerät jemand anderes an, darf nichts von vorher übrig bleiben
  const drin = async r => {
    // Was nur hier liegt, darf eine fremde Anmeldung nicht löschen
    if (lokal && ich && ich.id !== r.ich) { await fetch('/api/logout', { method: 'POST' }).catch(() => {}); throw Object.assign(new Error('fremd'), { status: 409 }); }
    const anders = !!ich && ich.id !== r.ich; if (anders) leere(); weg(ZU);
    // Gleich merken: Lokal fragt kein Abgleich danach, und ohne die Person blieben ihre neuen Einträge nach dem Neuladen verdeckt
    ich ??= { id: r.ich }; merke(ICH, ich); return anders; };
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('storage', e => { if (e.key === LOKAL && !!e.newValue !== lokal) return location.reload(); if (e.key?.startsWith(W) && e.newValue) { const w = JSON.parse(e.newValue); if (!w.ich || w.ich === ich?.id) { setze(w); hoerer.forEach(f => f()); } } });

  return {
    sync, setze: (path, data) => aendere({ path, data }), loesche: path => aendere({ path, data: null }),
    // teil enthält nur die geänderten Felder, damit ein altes Gerät nichts Neueres überschreibt
    ergaenze: (path, teil, warte) => aendere({ path, teil }, warte),
    beobachte: f => { hoerer.add(f); f(); },
    sammlung: k => Object.entries(docs).filter(([p]) => p.startsWith(k + '/')).map(([p, d]) => ({ ...d, id: p.slice(k.length + 1) })),
    ich: () => ich || {},
    // Ein anderes Objekt nach jeder Änderung, daran merkt die App, ob sie neu lesen muss
    stand: () => docs,
    offen: () => lokal ? 0 : wartet().length,
    lokal: () => lokal,
    // Der Speicher des Browsers ist voll, und einen Server gibt es nicht: Das Neueste geht beim Schließen verloren
    voll: () => lokal && !!nurHier.length,
    // Hat dieses Gerät seit dem Öffnen den Stand vom Server? Erst dann darf die App von selbst etwas ändern
    frisch: () => frisch || lokal,
    // true angemeldet, false abgemeldet, null ohne Netz und keine Kopie, die gezeigt werden darf
    async start(beiAbmeldung) {
      raus = beiAbmeldung;
      if (lokal) { sync(); return true; }
      if (ich && !lies(ZU, 0) && Object.keys(docs).length) { sync(); return true; } // Kopie sofort zeigen, Abgleich läuft daneben
      try { await versuch(); return true; }
      catch (e) { if (zu(e)) { sperre(); return false; } return null; }
    },
    // Welche Wege es gibt, als { email, google, apple }
    anbieter: () => ruf('GET', '/auth/providers', null, 5000),
    mailStart: (email, sprache) => ruf('POST', '/auth/email/start', { email, sprache }),
    async mailLogin(challenge, code, email) { const r = await ruf('POST', '/auth/email/verify', { challenge, code }); await drin(r); merkeWer(email); },
    // Zurück von Google oder Apple: übernimmt die Person der neuen Anmeldung. true, wenn sie höchstens eine Minute alt ist
    async zurueck() { const vorher = ich; ich = null; let r; try { r = await ruf('GET', '/ich'); } finally { ich = vorher; } await drin(r); merkeWer(r.mail); return r.eben; },
    // Mit welcher Adresse ist diese Person hier angemeldet? '' heißt: Das weiß dieses Gerät nicht, zum Beispiel nach einem Passkey
    wer: () => { const x = lies(WER, null); return x && ich && x.ich === ich.id ? String(x.mail) : ''; },
    // Verbundene Wege als { wege: ['google', …] }
    wege: () => ruf('GET', '/wege'), trenne: anbieter => ruf('DELETE', '/wege', { anbieter }),
    // Andere Apps verbinden (ADR-0025): Antwort auf die Frage, liefert die Adresse, zu der es zurückgeht
    antworte: async (x, ja) => (await ruf('POST', '/oauth/antwort', { ...x, ja })).url,
    async trenneApp(app) { await ruf('DELETE', '/verbindung', { app }); ich = { ...ich, unslip: false, unslipSeit: 0 }; merke(ICH, ich); melde(); },
    verbinde: async anbieter => (await ruf('POST', '/wege/verbinden', { anbieter })).url,
    mailVerbinden: (challenge, code) => ruf('POST', '/wege/email', { challenge, code }),
    async login() {
      const { challenge } = await ruf('POST', '/login/start', {});
      const c = await navigator.credentials.get({ publicKey: { challenge: unb64(challenge), userVerification: 'required', rpId: location.hostname } });
      return drin(await ruf('POST', '/login', { id: c.id, client: b64(c.response.clientDataJSON), auth: b64(c.response.authenticatorData), sig: b64(c.response.signature) }));
    },
    // Hat das Gerät schon einen Passkey dieser Person, wirft create InvalidStateError mit den bekannten ids, statt ihn zu ersetzen.
    // hier: nur auf diesem Gerät selbst, nicht auf einem Sicherheitsschlüssel
    async passkey(hier) {
      const { challenge, ids = [] } = await ruf('POST', '/passkey/start', {});
      const c = await navigator.credentials.create({ publicKey: {
        challenge: unb64(challenge), rp: { name: 'Symptide', id: location.hostname },
        user: { id: new TextEncoder().encode(ich.id), name: ich.name || 'Symptide', displayName: ich.name || 'Symptide' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        excludeCredentials: ids.map(id => ({ type: 'public-key', id: unb64(id) })),
        authenticatorSelection: { residentKey: 'required', userVerification: 'required', ...(hier && { authenticatorAttachment: 'platform' }) } } })
        .catch(e => { throw e.name === 'InvalidStateError' ? Object.assign(new Error('da'), { name: e.name, ids }) : e; });
      if (lies(SCHLOSS, null)) merke(SCHLOSS, c.id); // der neue ersetzt auf dem Gerät den alten, an dem der Privatmodus hing
      await ruf('POST', '/passkey', { id: c.id, client: b64(c.response.clientDataJSON), spki: b64(c.response.getPublicKey()), alg: c.response.getPublicKeyAlgorithm() });
      return c.id;
    },
    async abmelden() {
      await ruf('POST', '/logout', {});
      if (!lokal) return leere();
      // Nur hier vorhanden: bleibt da, gehört danach aber zu keinem Konto mehr
      for (const { k, ich: _, ...x } of wartet()) if (k) merke(k, x);
      ich = null; [ICH, SCHLOSS, TIPPS, KAUFMAIL, WER].forEach(weg); melde();
    },
    // Ohne Konto loslegen. Was eine andere Person hier noch nicht gesendet hat, bleibt verdeckt liegen
    ohneKonto() { ich = null; docs = {}; werdeLokal(); [ICH, KOPIE, ZU, SCHLOSS, TIPPS, KAUFMAIL, WER].forEach(weg); wartet().forEach(setze); melde(); },
    // Bestandteile einer Mahlzeit als { teile: [...] }
    zerlege: (text, sprache) => ruf('POST', '/mahlzeit', { text, sprache }, 10000),
    // Aufnahme als Base64 in Text, als { text }
    hoere: (ton, sprache) => ruf('POST', '/ton', { ton, sprache }, 60000),
    // Einträge aus frei Gesprochenem als { eintraege: [...] }
    verstehe: (text, sprache) => ruf('POST', '/frei', { text, sprache, aktiv: true, stellen: true }, 25000),
    // Empfehlungen zu ausgezählten Zeilen als { tipps: [{ zu, text }] }
    empfiehl: (zeilen, sprache) => ruf('POST', '/empfehlungen', { zeilen, sprache }, 20000),
    // Die letzten Empfehlungen zum Nachlesen, nur auf diesem Gerät. null löscht sie
    merkeTipps: x => { x ? merke(TIPPS, { ...x, ich: ich?.id }) : weg(TIPPS); },
    tipps: sprache => { const x = lies(TIPPS, null); return x && x.ich === ich?.id && x.sprache === sprache ? x : null; },
    // Geschenkcode einlösen, liefert den neuen Stand. Erstellen und Zurückziehen darf nur der Betreiber
    loeseEin: code => ruf('POST', '/premium/code', { code }), schenke: tage => ruf('POST', '/geschenke', { tage }), schenkeZurueck: () => ruf('DELETE', '/geschenke', {}),
    // Premium: Stand, bestellen (führt zu Mollie, liefert { url }) und nach der Rückkehr nachsehen, ob die Zahlung da ist
    premium: () => ruf('GET', '/premium'), kaufe: x => ruf('POST', '/premium/kaufen', x, 25000), pruefeKauf: nr => ruf('POST', '/premium/pruefen', { nr }, 25000),
    // Adresse der Bestellung, nur auf diesem Gerät: kuendigen.js setzt sie ein, denn der Server kennt danach nur noch ihren Prüfwert. null löscht sie
    merkeKaufmail: x => { x ? merke(KAUFMAIL, x) : weg(KAUFMAIL); },
    // Mitteilungen: öffentlicher Schlüssel des Servers als { k }, dieses Gerät an- und abmelden
    pushKey: () => ruf('GET', '/push'), pushAn: x => ruf('POST', '/push', x), pushTest: endpoint => ruf('POST', '/push/test', { endpoint }), pushAus: endpoint => ruf('DELETE', '/push', { endpoint }),
    andereAbmelden: () => ruf('POST', '/abmelden/andere', {}),
    // Danach geht alles hinaus, was bis dahin gewartet hat. Lag es nur hier, kommt zuerst dazu, was dem Server fehlt.
    // Was er schon hat, bleibt. Bricht es ab, ist das Gerät weiter lokal und ein neuer Versuch schadet nicht
    einwilligen: fassung => einzeln(async () => {
      await ruf('POST', '/einwilligung', { gesundheit: true, alter: true, fassung });
      if (lokal) {
        const l = Object.entries(lies(KOPIE, {}));
        for (let i = 0; i < l.length; i += 200) await ruf('POST', '/docs', { docs: Object.fromEntries(l.slice(i, i + 200)) }, 60000);
        weg(LOKAL); lokal = false;
      }
      ich = { ...ich, einwilligung: true }; merke(ICH, ich); melde(); sync();
    }),
    // Widerruf: Die Einträge liegen danach nur noch hier. Erst nimmt der Server nichts mehr an, dann kommt alles auf das Gerät,
    // und erst wenn es dort sicher steht, wird auf dem Server gelöscht. Wo auch immer es abbricht, fehlt nichts
    async nurLokal() {
      if (!await sync() && ich?.einwilligung) throw new Error('netz');
      await einzeln(async () => {
        if (lokal) return;
        await ruf('DELETE', '/einwilligung', { sicher: 'ja' });
        const alle = { ...lies(KOPIE, {}), ...(await ruf('GET', '/all?alles', null, 60000)).docs };
        if (!merke(KOPIE, alle)) throw new Error('platz');
        werdeLokal(RAEUMEN); docs = alle; wartet().forEach(setze);
        ich = { ...ich, einwilligung: false }; merke(ICH, ich); melde();
      });
      return sync();
    },
    async kontoLoeschen() { await ruf('POST', '/konto/loeschen', { sicher: 'ja' }); leere(); },
    // true, wenn die Anmeldung bestehen bleibt, weil sonst kein Weg zurück ins Konto führt
    async allesLoeschen() { const r = ich && await ruf('POST', '/loeschen', { sicher: 'ja' }); leere(); return !!r?.bleibt; },
    sicherung: async () => ({ person: ich?.id, datum: new Date().toISOString(), docs: lokal ? docs : (await ruf('GET', '/all?alles', null, 60000)).docs }),
  };
})();
