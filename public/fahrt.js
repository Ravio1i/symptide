// Drift: eine Fahrt durch die eigene Vergangenheit, gezeichnet als Gezeiten. Jeder Tag ist eine Welle, die auf einen zurollt.
// Ihre Höhe ist der Aufruhr des Tages (DATEN.aufruhr): Ein ruhiger, guter Tag ist eine flache, glatte Welle, in der sich der Mond spiegelt,
// ein heftiger türmt sich auf, wird kabbelig und trägt Gischt. Unter jeder Beschwerde steht ein eigener Berg, Körper links, Gefühl rechts.
// Der Kamm trägt die Farbe des Gefühls, die Stimmung steht als Mond darüber, Essen und Medizin sind kleine Lichter in der Mitte.
// Was jemand dazugeschrieben hat, steht als Stern am Himmel über seinem Tag, ein feiner Faden führt zur nächsten Notiz
// Wörter gibt es wenige: je Seite die zwei schwersten Lichter des vordersten Tages. Alles Weitere zeigt das Antippen
// baue() legt nur die Strecke fest und läuft auch ohne Browser. auf() zeichnet sie auf eine Leinwand, ohne fremde Bibliothek
globalThis.Fahrt = (() => {
  const Z = Zyklus, D = DATEN, ABSTAND = .36, VORN = .2, WEIT = 7.5, BODEN = .7, MUTE = '#D5D1EC', STERN = '#FFE9B8', STERNNAH = 2.2, TREIBEN = .06, EILE = 8;
  // Notizen verteilen sich fest nach Tag und Nummer, damit ein Stern bei jeder Fahrt am selben Platz steht. In der Mitte ist der Mond
  const streu = n => { const x = Math.abs(Math.sin(n) * 43758.5); return x - Math.floor(x); }, sternX = (z, i) => { const w = streu(z * 12.9 + i * 4.1); return (w < .5 ? -1 : 1) * (.24 + (w * 2 % 1) * .5); };
  const ort = e => e.kind === 'stimmung' ? 'o' : ['symptom', 'stuhl', 'unslip'].includes(e.kind) ? e.side === 'g' ? 'g' : 'k' : 'u';

  // log: Einträge aufsteigend nach Zeit. marken: { Tag: Text }, etwa der Beginn einer Periode.
  // s ist der Weg von Jetzt aus in die Vergangenheit, je Tag eine Welle. Tage ohne Eintrag gibt es nicht, eine lange Pause
  // rückt die nächste Welle nur ein Stück weiter weg. x liegt zwischen -1 (ganz links) und 1, der Tag läuft von der Mitte nach außen
  function baue(log, marken = {}) {
    const je = {}, tage = [];
    for (const e of log) (je[Z.tag(e.t)] ||= []).push(e);
    for (const t of Object.keys(marken)) je[t] ||= [];
    let s = VORN, vor = null;
    for (const t of Object.keys(je).sort().reverse()) {
      const l = je[t], pause = vor ? Z.abstand(t, vor) - 1 : 0, nach = { k: [], g: [], u: [], o: [] }, lichter = [], r = D.aufruhr(l), laune = l.findLast(e => e.kind === 'stimmung')?.level || null;
      // Nur was belastet, hebt einen Berg. Gutes und Unauffälliges liegt als Licht auf der Welle
      const berg = n => n ? (.06 + n * .055) * (.7 + .5 * r) : 0;
      // Gleiches steht nur einmal da: ein Licht je Beschwerde oder Gefühl, wie oft auch immer es am Tag eingetragen wurde.
      // e ist der schwerste Eintrag der Gruppe, jeder weitere hebt den Berg noch ein wenig
      const gruppen = o => { const m = new Map(); for (const e of nach[o]) { const k = e.kind === 'unslip' ? 'unslip' : e.kind + '|' + (e.kind === 'stuhl' ? '' : e.name); m.set(k, [...m.get(k) || [], e]); } return [...m.values()]; };
      const licht = (es, o, j, x) => { const lasten = es.map(e => D.last(e, laune)), n = Math.max(...lasten); return { e: es[lasten.lastIndexOf(n)], es, ort: o, reihe: j, x, hoch: o === 'u' ? 0 : berg(Math.min(3.6, n + (n ? .3 * (es.length - 1) : 0))) }; };
      if (vor) s += ABSTAND + Math.min(.3, pause * .04);
      for (const e of l) if (e.kind !== 'notiz') nach[ort(e)].push(e);
      for (const o of ['k', 'g']) {
        const g = gruppen(o), neu = g.map((es, j) => licht(es, o, j, (o === 'k' ? -1 : 1) * (.16 + (j + .5) / Math.max(g.length, 3) * .8)));
        // Ein Wort bekommen je Seite nur die zwei, die am schwersten wiegen. Alles andere zeigt sich beim Antippen
        [...neu].filter(l => l.e.kind !== 'unslip').sort((a, b) => b.hoch - a.hoch || b.es.length - a.es.length).slice(0, 2).forEach(l => { l.wort = true; });
        lichter.push(...neu);
      }
      gruppen('u').forEach((es, j, g) => lichter.push(licht(es, 'u', j, (j - (g.length - 1) / 2) * .07)));
      tage.push({ t, s, nr: tage.length, pause, l, r, marke: marken[t] || '', lichter, mond: nach.o.at(-1) || null, sterne: [], gipfel: .1 * r + .05 * r * r + Math.max(0, ...lichter.map(x => x.hoch)) });
      // Der Platz hängt am Datum, nicht an der Zählung: Ein neuer Tag verschiebt die alten Sterne nicht
      const tag = tage.at(-1), z = Date.parse(t) / 864e5; // in UTC, so stehen die Sterne in jeder Zeitzone gleich
      // Zwei Sterne eines Tages halten Abstand, sonst sähen sie aus wie einer. Bei sehr vielen Notizen gewinnt der weiteste Platz
      l.filter(e => e.note).forEach((e, i) => {
        let x = 0, frei = -1; for (let k = 0; k < 40 && frei < .14; k++) { const n = sternX(z, i + k * 31), f = Math.min(9, ...tag.sterne.map(s => Math.abs(s.x - n))); if (f > frei) { frei = f; x = n; } }
        tag.sterne.push({ e, es: [e], tag, stern: true, x, y: .14 * streu(z * 7.7 + i * 2.3) });
      });
      vor = t;
    }
    return { tage, ende: s };
  }
  // Was der Finger trifft: das zuletzt Gemalte. Liegen dort mehrere Sterne, der nächste
  function getroffen(l, x, y) {
    const da = l.filter(q => x >= q.x - 6 && x <= q.x + q.b + 6 && y >= q.y && y <= q.y + q.h), t = da.at(-1), weit = q => Math.hypot(x - q.x - q.b / 2, y - q.y - q.h / 2);
    return t?.d.stern ? da.filter(q => q.d.stern).reduce((a, q) => weit(q) < weit(a) ? q : a) : t;
  }
  // Höhe der Welle an der Stelle x. Je mehr Aufruhr (tag.r), desto höher die See, desto stärker die Dünung
  // und desto spitzer die kleinen Kämme darauf. Dazu ein Berg unter jeder Beschwerde.
  // woge schiebt die Dünung weiter, so rollt die Welle während der Fahrt
  function hoehe(tag, x, woge = 0) {
    const r = tag.r, spitz = 1 - Math.abs(Math.sin(x * 9.5 + tag.nr * 2.3 + woge * 1.3));
    let y = .05 * r + (.012 + .05 * r) * Math.sin(x * 3.1 + tag.nr * 1.7 + woge) + (.006 + .02 * r) * Math.sin(x * 7.3 + tag.nr - woge * 1.6) + .05 * r * r * spitz * Math.sqrt(spitz);
    for (const l of tag.lichter) if (l.hoch) { const q = (x - l.x) / .085; if (q > -3 && q < 3) y += l.hoch * Math.exp(-q * q); }
    return y;
  }
  // Erster Tag ab s, und der Tag, dessen Welle zuletzt vor s lag
  const ab = (l, s) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (l[m].s < s) a = m + 1; else b = m; } return a; };
  const tagBei = (tage, s) => tage[Math.max(0, ab(tage, s + 1e-6) - 1)];
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), mix = (a, b, p) => a.map((x, i) => Math.round(x * p + b[i] * (1 - p)));
  const css = (f, a = 1) => `rgba(${f[0]},${f[1]},${f[2]},${a})`, grenze = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const SCHRIFT = g => `${g > 12 ? 600 : 500} ${g}px Inter,system-ui,sans-serif`;
  const I = { zu: 'M6 6l12 12M18 6L6 18', los: 'M8 5.5v13l11-6.5z', halt: 'M8 5v14M16 5v14' };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  let offen = null;

  // o: was die Oberfläche beisteuert, siehe drift() in app.js
  function auf(o) {
    if (offen) return;
    const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, { tage, ende } = baue(o.log, o.marken), max = Math.max(0, ende - VORN + .06);
    const el = document.createElement('div'); el.id = 'fahrt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T`Drift`);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><header><div><h1 class="h1" id="ftag"></h1><div class="lab ac" id="fphase"></div></div><button type="button" class="rund" data-fzu aria-label="${T`Drift verlassen`}">${icon('zu')}</button></header>
    <div class="funten"><div class="card infos" id="fkarte" hidden></div><p class="cap" id="fhinweis">${T`Zieh nach unten, um in die Vergangenheit zu fahren.`}<br>${T`Ruhige Tage sind flache Wellen, heftige türmen sich auf.`}</p><button type="button" class="flauf" data-flauf aria-pressed="false" aria-label="${T`Treiben lassen`}">${icon('los')}</button></div>`;
    document.body.append(el); document.body.classList.add('faehrt');
    const cv = el.querySelector('canvas'), c = cv.getContext('2d', { alpha: false }), hol = s => el.querySelector(s);
    const start = tage.find(x => x.t <= o.start) || tage[tage.length - 1];
    let b = 0, h = 0, dpr = 1, F = 300, hor = 300, cx = 150, W = 180, cam = Math.min(max, Math.max(0, start.s - VORN)), v = 0, zieht = null, laeuft = false, rahmen = 0, zuletzt = 0, tag = null, gefaerbt = null, wahl = null, treffer = [], kopfUnten = 100, woge = 0, schwenk = 0, neig = 0, grund = null;
    if (!ruhig && cam > .3) { cam -= .25; v = .4; }

    const sterne = Array.from({ length: 150 }, () => ({ x: Math.random() * 10 - 5, y: Math.random() * 5 - 4.6, z: Math.random() * 24, g: Math.random() < .25 ? 1.6 : 1 }));
    // Farben eines Tages: Grund und Akzent aus seiner Phase. Der Kamm trägt wie die Wellen der Timeline das letzte Gefühl des Tages, der Mond die Stimmung
    const stil = t => t.stil ||= (() => { const [bg, ac, glow] = o.farben(t.t, t.l); return { hex: [bg, ac, glow], bg, ac, kamm: glow, mond: t.mond ? o.stimmen[t.mond.level - 1][1] : glow }; })();
    const scheine = {};
    const schein = hex => scheine[hex] ||= (() => {
      const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = k.height = 128;
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64), f = rgb(hex); g.addColorStop(0, css(f, .5)); g.addColorStop(.45, css(f, .16)); g.addColorStop(1, css(f, 0));
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return k;
    })();
    const kuerze = (n, max) => n.length > max ? n.slice(0, max - 1).trimEnd() + '…' : n;
    // Texte eines Tages, erst wenn er nah genug ist
    const fertig = t => t.text !== undefined ? t : (() => {
      t.text = o.tagText(t.t); t.ptext = t.pause > 0 ? o.pause(t.pause) : '';
      for (const l of t.lichter) if (l.wort) l.name = kuerze(o.wort(l.e), 18) + (l.es.length > 1 ? ' ×' + l.es.length : '');
      // Namen, die sich decken würden, rücken eine Zeile höher
      t.zeilen = 0; c.font = SCHRIFT(13);
      for (const seite of ['k', 'g']) {
        const belegt = [];
        for (const l of t.lichter.filter(x => x.ort === seite && x.wort)) {
          const halb = c.measureText(l.name).width / 2, x = Math.max(8 + halb, Math.min(b - 8 - halb, cx + l.x * W));
          let z = 0; while (belegt.some(q => q[0] === z && x - halb < q[2] + 10 && x + halb > q[1] - 10)) z++;
          belegt.push([z, x - halb, x + halb]); l.lx = x; l.zeile = z; t.zeilen = Math.max(t.zeilen, z + 1);
        }
        t['first' + seite] = Math.max(0, ...t.lichter.filter(x => x.ort === seite).map(x => x.hoch));
      }
      if (t.mond) { const [augen, mund] = o.gesicht(t.mond.level); t.augen = new Path2D(augen); t.mund = new Path2D(mund); t.mname = o.wort(t.mond); }
      return t;
    })();
    const schreib = (text, x, y, g, farbe, a, an = 'center') => { if (a <= 0) return; c.globalAlpha = a; c.font = SCHRIFT(g); c.textAlign = an; c.fillStyle = farbe; c.fillText(text, x, y); };

    function mass() {
      dpr = Math.min(2, devicePixelRatio || 1); b = el.clientWidth; h = el.clientHeight;
      cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr); F = Math.min(b, 520) * .87; W = Math.min(b, 520) / 2 - 14; hor = h * .3; cx = b / 2; for (const t of tage) t.text = undefined; bild();
    }

    // Raum: Zum Horizont hin laufen die Wellen auf einen Fluchtpunkt zusammen, und nahe schwenken stärker als ferne
    const breit = d => W * (.46 + .54 * Math.min(1.25, .7 / d)), mitte = d => cx + schwenk * .7 / d;
    // unten: bis wohin der Körper gefüllt wird. Was die nächste Welle ohnehin zudeckt, wird nicht gemalt. vt, vd: die Welle davor
    function welle(t, d, a, unten, vt, vd) {
      const s = stil(t), y0 = hor + BODEN * F / d, m = F / Math.max(d, .62), nah = grenze((1.02 - d) / .16) * grenze((d - .5) / .1), mondA = t.mond ? grenze((2 - d) / .5) * grenze((d - .5) / .1) : 0, gr = Math.min(1.25, .7 / d), schritt = d > 3 ? 14 : d > 1.4 ? 9 : 6;
      const Wd = breit(d), mx = mitte(d), kamm = rgb(s.kamm);
      // Körper der Welle deckt alles dahinter zu, der Kamm leuchtet im Gefühl des Tages
      c.globalAlpha = Math.min(1, a * 1.6); c.beginPath(); c.moveTo(-4, unten);
      for (let px = -4; px <= b + schritt; px += schritt) c.lineTo(px, y0 - hoehe(t, (px - mx) / Wd, woge) * m);
      c.lineTo(b + schritt, unten); c.closePath(); c.fillStyle = s.bg; c.fill();
      c.globalAlpha = a;
      if (d < 3.4) {
        // Licht von oben: der Hang unter dem Kamm ist hell, zum Tal hin fällt er in den Schatten der nächsten Welle
        const oben = y0 - (t.gipfel + .05) * m, tal = Math.min(unten, y0 + .5 * m), lauf = c.createLinearGradient(0, oben, 0, tal), k = (y0 - oben) / (tal - oben);
        lauf.addColorStop(0, css(kamm, .3)); lauf.addColorStop(Math.min(.98, k + .12), css(kamm, .1)); lauf.addColorStop(1, 'rgba(3,2,14,.42)');
        c.fillStyle = lauf; c.fill();
        // Netz über die Fläche: Linien laufen vom Kamm nach vorn zur nächsten Welle
        if (vt && d < 2.4) {
          const Wv = breit(vd), mv = mitte(vd), yv = hor + BODEN * F / vd, mvh = F / Math.max(vd, .62);
          c.strokeStyle = css(kamm, .16); c.lineWidth = 1; c.beginPath();
          const netz = Math.max(1.8, .2 * Math.ceil((b / 2 + 40) / Math.min(Wd, Wv) / .2)); // bis an den Rand des Fensters
          for (let x = -netz; x <= netz + .01; x += .2) { c.moveTo(mx + x * Wd, y0 - hoehe(t, x, woge) * m); c.lineTo(mv + x * Wv, yv - hoehe(vt, x, woge) * mvh); }
          c.stroke();
        }
        c.beginPath(); for (let px = -4; px <= b + schritt; px += schritt) c.lineTo(px, y0 - hoehe(t, (px - mx) / Wd, woge) * m);
        if (d < 1.9) { c.strokeStyle = css(kamm, .22); c.lineWidth = Math.min(9, 5 / d); c.lineJoin = 'round'; c.stroke(); }
        // Stille See spiegelt den Mond, raue trägt Gischt auf den Kämmen
        if (t.mond && t.r < .4 && d < 2.2) { const R = 34 * gr; c.globalAlpha = a * (.4 - t.r) * 1.1; c.drawImage(schein(s.mond), mx - R, y0 - hoehe(t, 0, woge) * m + 2, R * 2, R * 5); c.globalAlpha = a; }
        if (t.r > .45 && d < 2.6) {
          c.fillStyle = '#fff'; c.globalAlpha = a * (t.r - .45) * 1.5; const g = Math.max(.7, 1.1 / d); c.save(); c.beginPath();
          for (let i = -14; i <= 14; i++) { const x = (i + .5 * Math.sin(i * 7.1 + t.nr)) / 11, px = mx + x * Wd; if (px < -5 || px > b + 5) continue; const y = y0 - hoehe(t, x, woge) * m - 3 * g - (i * i * 7 + t.nr * 3) % 5 * g; c.moveTo(px + g, y); c.arc(px, y, g, 0, 7); c.moveTo(px + 6 * g, y - 3 * g); c.arc(px + 5 * g, y - 3 * g, g * .7, 0, 7); }
          c.fill(); c.restore(); c.globalAlpha = a;
          c.beginPath(); for (let px = -4; px <= b + schritt; px += schritt) c.lineTo(px, y0 - hoehe(t, (px - mx) / Wd, woge) * m);
        }
      } else { c.beginPath(); for (let px = -4; px <= b + schritt; px += schritt) c.lineTo(px, y0 - hoehe(t, (px - mx) / Wd, woge) * m); }
      c.strokeStyle = t.marke ? '#FF9DB0' : s.kamm; c.lineWidth = Math.max(.8, Math.min(2.6, 2.2 / d)); c.lineJoin = 'round'; c.stroke();
      if (nah || mondA) fertig(t);
      c.textBaseline = 'middle';
      // Lichter auf den Bergen, die Namen stehen darüber
      for (const l of t.lichter) {
        const x = mx + l.x * Wd, y = y0 - hoehe(t, l.x, woge) * m - Math.min(7, 4 / d), lv = l.e.kind === 'symptom' && l.e.level || 2, hell = l.ort === 'g' ? s.ac : l.ort === 'k' ? '#ffffff' : MUTE, r = l.ort === 'u' ? Math.max(1, Math.min(3.2, 1.9 / d)) : Math.max(1.2, Math.min(7, (1.6 + lv) / d));
        c.globalAlpha = a * (l.ort !== 'u' && lv === 1 ? .6 : 1);
        if (lv === 3 && l.ort !== 'u' || wahl === l) { const R = Math.min(34, 24 / d); c.drawImage(schein(hell), x - R, y - R, R * 2, R * 2); }
        c.fillStyle = hell; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        if (wahl === l) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.stroke(); }
        if (!nah) continue;
        if (l.wort) {
          const ly = y0 - (t['first' + l.ort] + .05) * m - 24 - l.zeile * 16, lx = l.lx + (x - cx - l.x * W) * .6;
          if (y - ly > 26) { c.globalAlpha = nah * a * .3; c.strokeStyle = hell; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - r - 4); c.lineTo(lx, ly + 10); c.stroke(); }
          schreib(l.name, lx, ly, 13, lv === 1 ? MUTE : '#fff', nah * a);
        }
        l.tag = t; treffer.push({ d: l, x: x - 22, y: y - 36, b: 44, h: 58 });
      }
      // Der Mond: die Stimmung des Tages. Von fern ein Licht, dann ein Gesicht, ganz nah mit Notiz
      if (t.mond && !mondA && d < 6) { const y = y0 - (t.gipfel + .1) * m - 6 / d, R = Math.min(26, 13 / d); c.globalAlpha = a; c.drawImage(schein(s.mond), mx - R, y - R, R * 2, R * 2); c.fillStyle = s.mond; c.beginPath(); c.arc(mx, y, Math.max(1, 2.6 / d), 0, 7); c.fill(); }
      if (mondA) {
        const y = y0 - (t.gipfel + .05) * m - 30 - t.zeilen * 16 - 46 * gr;
        c.setTransform(dpr * gr, 0, 0, dpr * gr, dpr * mx, dpr * y); c.globalAlpha = mondA * a;
        c.drawImage(schein(s.mond), -60, -60, 120, 120); c.fillStyle = s.mond; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill();
        if (wahl?.e === t.mond) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 18.5, 0, 7); c.stroke(); }
        c.save(); c.scale(.75, .75); c.translate(-20, -20); c.strokeStyle = c.fillStyle = '#0E1A24'; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.stroke(t.augen); c.stroke(t.mund); c.restore();
        if (nah) {
          schreib(t.mname, 0, 31, 13, '#fff', nah * a);
          treffer.push({ d: t.mlicht ||= { e: t.mond, es: [t.mond], s: t.s, tag: t }, x: mx - 26 * gr, y: y - 22 * gr, b: 52 * gr, h: 64 * gr });
        }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (!nah) return;
      // Im Körper der Welle: links der Tag, in der Mitte, was es zu essen und zu nehmen gab
      schreib(t.text, 16, y0 + 20 * gr, 12, '#fff', nah * a * .9, 'left');
      if (t.ptext) schreib(t.ptext, 16, y0 + 37 * gr, 11, MUTE, nah * a * .8, 'left');
      if (t.marke) schreib(t.marke, mx, y0 + 46 * gr, 12, '#FF9DB0', nah * a * .9);
      if (t === tage[tage.length - 1]) schreib(T`Hier beginnt, was du eingetragen hast.`, cx, Math.max(kopfUnten + 24, hor - 40), 13, MUTE, nah * a);
    }

    const sternOrt = (n, d) => [mitte(d) + n.x * breit(d), hor - (n.y * F * .8 + F * .115) / Math.max(d, .62) - 14];
    function sternbild(t, d, klar, i) {
      const a = klar * grenze((d - .5) / .12); if (a <= 0 || !t.sterne.length) return;
      let naechste = null; for (let j = i + 1; j < Math.min(tage.length, i + 9) && !naechste; j++) naechste = tage[j].sterne[0];
      if (naechste) { const [x, y] = sternOrt(t.sterne.at(-1), d), [x2, y2] = sternOrt(naechste, naechste.tag.s - cam + .5); c.globalAlpha = a * .32; c.strokeStyle = STERN; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); }
      for (const n of t.sterne) {
        const [x, y] = sternOrt(n, d), r = Math.max(1.8, Math.min(10, 6.5 / d)), R = r * (wahl === n ? 5 : 3.4); c.globalAlpha = a; c.drawImage(schein(STERN), x - R, y - R, R * 2, R * 2);
        c.fillStyle = '#FFF6DF'; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
        if (d < STERNNAH) treffer.push({ d: n, x: x - 16, y: y - 22, b: 32, h: 44 });
      }
    }

    function bild() {
      if (!b) return;
      const eile = ruhig ? 0 : Math.min(1.6, Math.abs(v) * .5);
      // Der Himmel wird hier gemalt und wechselt weich von Phase zu Phase. Die Seite dahinter bleibt in Ruhe, das hält die Fahrt flüssig
      const ziel = rgb(stil(tag || tagBei(tage, cam + VORN + .12)).bg); grund ||= ziel; grund = grund.map((x, i) => Math.abs(ziel[i] - x) < .6 ? ziel[i] : x + (ziel[i] - x) * .09);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = css(grund.map(Math.round)); c.fillRect(0, 0, b, h);
      // Sterne ziehen vorbei, bei schneller Fahrt als Striche
      c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round';
      for (const st of sterne) {
        const d = ((st.z - cam * 4) % 24 + 24) % 24 + .25, x = cx + st.x * F / d, y = hor + st.y * F / d;
        if (x < -20 || x > b + 20 || y < -20 || y > h + 20) continue;
        c.globalAlpha = grenze(1 - d / 24) * grenze(d / 1.5) * .85;
        if (eile > .04) { const d2 = d + eile; c.lineWidth = st.g; c.beginPath(); c.moveTo(x, y); c.lineTo(cx + st.x * F / d2, hor + st.y * F / d2); c.stroke(); } else c.fillRect(x, y, st.g, st.g);
      }
      // Wellen von fern nach nah. Sie wogen mit der Fahrt und schwenken leicht mit dem Finger
      woge = ruhig ? 0 : cam * 5; schwenk = ruhig ? 0 : Math.sin(cam * 1.1) * 7 + neig;
      treffer = [];
      const von = ab(tage, cam - .5 + .4), bis = ab(tage, cam - .5 + WEIT);
      const klar = d => grenze((WEIT - d) / (WEIT * .65)) * grenze((d - .4) / .16);
      for (let i = bis - 1; i >= von; i--) {
        const t = tage[i], d = t.s - cam + .5, vorn = i > von ? tage[i - 1].s - cam + .5 : 0;
        sternbild(t, d, klar(d), i);
        welle(t, d, klar(d), vorn && klar(vorn) >= .62 ? Math.min(h + 4, hor + (BODEN + .09) * F / vorn + 4) : h + 4, vorn ? tage[i - 1] : null, vorn);
      }
      c.globalAlpha = 1;
    }

    // Kopfzeile und Himmel folgen dem Tag, in dem man gerade ist. Bei sehr schneller Fahrt wechselt die Farbe nicht bei jedem Ring
    function stand(sicher) {
      const t = tagBei(tage, cam + VORN + .12);
      if (t !== tag) { tag = t; const [titel, phase] = t.kopf ||= o.kopf(t.t); hol('#ftag').textContent = titel; hol('#fphase').textContent = phase; hol('#fphase').style.color = stil(t).ac; }
      // Die Farben der Seite ziehen erst nach, wenn die Fahrt steht
      if (sicher && tag !== gefaerbt) { gefaerbt = tag; o.faerbe(stil(tag).hex); }
      if (wahl && Math.abs((wahl.tag || wahl).s - cam - VORN) > (wahl.stern ? STERNNAH - .4 : .55)) waehle(null);
    }
    function takt(jetzt) {
      rahmen = 0; const dt = Math.min(.05, (jetzt - zuletzt) / 1000 || .016); zuletzt = jetzt;
      if (!zieht) {
        if (laeuft && Math.abs(v) < TREIBEN * 1.6) v += (TREIBEN - v) * Math.min(1, dt * 2); else v *= Math.exp(-dt * (Math.abs(v) > 1 ? .8 : 1.6));
        cam += v * dt; neig *= Math.exp(-dt * 3);
        if (cam <= 0 || cam >= max) { cam = Math.min(max, Math.max(0, cam)); v = 0; if (laeuft) treibe(false); }
      }
      const z = grund && rgb(stil(tag || start).bg), weiter = zieht || laeuft || Math.abs(v) > .001 || Math.abs(neig) > .3 || z && z.some((x, i) => x !== grund[i]);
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
      wahl = d; const k = hol('#fkarte'); k.hidden = !d; k.innerHTML = d ? o.karte(d.es) : '';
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
      const dy = ev.clientY - zieht.y, dt = Math.max(1, ev.timeStamp - zieht.t) / 1000, ds = dy / 660;
      zieht.weg = Math.max(zieht.weg, Math.hypot(ev.clientX - zieht.x0, ev.clientY - zieht.y0)); zieht.y = ev.clientY; zieht.t = ev.timeStamp;
      if (zieht.weg < 8) return;
      kenntEs(); if (laeuft) treibe(false);
      cam = Math.min(max, Math.max(0, cam + ds)); v = v * .6 + ds / dt * .4; neig = Math.max(-26, Math.min(26, (zieht.x0 - ev.clientX) * .14));
    });
    const lass = ev => {
      if (!zieht || ev.pointerId !== zieht.id) return;
      const z = zieht; zieht = null;
      if (z.weg < 8) { // getippt
        v = 0; if (ev.type !== 'pointerup' || ev.timeStamp - z.t0 > 500) return;
        const r = el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, t = getroffen(treffer, x, y);
        return waehle(t && t.d !== wahl ? t.d : null);
      }
      if (ev.timeStamp - z.t > 90) v = 0; // erst angehalten, dann losgelassen
      else if (Math.abs(z.vor) > .25 && Math.sign(z.vor) === Math.sign(v)) v += z.vor * .9; // wer nachschiebt, wird schneller
      v = Math.max(-EILE, Math.min(EILE, v)); los();
    };
    el.addEventListener('pointerup', lass); el.addEventListener('pointercancel', lass);
    el.addEventListener('wheel', ev => { ev.preventDefault(); kenntEs(); if (laeuft) treibe(false); v = Math.max(-EILE, Math.min(EILE, v - ev.deltaY * .001)); los(); }, { passive: false });
    el.addEventListener('keydown', ev => {
      const n = { ArrowUp: .45, ArrowDown: -.45, PageUp: 2.5, PageDown: -2.5 }[ev.key];
      if (n) { ev.preventDefault(); kenntEs(); if (laeuft) treibe(false); v = Math.max(-EILE, Math.min(EILE, v + n)); los(); }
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
  return { baue, hoehe, getroffen, tagBei, auf, zu: () => offen?.zu(), offen: () => !!offen };
})();
