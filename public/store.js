// Einträge liegen auf dem Server und als Kopie auf dem Gerät. Ohne Netz wird
// hier gesammelt und später nachgereicht, damit kein Eintrag verloren geht.
window.Konto = (() => {
  // Jede wartende Änderung hat ihren eigenen Schlüssel, damit sich App und Browser-Tab nichts überschreiben
  const KOPIE = 'tide-kopie', W = 'tide-w-', ICH = 'tide-ich', ZU = 'tide-zu', SCHLOSS = 'tide-schloss', PUSH = 'tide-push', hoerer = new Set();
  const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const weg = k => { try { localStorage.removeItem(k); } catch (_) {} };
  const schluessel = () => Object.keys(localStorage).filter(k => k.startsWith(W)).sort();
  let docs = lies(KOPIE, {}), ich = lies(ICH, null), nurHier = [], laeuft = null, raus = () => {}, frisch = false, nr = 0;
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  async function ruf(m, pfad, body, ms = 15000) {
    const kopf = body ? { 'content-type': 'application/json' } : {};
    if (ich?.id) kopf['x-ich'] = ich.id; // Der Server lehnt ab, wenn inzwischen jemand anderes angemeldet ist
    const r = await fetch('/api' + pfad, { method: m, headers: kopf, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const o = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(o.fehler || 'server'), { status: r.status });
    return o;
  }
  // Nur die genannten Felder ändern, null löscht. Genauso rechnet json_patch auf dem Server
  const istO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const mische = (a, b) => { if (!istO(b)) return b; const o = istO(a) ? { ...a } : {}; for (const k in b) if (b[k] === null) delete o[k]; else o[k] = mische(o[k], b[k]); return o; };
  const setze = w => { if (w.teil) docs = { ...docs, [w.path]: mische(docs[w.path], w.teil) }; else if (w.data) docs = { ...docs, [w.path]: w.data }; else { docs = { ...docs }; delete docs[w.path]; } };
  const wartet = () => [...schluessel().map(k => ({ k, ...lies(k, {}) })), ...nurHier].filter(w => w.path && (!w.ich || !ich || w.ich === ich.id));
  wartet().forEach(setze);

  const melde = () => { merke(KOPIE, docs); hoerer.forEach(f => f()); };
  async function abgleich() {
    for (let w; (w = wartet()[0]);) {
      const { k, ich: _, ...x } = w;
      try { await (w.data || w.teil ? ruf('PUT', '/doc', x) : ruf('DELETE', '/doc', x)); }
      catch (e) { if (e.message === 'einwilligung') break; if (e.status !== 400) throw e; } // ungültiges würde sonst alles Weitere aufhalten
      if (k) weg(k); else nurHier = nurHier.filter(n => n !== w);
    }
    const neu = await ruf('GET', '/all');
    ich = neu.ich; merke(ICH, ich); weg(ZU); docs = neu.docs; wartet().forEach(setze); frisch = true; melde();
  }
  // Immer nur ein Abgleich gleichzeitig, auch über mehrere Fenster
  const einzeln = f => navigator.locks ? navigator.locks.request('symptide-abgleich', f) : f();
  // Abgemeldet: Die Kopie verschwindet, Ungesendetes bleibt verdeckt liegen, bis dieselbe Person wieder da ist
  const sperre = () => { docs = {}; frisch = false; weg(KOPIE); merke(ZU, 1); };
  const versuch = () => laeuft ??= einzeln(abgleich).finally(() => { laeuft = null; });
  const zu = e => e.status === 401 || e.status === 409;
  // Bleibt etwas liegen, kommt von selbst ein neuer Versuch: nach 3 Sekunden, dann immer seltener bis einmal pro Minute
  let wieder = 0, pause = 3000;
  const sync = () => versuch().then(() => { pause = 3000; return true; }, e => {
    if (zu(e)) { sperre(); raus(); }
    else if (wartet().length) { clearTimeout(wieder); wieder = setTimeout(sync, pause); pause = Math.min(pause * 2, 6e4); }
    return false;
  });
  let spaeter = 0;
  function aendere(w, warte = 0) {
    setze(w);
    const x = { ...w, ich: ich?.id }, k = W + Date.now().toString(36).padStart(9, '0') + '-' + String(nr++).padStart(5, '0') + '-' + Math.random().toString(36).slice(2, 6);
    let ok = merke(k, x);
    if (!ok) { weg(KOPIE); ok = merke(k, x); } // Ungesendetes ist wichtiger als die Kopie
    if (!ok) nurHier.push(x);
    melde();
    clearTimeout(spaeter); spaeter = setTimeout(() => (laeuft || Promise.resolve()).then(sync, sync), warte);
    return ok;
  }
  const leere = () => { docs = {}; nurHier = []; ich = null; frisch = false; [KOPIE, ICH, ZU, SCHLOSS, PUSH, ...schluessel()].forEach(weg); };
  // Meldet sich auf dem Gerät jemand anderes an, darf nichts von vorher übrig bleiben
  const drin = r => { const anders = !!ich && ich.id !== r.ich; if (anders) leere(); weg(ZU); return anders; };
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('storage', e => { if (e.key?.startsWith(W) && e.newValue) { const w = JSON.parse(e.newValue); if (!w.ich || w.ich === ich?.id) { setze(w); hoerer.forEach(f => f()); } } });

  return {
    sync, setze: (path, data) => aendere({ path, data }), loesche: path => aendere({ path, data: null }),
    // teil enthält nur die geänderten Felder, damit ein altes Gerät nichts Neueres überschreibt
    ergaenze: (path, teil, warte) => aendere({ path, teil }, warte),
    beobachte: f => { hoerer.add(f); f(); },
    sammlung: k => Object.entries(docs).filter(([p]) => p.startsWith(k + '/')).map(([p, d]) => ({ ...d, id: p.slice(k.length + 1) })),
    ich: () => ich || {},
    // Ein anderes Objekt nach jeder Änderung, daran merkt die App, ob sie neu lesen muss
    stand: () => docs,
    offen: () => wartet().length,
    // Hat dieses Gerät seit dem Öffnen den Stand vom Server? Erst dann darf die App von selbst etwas ändern
    frisch: () => frisch,
    // true angemeldet, false abgemeldet, null ohne Netz und keine Kopie, die gezeigt werden darf
    async start(beiAbmeldung) {
      raus = beiAbmeldung;
      if (ich && !lies(ZU, 0) && Object.keys(docs).length) { sync(); return true; } // Kopie sofort zeigen, Abgleich läuft daneben
      try { await versuch(); return true; }
      catch (e) { if (zu(e)) { sperre(); return false; } return null; }
    },
    // Beim Startcode kommt der neue eigene Code zurück, sonst nichts
    async code(code) { const r = await ruf('POST', '/code', { code }); drin(r); ich ??= { id: r.ich }; return r.code; },
    // Welche Wege es gibt, als { email, google, apple }
    anbieter: () => ruf('GET', '/auth/providers', null, 5000),
    mailStart: (email, sprache) => ruf('POST', '/auth/email/start', { email, sprache }),
    async mailLogin(challenge, code) { const r = await ruf('POST', '/auth/email/verify', { challenge, code }); drin(r); ich ??= { id: r.ich }; },
    // Zurück von Google oder Apple: übernimmt die Person der neuen Anmeldung. true, wenn sie höchstens eine Minute alt ist
    async zurueck() { const vorher = ich; ich = null; let r; try { r = await ruf('GET', '/ich'); } finally { ich = vorher; } drin(r); ich ??= { id: r.ich }; return r.eben; },
    // Verbundene Wege als { wege: ['google', …], code: gilt der Zugangscode noch }
    wege: () => ruf('GET', '/wege'), trenne: anbieter => ruf('DELETE', '/wege', { anbieter }), codeAus: () => ruf('POST', '/code/aus', {}),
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
      leere();
    },
    // Bestandteile einer Mahlzeit als { teile: [...] }
    zerlege: (text, sprache) => ruf('POST', '/mahlzeit', { text, sprache }, 10000),
    // Aufnahme als Base64 in Text, als { text }
    hoere: (ton, sprache) => ruf('POST', '/ton', { ton, sprache }, 60000),
    // Einträge aus frei Gesprochenem als { eintraege: [...] }
    verstehe: (text, sprache) => ruf('POST', '/frei', { text, sprache }, 25000),
    // Empfehlungen zu ausgezählten Zeilen als { tipps: [{ zu, text }] }
    empfiehl: (zeilen, sprache) => ruf('POST', '/empfehlungen', { zeilen, sprache }, 20000),
    // Mitteilungen: öffentlicher Schlüssel des Servers als { k }, dieses Gerät an- und abmelden
    pushKey: () => ruf('GET', '/push'), pushAn: x => ruf('POST', '/push', x), pushAus: endpoint => ruf('DELETE', '/push', { endpoint }),
    andereAbmelden: () => ruf('POST', '/abmelden/andere', {}),
    neuerCode: async () => (await ruf('POST', '/code/neu', {})).code,
    // Danach geht alles hinaus, was bis dahin gewartet hat
    async einwilligen(fassung) { await ruf('POST', '/einwilligung', { gesundheit: true, alter: true, fassung }); ich = { ...ich, einwilligung: true }; merke(ICH, ich); melde(); sync(); },
    async kontoLoeschen() { await ruf('POST', '/konto/loeschen', { sicher: 'ja' }); leere(); },
    async allesLoeschen() { await ruf('POST', '/loeschen', { sicher: 'ja' }); leere(); },
    sicherung: async () => ({ person: ich.id, datum: new Date().toISOString(), docs: (await ruf('GET', '/all?alles', null, 60000)).docs }),
  };
})();
