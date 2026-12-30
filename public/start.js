// Der Bildschirm vor der Anmeldung: links der Linie „symp“, rechts „tide“, wie Körper und Gefühl im Zeitstrahl.
// An der Linie hängt der Mond, so wie er heute steht. Wischen und Mausrad schieben ihn: Steigt er, kommt die Flut, sinkt er, drückt er bei Ebbe die Wellen weg.
// Reines Bild ohne Angaben zur Person. Der Text dazu und das Formular stehen in app.js und anmelden.js. Auch die Webseite zeigt es (website/seite.js)
globalThis.Startbild = (() => {
  const TAU = Math.PI * 2, RUHE = .8;
  let LILA = '#B3A6FF', LICHT = '#DCD5FF', NACHT = '#14113A', MOND = ['#C9BFFF', '#2C2660', '#7060BA']; // Mond: Rand, Schatten, Krater. Die Webseite färbt alles um, siehe farben()
  const nf = hex => globalThis.nf?.(hex) || hex; // Nachtmodus, siehe nacht.js. Auf der Webseite gibt es ihn nicht
  const weich = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))},${a})`;
  const misch = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // 0 ist Neumond, .5 Vollmond: der Winkel zwischen Mond und Sonne, mit den größten Störungen nach Meeus, Astronomical Algorithms, 2. Auflage, Kapitel 25 und 47.
  // Auf etwa eine Viertelstunde genau, geprüft an der Tabelle der NASA (test/mond.test.mjs). Der gleichmäßige Umlauf allein läge bis zu 14 Stunden daneben
  const mondalter = ms => {
    const t = (ms - Date.UTC(2000, 0, 1, 12)) / 864e5 / 36525, sin = g => Math.sin(g * Math.PI / 180);
    const D = 297.8502 + 445267.1115 * t, S = 357.5291 + 35999.0503 * t, M = 134.9634 + 477198.8676 * t, F = 93.2721 + 483202.0175 * t;
    const a = (D + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) + .214 * sin(2 * M) - 2.1 * sin(S) - .114 * sin(2 * F)
      + .059 * sin(2 * D - 2 * M) + .057 * sin(2 * D - S - M) + .053 * sin(2 * D + M) + .046 * sin(2 * D - S) - .041 * sin(S - M) - .035 * sin(D) - .03 * sin(S + M) - .02 * sin(2 * S) + .015 * sin(2 * D - 2 * F)) / 360;
    return a - Math.floor(a);
  };

  // Lage von Mond und Wasser. ort: 0 am Wasser, 1 ganz oben. hub: Stand des Wassers, folgt träge und schwappt nach. woge: wie aufgewühlt es ist
  const anfang = () => ({ ziel: RUHE, ort: 0, tempo: 0, hub: 0, hubTempo: 0, woge: 0, lauf: 0, richtung: 0, weg: 0 });
  function schritt(m, dt) {
    for (; dt > 0; dt -= .008) {
      const h = Math.min(dt, .008), alt = m.ort, kraft = Math.min(1, Math.abs(m.tempo) * .9);
      m.tempo += ((m.ziel - m.ort) * 60 - m.tempo * 13) * h; m.ort += m.tempo * h;
      m.hubTempo += ((m.ort - m.hub) * 16 - m.hubTempo * 2.6) * h; m.hub += m.hubTempo * h;
      m.woge += (kraft - m.woge) * (kraft > m.woge ? 5 : .7) * h;
      m.richtung += (Math.max(-1, Math.min(1, -m.tempo * 3)) - m.richtung) * 6 * h; m.lauf += m.richtung * 8 * h;
      m.weg += Math.max(0, alt - m.ort);
    }
    return m;
  }
  // Wie hoch das Wasser im Abstand d vom Mond steht, s ist die Größe der Reihe (hinten klein, vorn groß)
  function zug(m, d, s) {
    const nah = Math.exp(-((d / 210) ** 2)), ebbe = Math.max(0, Math.min(1.15, 1 - m.hub));
    // Flut: es steigt ihm entgegen. Ebbe: Mulde unter dem Mond, ringsum staut es sich
    return 17 * s * m.hub * nah + (.4 + .5 * s) * ebbe * (30 * Math.exp(-(((d - 285) / 100) ** 2)) - 44 * nah)
      // Wellen laufen vom Mond weg, wenn er sinkt, und zu ihm hin, wenn er steigt
      + s * 15 * m.woge * Math.sin(d / 24 - m.lauf) * Math.exp(-d / 330) * Math.min(1, d / 45);
  }
  // Start der App: Der Mond hängt kurz, dann lässt er los. s ist { wartet, y, tempo }, h die Höhe des Bildes
  const HALT = .2;
  function falle(s, dt, h) { const los = Math.min(dt, Math.max(0, dt - s.wartet)); s.wartet = Math.max(0, s.wartet - dt); s.y += s.tempo * los + 1.4 * h * los * los; s.tempo += 2.8 * h * los; return s; }
  if (!globalThis.document) return { misch, mondalter, anfang, schritt, zug, falle, HALT };

  const wurzel = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)');
  const box = Object.assign(document.createElement('div'), { id: 'start', hidden: true }), c = document.createElement('canvas'), g = c.getContext('2d');
  box.setAttribute('aria-hidden', 'true'); box.append(c); document.querySelector('.sky').after(box);
  const farbe = () => DATEN.stimmen[Math.floor(Math.random() * DATEN.stimmen.length)][1];
  let W, H, wl, m = anfang(), t0 = 0, ab = 0, takte = 0, vorher = 0, ringe = [], perlen = [], naechste = 0, finger = null, scheibe = null, wasser = NACHT, ende = 0, plus = 0, pausiert = false, sturz = null, tropfen = [], versatz = 0;
  const zeit = () => performance.now() / 1000 - versatz, dichte = () => Math.min(devicePixelRatio || 1, 2);
  const ring = o => { ringe.push(o); if (ringe.length > 6) ringe.shift(); };

  // Wasser: Reihen von hinten nach vorn. Kreise auf der Fläche werden in der Schräge zu Ellipsen
  const REIHEN = 13;
  const reihe = k => { const q = k / (REIHEN - 1); return { y: (H - wl) * q ** 1.75, s: .3 + 1.05 * q, z: 420 * (1 - (1 - q) ** 1.5), q }; };
  const wand = (o, X, r, t) => { const alt = t - o.t, d = Math.hypot(X - o.x, (r.z - o.z) * 1.1) - alt * 125; return Math.abs(d) > 90 ? 0 : Math.cos(d / 19) * Math.exp(-((d / 34) ** 2)) * Math.exp(-alt * .55); };
  function hoehe(X, r, k, t) {
    const d = Math.hypot(X, r.z * 1.1), glatt = 1 - .8 * Math.max(0, Math.min(1.15, 1 - m.hub)) * Math.exp(-((d / 210) ** 2));
    let h = r.s * (1 + m.woge * 1.1) * glatt * (5.5 * Math.sin(X * .0125 + t * .55 + k * 1.7) + 3.2 * Math.sin(X * .027 - t * .8 + k * 2.3) + 1.2 * Math.sin(X * .061 + t * 1.3 + k));
    for (const o of ringe) h += o.w * wand(o, X, r, t) * r.s;
    return h + zug(m, d, r.s);
  }
  function meer(t, da) {
    const weite = W > 700 ? 7 : 4; ringe = ringe.filter(o => t - o.t < 6);
    for (let k = 0; k < REIHEN; k++) {
      const r = reihe(k), y = wl + r.y + (1 - da) * (60 + 50 * r.q), kamm = new Path2D(), xs = [], ys = [];
      for (let x = -weite; x <= W + weite; x += weite) { const h = y - hoehe((x - W / 2) / r.s, r, k, t); xs.push(x); ys.push(h); kamm.lineTo(x, h); }
      const flaeche = new Path2D(kamm); flaeche.lineTo(W + 9, H + 9); flaeche.lineTo(-9, H + 9);
      g.globalAlpha = .9; g.fillStyle = wasser; g.fill(flaeche); g.globalAlpha = 1; g.fillStyle = rgba(LILA, .022); g.fill(flaeche);
      g.lineWidth = .8 + .7 * r.q; g.strokeStyle = rgba(LILA, (.62 - .3 * r.q) * da); g.stroke(kamm);
      for (const o of ringe) { // die Farbe des Gefühls läuft mit dem Ring nach außen
        const kraft = Math.exp(-(t - o.t) * .5); g.strokeStyle = rgba(o.f, Math.min(1, kraft * 1.3)); g.lineWidth = 1.2 + 1.1 * r.q; g.beginPath(); let an = false;
        for (let i = 0; i < xs.length; i++) { const hier = Math.abs(wand(o, (xs[i] - W / 2) / r.s, r, t)) > .25 * kraft; if (hier) g[an ? 'lineTo' : 'moveTo'](xs[i], ys[i]); an = hier; }
        g.stroke();
      }
    }
  }
  function mondMalen(k, x, y, r) {
    const alter = mondalter(Date.now()), sch = k.createRadialGradient(x, y, r * .6, x, y, r * 4.6);
    sch.addColorStop(0, rgba(LILA, .42)); sch.addColorStop(.35, rgba(LILA, .12)); sch.addColorStop(.65, rgba(LILA, .03)); sch.addColorStop(1, rgba(LILA, 0)); k.fillStyle = sch; k.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    k.save(); k.beginPath(); k.arc(x, y, r, 0, TAU); k.clip(); k.fillStyle = MOND[1]; k.fillRect(x - r, y - r, 2 * r, 2 * r);
    const l = k.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, nf('#ffffff')); l.addColorStop(1, MOND[0]); k.fillStyle = l;
    const zu = alter < .5, w = Math.cos(alter * TAU); // zunehmend ist rechts hell
    k.beginPath(); k.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !zu); k.ellipse(x, y, Math.abs(w) * r, r, 0, Math.PI / 2, -Math.PI / 2, zu ? w > 0 : w < 0); k.fill();
    for (const [a, b, q] of [[-.34, -.28, .5], [.2, -.45, .3], [.1, .22, .48], [-.45, .38, .28], [.55, .05, .26]]) { const X = x + a * r, Y = y + b * r, f = k.createRadialGradient(X, Y, 0, X, Y, q * r); f.addColorStop(0, rgba(MOND[2], .34)); f.addColorStop(.6, rgba(MOND[2], .2)); f.addColorStop(1, rgba(MOND[2], 0)); k.fillStyle = f; k.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    k.restore();
  }
  function mond(x, y, r, a) { // einmal gezeichnet, danach nur noch verschoben
    const d = dichte(); if (!scheibe) { scheibe = document.createElement('canvas'); scheibe.width = scheibe.height = Math.ceil(r * 10 * d); const k = scheibe.getContext('2d'); k.scale(d, d); mondMalen(k, r * 5, r * 5, r); }
    g.globalAlpha = a; g.drawImage(scheibe, x - r * 5, y - r * 5, r * 10, r * 10); g.globalAlpha = 1;
  }
  const mondOben = () => H * .13, mondUnten = () => H * .635;
  // Lichtstraße unter dem Mond. Steht er tief, ist sie kurz und breit
  function strasse(t, a, x) {
    if (a < .01) return; g.lineCap = 'round'; g.strokeStyle = LICHT;
    for (let i = 0; i < 26; i++) {
      const n = i / 25, y = wl + 5 + (H - wl) * (.3 + .34 * m.ort) * n ** 1.35, fl = Math.sin(i * 2.4 + t * (1.1 + .5 * Math.sin(i))), br = (5 + 26 * n) * (.45 + .55 * Math.abs(fl)) * (1 + m.woge * .8), mitte = x + Math.sin(i * 1.9 + t * .9) * (2 + 13 * n) * (1 + m.woge);
      g.globalAlpha = (.6 - .5 * n) * (.35 + .65 * fl * fl) * a; g.lineWidth = 1 + 1.2 * n; g.beginPath(); g.moveTo(mitte - br, y); g.quadraticCurveTo(mitte, y - 2 - 2 * n, mitte + br, y); g.stroke();
    }
    g.globalAlpha = 1; g.lineCap = 'butt';
  }
  // Was man spürt, fällt vom Mond als Perle ins Meer und wird zur Welle
  function perle(q, x, t) {
    const a = t - q.t, y = q.y + 60 * a + 95 * a * a; if (y >= wl) { ring({ x: 0, z: reihe(1).z, t, f: q.f, w: 17 }); return false; }
    const s = g.createRadialGradient(x, y, 0, x, y, 24), lang = Math.min(70, y - q.y); s.addColorStop(0, rgba(q.f, .6)); s.addColorStop(1, rgba(q.f, 0)); g.fillStyle = s; g.fillRect(x - 24, y - 24, 48, 48);
    const z = g.createLinearGradient(0, y - lang, 0, y); z.addColorStop(0, rgba(q.f, 0)); z.addColorStop(1, q.f); g.fillStyle = z; g.fillRect(x - 1, y - lang, 2, lang);
    g.fillStyle = q.f; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); return true;
  }
  function schreibe(text, x, y, px, seite) { g.font = `600 ${px}px Inter, system-ui, sans-serif`; g.textAlign = seite; if ('letterSpacing' in g) g.letterSpacing = -.045 * px + 'px'; g.fillText(text, x, y); }

  // Der Mond trifft aufs Wasser: Ringe, Spritzer, und die App geht auf
  function platsch(t, x, r) {
    ab = t; m.woge = 1; ring({ x: 0, z: reihe(1).z, t, f: LICHT, w: 26 }); ring({ x: 0, z: reihe(1).z, t: t + .16, f: farbe(), w: 18 });
    for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1; tropfen.push({ x: x + s * r * (.3 + .7 * Math.random()), y: wl, vx: s * W * (.05 + .3 * Math.random()), vy: -H * (.3 + .45 * Math.random()), r: 1.5 + 2.5 * Math.random(), f: i % 3 ? LICHT : farbe() }); }
    wurzel.classList.replace('startfall', 'startauf');
  }
  function spritze(dt) {
    tropfen = tropfen.filter(q => { q.vy += 1.9 * H * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > wl + 12) return false; g.fillStyle = q.f; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); return true; });
  }

  function bild() {
    // Zeichnet die App nebenher ihre Einträge, stockt das Bild. Der Sturz hält dann kurz an, statt zu springen
    if (sturz) versatz += Math.max(0, zeit() - vorher - .05);
    const t = zeit(), dt = Math.min(.05, t - vorher), dauer = sturz ? .9 : 1.25;
    if (sturz && ab && t - ab > 1.1) return aus();
    const ruhig = still.matches, da = ruhig ? 1 : 1 - (1 - Math.min(1, (t - t0) / 1.7)) ** 3, e = ab ? weich((t - ab) / dauer) : 0, d = dichte();
    if (sturz && !ab) { falle(sturz, dt, H); m.ort = m.ziel = Math.max(0, (mondUnten() - sturz.y) / (mondUnten() - mondOben())); m.tempo = -sturz.tempo / (mondUnten() - mondOben()); }
    if (ruhig) m.ort = m.hub = m.ziel; else schritt(m, dt); vorher = t;
    if (!sturz && m.weg > .16) { m.weg = 0; ring({ x: 0, z: reihe(1).z, t, f: LICHT, w: 8 + 12 * m.woge }); }
    if (ab || sturz) { wasser = getComputedStyle(wurzel).getPropertyValue('--bg').trim() || wasser; plus ||= document.querySelector('.plus')?.getBoundingClientRect().top + 25 || 0; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const px = Math.min(W * .152, 108), r = Math.min(W * .064, 38), x = W / 2, fort = 1 - weich(e * 2.2), y = H * .345;
    wl = H * (.63 - .145 * m.hub); wl += e * (H - 150 - wl);
    let my = mondUnten() + (mondOben() - mondUnten()) * m.ort; my += e * ((plus || H - 125) - my);
    if (sturz) { if (!ab && sturz.y >= wl - r * .3) platsch(t, x, r); my = ab ? wl + r * (2.3 * weich((t - ab) / .35) - .3) : sturz.y; } // danach geht er unter
    const platz = r * 1.12 * weich(1.6 * Math.max(0, 1 - Math.abs(my - (y - px * .28)) / (r + px * .75))); // das Wort macht dem Mond Platz
    if (!ruhig && !e && !sturz && t > naechste) { if (m.ort > .3) perlen.push({ t, y: my, f: farbe() }); naechste = t + 1.7 + Math.random() * 1.2; }
    const l = g.createLinearGradient(0, 0, 0, wl); l.addColorStop(0, rgba(nf('#ffffff'), 0)); l.addColorStop(.25, rgba(nf('#ffffff'), .5)); l.addColorStop(1, rgba(nf('#ffffff'), .75));
    g.globalAlpha = 1 - e; g.strokeStyle = l; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, (wl + 12) * da); g.stroke(); g.globalAlpha = 1;
    perlen = perlen.filter(q => perle(q, x, t));
    if (sturz) mond(x, my, r, ab ? 1 - weich((t - ab) / .5) : 1); else if (!e) mond(x, my, r, 1);
    meer(t, da); if (tropfen.length) spritze(dt); strasse(t, da * fort * weich(m.ort * 3), x);
    if (e && !sturz) mond(x, my, r, 1 - weich((e - .7) / .3)); // beim Anmelden sinkt er hinab zum Plus
    const luft = Math.max(px * .2, platz) + (1 - da) * 30 + e * 90; g.globalAlpha = da * fort; g.fillStyle = nf('#ffffff');
    schreibe('symp', x - luft - px * .045, y, px, 'right'); schreibe('tide', x + luft, y, px, 'left');
    if (sturz) return;
    // Unten ruhiger, damit das Formular gut lesbar ist
    const u = g.createLinearGradient(0, H - 330, 0, H - 90); u.addColorStop(0, rgba(NACHT, 0)); u.addColorStop(1, rgba(NACHT, .82)); g.globalAlpha = 1 - e; g.fillStyle = u; g.fillRect(0, H - 330, W, 330); g.globalAlpha = 1;
  }
  function takt() { takte = 0; if (box.hidden || pausiert) return; bild(); if (!still.matches) takte = requestAnimationFrame(takt); }
  const los = () => { if (!takte) takte = requestAnimationFrame(takt); };
  function mass() { const d = dichte(); W = innerWidth; H = box.clientHeight || innerHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); scheibe = null; }

  const offen = () => !box.hidden && !ab && !sturz, KLASSEN = ['startweg', 'startfall', 'startauf'];
  function an() {
    if (offen()) return; // Sprache gewechselt oder nochmal gezeichnet, das Bild läuft weiter
    clearTimeout(ende); ab = plus = 0; sturz = null; tropfen = []; ringe = []; perlen = []; finger = null; m = anfang(); wasser = NACHT; t0 = vorher = zeit(); naechste = t0 + 1.8;
    wurzel.classList.remove(...KLASSEN); box.hidden = false; mass(); wl = H * .63; los();
  }
  const aus = () => { clearTimeout(ende); box.hidden = true; ab = 0; sturz = null; tropfen = []; perlen = []; ringe = []; c.width = c.height = 0; scheibe = null; wurzel.classList.remove(...KLASSEN); };
  // Angemeldet: Das Bild liegt noch kurz über der App und geht in sie über
  function weg() { if (!offen()) return; if (still.matches) return aus(); ab = zeit(); finger = null; wurzel.classList.add('startweg'); ende = setTimeout(aus, 1650); }

  // Die App geht auf: Der Mond fällt ins Meer, und dahinter kommt die Timeline hervor. Hing er schon beim Laden da, fällt er von dort.
  // Antippen oder eine Taste überspringt es. Ist er untergegangen, geht jeder Tipp schon an die App
  function fall() {
    if (still.matches) return aus(); if (ab || sturz) return;
    if (!offen()) { an(); m.ort = m.hub = m.ziel; t0 -= 9; }
    sturz = { wartet: HALT, y: mondUnten() + (mondOben() - mondUnten()) * m.ort, tempo: 0 }; finger = null; perlen = [];
    wurzel.classList.add('startfall'); clearTimeout(ende); ende = setTimeout(aus, 5000); // falls das Fenster im Hintergrund nicht zeichnet
  }
  const ueberspringe = () => { if (sturz && !ab) aus(); };
  c.addEventListener('click', ueberspringe); addEventListener('keydown', ueberspringe);

  // Für die Webseite: Dort folgt der Mond dem Scrollen, und das Bild steht still, solange es niemand sieht
  const stelle = o => { m.ziel = Math.max(0, Math.min(1, o)); }, pause = ja => { pausiert = ja; if (!ja && offen()) los(); };

  // Die Webseite färbt das Bild wie die App den Himmel je Zyklusphase: Grundfarbe und Akzent, beide als #RRGGBB
  function farben(nacht, akzent) { NACHT = wasser = nacht; LILA = akzent; LICHT = misch(akzent, nf('#ffffff'), .55); MOND = [misch(akzent, nf('#ffffff'), .3), misch(nacht, akzent, .15), misch(nacht, akzent, .58)]; scheibe = null; if (still.matches && offen()) los(); }

  const TAGFARBEN = [LILA, LICHT, NACHT, MOND];
  addEventListener('nachtwechsel', () => { if (Nacht.stufe()) return farben(nf('#14113A'), nf('#B3A6FF')); [LILA, LICHT, NACHT, MOND] = TAGFARBEN; wasser = NACHT; scheibe = null; if (still.matches && offen()) los(); });

  const schiebe = d => { m.ziel = Math.max(0, Math.min(1, m.ziel - d / (mondUnten() - mondOben()))); if (still.matches) los(); };
  addEventListener('wheel', ev => { if (offen() && !ev.ctrlKey && !document.querySelector('dialog[open]')) schiebe(Math.max(-90, Math.min(90, ev.deltaY * (ev.deltaMode ? 24 : 1))) * .55); }, { passive: true });
  c.addEventListener('pointerdown', ev => { if (ev.isPrimary && !ev.button && offen()) { c.setPointerCapture(ev.pointerId); finger = { y: ev.clientY, von: ev.clientY, x: ev.clientX, weit: false }; } });
  c.addEventListener('pointermove', ev => { if (!finger || !ev.isPrimary) return; if (Math.hypot(ev.clientX - finger.x, ev.clientY - finger.von) > 6) finger.weit = true; if (finger.weit) schiebe(ev.clientY - finger.y); finger.y = ev.clientY; });
  // Angetippt: im Wasser ein Ring, darüber fällt eine Perle
  c.addEventListener('pointerup', ev => {
    if (finger && !finger.weit && !still.matches) {
      if (ev.offsetY < wl) perlen.push({ t: zeit(), y: ev.offsetY, f: farbe() });
      else { let k = 0; while (k < REIHEN - 1 && wl + reihe(k + 1).y < ev.offsetY) k++; const r = reihe(k); ring({ x: (ev.clientX - W / 2) / r.s, z: r.z, t: zeit(), f: farbe(), w: 13 }); }
    }
    finger = null;
  });
  c.addEventListener('pointercancel', () => { finger = null; });
  // Die Bildschirmtastatur verkleinert manche Fenster, davon soll das Bild nicht springen
  addEventListener('resize', () => { if (offen() && (innerWidth !== W || !wurzel.classList.contains('tippt'))) { mass(); los(); } });
  document.fonts?.load('600 80px Inter', 'Symptide').then(() => { if (offen()) los(); }, () => {});
  return { an, weg, fall, aus, offen, stelle, pause, farben, misch, RUHE, mondalter, anfang, schritt, zug, falle, HALT };
})();
