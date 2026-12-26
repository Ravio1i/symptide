// Drift: eine Fahrt durch die eigene Vergangenheit. Die Zeit läuft in die Tiefe, Körper links, Gefühl rechts,
// Stimmung oben, Essen und Medizin unten an der Linie. Jeder Tag ist ein Ring, durch den man fährt.
// baue() legt nur die Strecke fest und läuft auch ohne Browser. auf() zeichnet sie auf eine Leinwand, ohne fremde Bibliothek
globalThis.Fahrt = (() => {
  const Z = Zyklus, REF = 2.4, WEIT = 26, SICHT = 15, BODEN = .8, MUTE = '#D5D1EC', TREIBEN = .7;
  // Abstand zum nächsten Eintrag wie im Zeitstrahl: kurz hintereinander liegt dicht, eine lange Pause wird nicht endlos
  const luecke = min => min < 20 ? .55 : min < 75 ? .8 : min < 200 ? 1.1 : min < 420 ? 1.5 : 1.9;
  const HOCH = [-.3, .1, -.1, .3];
  const ort = e => e.kind === 'stimmung' ? 'o' : ['symptom', 'stuhl', 'unslip'].includes(e.kind) ? e.side === 'g' ? 'g' : 'k' : 'u';

  // log: Einträge aufsteigend nach Zeit. marken: { Tag: Text }, etwa der Beginn einer Periode.
  // s ist der Weg von Jetzt aus in die Vergangenheit. Erst kommt der Ring des Tages, dann sein Abend, zuletzt sein Morgen
  function baue(log, marken = {}) {
    const je = {}, dinge = [], tage = [], n = { k: 0, g: 0 };
    for (const e of log) (je[Z.tag(e.t)] ||= []).push(e);
    for (const t of Object.keys(marken)) je[t] ||= [];
    let s = REF, vor = null;
    for (const t of Object.keys(je).sort().reverse()) {
      const l = je[t], pause = vor ? Z.abstand(t, vor) - 1 : 0;
      if (vor) s += 1.7 + Math.min(2, pause * .25);
      const tag = { art: 'tag', t, s, pause, l };
      tage.push(tag); dinge.push(tag); s += .5;
      if (marken[t]) { s += .7; dinge.push({ art: 'marke', s, tag, text: marken[t], x: 0, y: .5 }); }
      for (let i = l.length - 1; i >= 0; i--) {
        const e = l[i], o = ort(e);
        s += luecke(i < l.length - 1 ? (new Date(l[i + 1].t) - new Date(e.t)) / 6e4 : 60);
        dinge.push({ art: 'eintrag', s, tag, e, ort: o, x: o === 'k' ? -.34 : o === 'g' ? .34 : 0, y: o === 'o' ? -.78 : o === 'u' ? .5 : HOCH[n[o]++ % 4] });
      }
      vor = t;
    }
    s += 1.8; dinge.push({ art: 'ende', s, x: 0, y: -.1 });
    return { dinge, tage, ende: s };
  }
  // Erstes Ding ab s, und der Tag, dessen Ring zuletzt vor s lag
  const ab = (l, s) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (l[m].s < s) a = m + 1; else b = m; } return a; };
  const tagBei = (tage, s) => tage[Math.max(0, ab(tage, s + 1e-6) - 1)];
  // Eine Notiz schwebt in höchstens zwei kurzen Zeilen mit
  function zeilen(text, breit = 30) {
    const l = ['']; let voll = false;
    for (const w of String(text).trim().split(/\s+/)) {
      const z = l[l.length - 1];
      if (!z || (z + ' ' + w).length <= breit) l[l.length - 1] = z ? z + ' ' + w : w;
      else if (l.length < 2) l.push(w); else { voll = true; break; }
    }
    return l.map((z, i) => { const zu = z.length > breit || voll && i === l.length - 1; return zu ? z.slice(0, breit - 1).trimEnd() + '…' : z; });
  }

  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), mix = (a, b, p) => a.map((x, i) => Math.round(x * p + b[i] * (1 - p)));
  const css = (f, a = 1) => `rgba(${f[0]},${f[1]},${f[2]},${a})`, grenze = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const SCHRIFT = g => `${g > 12 ? 600 : 500} ${g}px Inter,system-ui,sans-serif`;
  const I = { zu: 'M6 6l12 12M18 6L6 18', los: 'M8 5.5v13l11-6.5z', halt: 'M8 5v14M16 5v14' };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  let offen = null;

  // o: was die Oberfläche beisteuert, siehe drift() in app.js
  function auf(o) {
    if (offen) return;
    const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, { dinge, tage, ende } = baue(o.log, o.marken), max = Math.max(0, ende - REF);
    const el = document.createElement('div'); el.id = 'fahrt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T`Drift`);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><header><div><h1 class="h1" id="ftag"></h1><div class="lab ac" id="fphase"></div></div><button type="button" class="rund" data-fzu aria-label="${T`Drift verlassen`}">${icon('zu')}</button></header>
    <div class="spalten lab"><span>${T`Körper`}</span><span>${T`Gefühl`}</span></div><div class="funten"><div class="card infos" id="fkarte" hidden></div><p class="cap" id="fhinweis">${T`Zieh nach unten, um in die Vergangenheit zu fahren.`}</p><button type="button" class="flauf" data-flauf aria-pressed="false" aria-label="${T`Treiben lassen`}">${icon('los')}</button></div>`;
    document.body.append(el); document.body.classList.add('faehrt');
    const cv = el.querySelector('canvas'), c = cv.getContext('2d'), hol = s => el.querySelector(s);
    const start = tage.find(x => x.t <= o.start) || tage[tage.length - 1];
    let b = 0, h = 0, dpr = 1, F = 300, hor = 300, cx = 150, cam = Math.min(max, Math.max(0, start.s - REF + .2)), v = 0, zieht = null, laeuft = false, rahmen = 0, zuletzt = 0, tag = null, gefaerbt = null, farbZeit = 0, wahl = null, treffer = [], kopfUnten = 100;
    if (!ruhig && cam > .9) { cam -= .9; v = 1.5; }

    const sterne = Array.from({ length: 150 }, () => ({ x: Math.random() * 10 - 5, y: Math.random() * 6 - 4.4, z: Math.random() * 24, g: Math.random() < .25 ? 1.6 : 1 }));
    // Farben eines Tages aus seiner Phase, einmal gerechnet
    const stil = t => t.stil ||= (() => {
      const [bg, ac, glow] = o.farben(t.t, t.l), B = rgb(bg), A = rgb(ac), W = [255, 255, 255];
      return { hex: [bg, ac, glow], bg: B, ac: A, k: [css(mix(B, W, .96)), css(mix(B, W, .92)), css(mix(B, W, .92)), css(mix(B, A, .66))], g: [css(mix(A, B, .72)), css(A), css(A), css(A)], mitte: css(B, .92) };
    })();
    const scheine = {};
    const schein = hex => scheine[hex] ||= (() => {
      const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = k.height = 128;
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64), f = rgb(hex); g.addColorStop(0, css(f, .5)); g.addColorStop(.45, css(f, .16)); g.addColorStop(1, css(f, 0));
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return k;
    })();
    // Texte und Breiten eines Eintrags, erst wenn er nah genug ist
    const fertig = d => d.name !== undefined ? d : (() => {
      const e = d.e, n = e ? o.wort(e) : d.text;
      d.name = n.length > 26 ? n.slice(0, 25).trimEnd() + '…' : n; d.zeit = e ? o.uhr(e) : ''; d.notiz = e?.note ? zeilen(e.note) : [];
      c.font = SCHRIFT(13); d.bn = c.measureText(d.name).width; c.font = SCHRIFT(11); d.bz = d.zeit ? c.measureText(d.zeit).width + 6 : 0;
      if (e?.kind === 'stimmung') { const [augen, mund] = o.gesicht(e.level); d.augen = new Path2D(augen); d.mund = new Path2D(mund); d.farbe = o.stimmen[e.level - 1][1]; }
      return d;
    })();
    const rund = (x, y, w, hh, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, hh, r); else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); } };

    function mass() {
      dpr = Math.min(2, devicePixelRatio || 1); b = el.clientWidth; h = el.clientHeight;
      cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr); kopfUnten = hol('.spalten').getBoundingClientRect().bottom - el.getBoundingClientRect().top + 4; F = Math.min(b, 520) * .87; hor = h * .46; cx = b / 2; bild();
    }

    function ring(t, d, a, schief) {
      const s = stil(t), r = 1.45 * F / d, x = cx - schief * F / d, y = hor + .05 * F / d, sc = Math.min(1.25, REF / d);
      if (r > 3 * Math.max(b, h)) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = a * grenze((d - .3) / .8) * .8; c.strokeStyle = s.hex[1]; c.lineWidth = Math.max(.7, Math.min(2.5, 3 / d));
      c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      if (sc < .45) return;
      c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * x, dpr * (y - r)); c.globalAlpha = a * grenze((sc - .45) / .15) * grenze((y - r - 14 * sc - kopfUnten) / 30); if (!c.globalAlpha) return;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = SCHRIFT(13); c.fillStyle = '#fff'; c.fillText(t.text ||= o.tagText(t.t), 0, -10);
      if (t.pause > 0) { c.font = SCHRIFT(11); c.fillStyle = MUTE; c.fillText(t.ptext ||= o.pause(t.pause), 0, -27); }
    }

    function eintrag(d, tief, a, schief) {
      const s = stil(d.tag), e = d.e, lv = e.kind === 'symptom' && e.level || 2, sc = Math.min(1.4, REF / tief), y = hor + d.y * F / tief, seite = d.ort === 'k' || d.ort === 'g', nah = grenze((sc - .5) / .16);
      let x = cx + (d.x - schief) * F / tief;
      // Kommt ein Eintrag nah, rückt er zur Mitte, statt aus dem Bild zu laufen
      if (nah && seite) { const B = (fertig(d).bn + d.bz + 20) * sc; x = d.ort === 'k' ? Math.max(x, Math.min(B + 8, cx + 40)) : Math.min(x, Math.max(b - B - 8, cx - 40)); }
      const hell = d.ort === 'o' ? fertig(d).farbe : d.ort === 'g' ? s.hex[1] : d.ort === 'k' ? '#ffffff' : MUTE;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (seite) { // Perle auf der Linie und ein feiner Faden zum Eintrag
        const lx = cx - schief * F / tief, ly = hor + BODEN * F / tief, r = Math.max(1, Math.min(6, (lv === 3 ? 4.4 : lv === 1 ? 2.2 : 3.2) * sc));
        c.globalAlpha = a * .22 * nah; c.strokeStyle = s.hex[1]; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke();
        c.globalAlpha = a * (lv === 1 ? .6 : 1); c.fillStyle = '#fff'; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill();
      }
      if (nah < 1) { // von fern nur ein Licht, Starkes leuchtet weiter
        const r = Math.max(1.3, (lv === 3 ? 7 : 5) * sc);
        c.globalAlpha = a * (1 - nah) * (lv === 1 ? .55 : .9);
        if (lv === 3 || d.ort === 'o') c.drawImage(schein(hell), x - r * 4, y - r * 4, r * 8, r * 8);
        c.fillStyle = hell; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        if (!nah) return;
      }
      fertig(d); a *= nah; c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * x, dpr * y); c.textBaseline = 'middle';
      const gewaehlt = wahl === d;
      if (d.ort === 'o') { // Stimmung: ein Gesicht, das leuchtet
        c.globalAlpha = a; c.drawImage(schein(d.farbe), -64, -64, 128, 128);
        c.fillStyle = d.farbe; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill();
        if (gewaehlt) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 18.5, 0, 7); c.stroke(); }
        c.save(); c.scale(.75, .75); c.translate(-20, -20); c.strokeStyle = c.fillStyle = '#0E1A24'; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.stroke(d.augen); c.stroke(d.mund); if (e.level === 5) c.fill(d.mund); c.restore();
        const w = d.bn + d.bz, l = -w / 2;
        c.textAlign = 'left'; c.font = SCHRIFT(13); c.fillStyle = '#fff'; c.fillText(d.name, l, 31); c.font = SCHRIFT(11); c.fillStyle = MUTE; c.fillText(d.zeit, l + d.bn + 6, 31.5);
        notiz(d, 0, 51, 'center', a, tief);
        treffer.push({ d, x: x - 26 * sc, y: y - 22 * sc, b: 52 * sc, h: 64 * sc });
        return;
      }
      const B = d.bn + d.bz + 20, H = 28, x0 = d.ort === 'k' ? -B : d.ort === 'g' ? 0 : -B / 2, g = d.ort === 'g';
      c.globalAlpha = a;
      if (lv === 3 && seite) c.drawImage(schein(s.hex[1]), x0 - 34, -48, B + 68, 96);
      rund(x0, -H / 2, B, H, 14); c.fillStyle = seite ? s[d.ort][lv] : s.mitte; c.fill();
      c.lineWidth = 1; c.strokeStyle = gewaehlt ? '#fff' : g ? 'rgba(255,255,255,0)' : lv === 3 && seite ? css(s.ac, .75) : `rgba(255,255,255,${seite ? .14 : .24})`; c.stroke();
      c.textAlign = 'left'; c.font = SCHRIFT(13); c.fillStyle = g ? s.hex[0] : lv === 1 && seite ? MUTE : '#fff'; c.fillText(d.name, x0 + 10, .5);
      c.font = SCHRIFT(11); c.fillStyle = g ? s.hex[0] : lv === 3 ? '#fff' : MUTE; c.fillText(d.zeit, x0 + 16 + d.bn, 1);
      notiz(d, d.ort === 'k' ? -4 : g ? 4 : 0, H / 2 + 13, d.ort === 'k' ? 'right' : g ? 'left' : 'center', a, tief);
      treffer.push({ d, x: x + x0 * sc, y: y - (H / 2 + 6) * sc, b: B * sc, h: (H + 12) * sc });
    }
    function notiz(d, x, y, an, a, tief) {
      if (!d.notiz.length) return;
      c.globalAlpha = a * grenze((3.6 - tief) / .8) * .85; if (!c.globalAlpha) return;
      c.textAlign = an; c.font = SCHRIFT(12); c.fillStyle = MUTE; d.notiz.forEach((z, i) => c.fillText(z, x, y + i * 16));
    }
    function wort(d, tief, a, schief) { // Marke eines Tages und das Ende der Strecke
      const sc = Math.min(1.4, REF / tief), nah = grenze((sc - .35) / .15); if (!nah) return;
      c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (cx + (d.x - schief) * F / tief), dpr * (hor + d.y * F / tief)); c.globalAlpha = a * nah; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (d.art === 'ende') { c.font = SCHRIFT(13); c.fillStyle = MUTE; c.fillText(d.text ||= T`Hier beginnt, was du eingetragen hast.`, 0, 0); return; }
      fertig(d); const B = d.bn + 22; rund(-B / 2, -13, B, 26, 13); c.fillStyle = stil(d.tag).mitte; c.fill(); c.lineWidth = 1; c.strokeStyle = '#FF9DB0'; c.stroke();
      c.font = SCHRIFT(13); c.fillStyle = '#FF9DB0'; c.fillText(d.name, 0, .5);
    }

    function bild() {
      if (!b) return;
      const schief = ruhig ? 0 : Math.sin(cam * .3) * .025, eile = ruhig ? 0 : Math.min(1.6, Math.abs(v) * .028), s = stil(tag || tagBei(tage, cam + 1.6));
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, b, h);
      // Sterne ziehen vorbei, bei schneller Fahrt als Striche
      c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round';
      for (const st of sterne) {
        const d = ((st.z - cam) % 24 + 24) % 24 + .25, x = cx + (st.x - schief) * F / d, y = hor + st.y * F / d;
        if (x < -20 || x > b + 20 || y < -20 || y > h + 20) continue;
        c.globalAlpha = grenze(1 - d / 24) * grenze(d / 1.5) * .85;
        if (eile > .04) { const d2 = d + eile; c.lineWidth = st.g; c.beginPath(); c.moveTo(x, y); c.lineTo(cx + (st.x - schief) * F / d2, hor + st.y * F / d2); c.stroke(); } else c.fillRect(x, y, st.g, st.g);
      }
      // Die Linie läuft am Boden zum Fluchtpunkt
      const unten = BODEN * F / (h - hor + 30), lx = cx - schief * F / unten, lauf = c.createLinearGradient(0, h, 0, hor);
      lauf.addColorStop(0, css(s.ac, .95)); lauf.addColorStop(.75, css(s.ac, .35)); lauf.addColorStop(1, css(s.ac, 0));
      c.globalAlpha = 1; c.fillStyle = lauf; c.beginPath(); c.moveTo(lx - 1.6, h + 30); c.lineTo(lx + 1.6, h + 30); c.lineTo(cx + .3, hor); c.lineTo(cx - .3, hor); c.fill();
      // Alles Sichtbare von fern nach nah
      treffer = [];
      const von = ab(dinge, cam + .28), bis = ab(dinge, cam + WEIT);
      for (let i = bis - 1; i >= von; i--) {
        const d = dinge[i], tief = d.s - cam, a = d.art === 'tag' ? grenze((WEIT - tief) / (WEIT * .6)) : grenze((SICHT - tief) / (SICHT * .7)) * grenze((tief - 1) / .7);
        if (d.art === 'tag') ring(d, tief, a, schief); else if (d.art === 'eintrag') eintrag(d, tief, a, schief); else wort(d, tief, a, schief);
      }
      c.globalAlpha = 1;
    }

    // Kopfzeile und Himmel folgen dem Tag, in dem man gerade ist. Bei sehr schneller Fahrt wechselt die Farbe nicht bei jedem Ring
    function stand(sicher) {
      const t = tagBei(tage, cam + 1.6);
      if (t !== tag) { tag = t; const [titel, phase] = o.kopf(t.t); hol('#ftag').textContent = titel; hol('#fphase').textContent = phase; }
      if (tag !== gefaerbt && (sicher || performance.now() - farbZeit > 260)) { gefaerbt = tag; farbZeit = performance.now(); o.faerbe(stil(tag).hex); }
      if (wahl && (wahl.s - cam < .6 || wahl.s - cam > 6)) waehle(null);
    }
    function takt(jetzt) {
      rahmen = 0; const dt = Math.min(.05, (jetzt - zuletzt) / 1000 || .016); zuletzt = jetzt;
      if (!zieht) {
        if (laeuft && Math.abs(v) < TREIBEN * 1.6) v += (TREIBEN - v) * Math.min(1, dt * 2); else v *= Math.exp(-dt * (Math.abs(v) > 12 ? .8 : 1.6));
        cam += v * dt;
        if (cam <= 0 || cam >= max) { cam = Math.min(max, Math.max(0, cam)); v = 0; if (laeuft) treibe(false); }
      }
      const weiter = zieht || laeuft || Math.abs(v) > .012;
      if (!weiter) v = 0;
      stand(!weiter); bild();
      if (weiter) los();
    }
    const los = () => { if (!rahmen) { if (!zuletzt || performance.now() - zuletzt > 200) zuletzt = performance.now(); rahmen = requestAnimationFrame(takt); } };
    function treibe(an) {
      laeuft = an; const k = hol('[data-flauf]'); k.setAttribute('aria-pressed', an); k.innerHTML = icon(an ? 'halt' : 'los'); k.setAttribute('aria-label', an ? T`Anhalten` : T`Treiben lassen`);
      if (an) { kenntEs(); los(); }
    }
    const kenntEs = () => hol('#fhinweis').classList.add('weg');
    function waehle(d) {
      wahl = d; const k = hol('#fkarte'); k.hidden = !d; k.innerHTML = d ? o.karte(d.e) : '';
      if (d) { v = 0; if (laeuft) treibe(false); }
      bild();
    }
    function zu() {
      if (!offen) return; offen = null;
      cancelAnimationFrame(rahmen); removeEventListener('resize', mass); waechter?.destroy?.(); el.remove(); document.body.classList.remove('faehrt');
      o.zu((tag || start).t, start.t);
    }
    let waechter = null;
    try { if (globalThis.CloseWatcher) { waechter = new CloseWatcher(); waechter.onclose = zu; } } catch (_) {} // Zurück-Taste am Handy

    // Ziehen fährt, Loslassen mit Schwung gleitet weiter, Antippen zeigt einen Eintrag
    el.addEventListener('pointerdown', ev => {
      if (ev.target.closest('button,#fkarte') || zieht) return;
      zieht = { id: ev.pointerId, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: ev.timeStamp, t0: ev.timeStamp, weg: 0, vor: v }; v = 0;
      try { el.setPointerCapture(ev.pointerId); } catch (_) {}
      los();
    });
    el.addEventListener('pointermove', ev => {
      if (!zieht || ev.pointerId !== zieht.id) return;
      const dy = ev.clientY - zieht.y, dt = Math.max(1, ev.timeStamp - zieht.t) / 1000, ds = dy / 90;
      zieht.weg = Math.max(zieht.weg, Math.hypot(ev.clientX - zieht.x0, ev.clientY - zieht.y0)); zieht.y = ev.clientY; zieht.t = ev.timeStamp;
      if (zieht.weg < 8) return;
      kenntEs(); if (laeuft) treibe(false);
      cam = Math.min(max, Math.max(0, cam + ds)); v = v * .6 + ds / dt * .4;
    });
    const lass = ev => {
      if (!zieht || ev.pointerId !== zieht.id) return;
      const z = zieht; zieht = null;
      if (z.weg < 8) { // getippt
        v = 0; if (ev.type !== 'pointerup' || ev.timeStamp - z.t0 > 500) return;
        const r = el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, t = treffer.findLast(q => x >= q.x - 6 && x <= q.x + q.b + 6 && y >= q.y && y <= q.y + q.h);
        return waehle(t && t.d !== wahl ? t.d : null);
      }
      if (ev.timeStamp - z.t > 90) v = 0; // erst angehalten, dann losgelassen
      else if (Math.abs(z.vor) > 3 && Math.sign(z.vor) === Math.sign(v)) v += z.vor * .9; // wer nachschiebt, wird schneller
      v = Math.max(-160, Math.min(160, v)); los();
    };
    el.addEventListener('pointerup', lass); el.addEventListener('pointercancel', lass);
    el.addEventListener('wheel', ev => { ev.preventDefault(); kenntEs(); if (laeuft) treibe(false); v = Math.max(-160, Math.min(160, v - ev.deltaY * .012)); los(); }, { passive: false });
    el.addEventListener('keydown', ev => {
      const n = { ArrowUp: 3, ArrowDown: -3, PageUp: 14, PageDown: -14 }[ev.key];
      if (n) { ev.preventDefault(); kenntEs(); if (laeuft) treibe(false); v = Math.max(-160, Math.min(160, v + n)); los(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); zu(); }
      else if (ev.key === 'Tab') { const l = [...el.querySelectorAll('button')], i = l.indexOf(document.activeElement); ev.preventDefault(); l[(i + (ev.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
    });
    el.addEventListener('click', ev => {
      ev.stopPropagation(); const k = ev.target.closest('button'); if (!k) return;
      if ('fzu' in k.dataset) zu(); else if ('flauf' in k.dataset) treibe(!laeuft);
    });
    addEventListener('resize', mass);
    offen = { zu }; mass(); stand(true); bild(); hol('[data-fzu]').focus({ preventScroll: true }); if (v) los();
  }
  return { baue, tagBei, zeilen, auf, zu: () => offen?.zu(), offen: () => !!offen };
})();
