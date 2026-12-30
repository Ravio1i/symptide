// Drift: eine Fahrt durch die eigene Vergangenheit, gezeichnet als Gezeiten. Jeder Tag ist eine Welle, die auf einen zurollt.
// Ihre Höhe ist der Aufruhr des Tages (DATEN.aufruhr): Ein ruhiger, guter Tag ist eine flache, glatte Welle,
// ein heftiger türmt sich auf, wird kabbelig und trägt Gischt. Unter jeder Beschwerde steht ein eigener Berg.
// Es gibt mehrere Ansichten, man wischt zwischen ihnen und die Wellen fließen ineinander:
// zuerst der Tag, links der Morgen und rechts der Abend, dann jede Seite der Timeline als Vergleich mit einer Rinne in der Mitte, zuletzt Mind mit den Notizen.
// Der Kamm trägt die Farbe der Stimmung über den Tag, sie selbst liegt als Lichtschein darauf, ihr Gesicht zeigt sich erst beim Antippen.
// Was jemand dazugeschrieben hat, steht als Stern am Himmel über seinem Tag, ein feiner Faden führt zur nächsten Notiz
// War jemand krank, steigt das Wasser am linken Rand, so hoch, wie es stark war.
// Wörter gibt es wenige, und nur am vordersten Tag. Alles Weitere zeigt das Antippen, und die Liste des Tages steht als Text bereit
// baue() und ordne() legen fest, was wo steht, und laufen auch ohne Browser. auf() zeichnet auf eine Leinwand, ohne fremde Bibliothek
globalThis.Fahrt = (() => {
  const nf = hex => globalThis.nf?.(hex) || hex, nacht = () => !!globalThis.Nacht?.stufe(), ruhe = () => nacht() ? .55 : 1; // im Nachtmodus dunkler und langsamer, siehe nacht.js
  const Z = Zyklus, D = DATEN, ABSTAND = .36, VORN = .2, WEIT = 7.5, BODEN = .7, MUTE = '#D5D1EC', STERN = '#FFE9B8', STERNNAH = 2.2, TREIBEN = .06, EILE = 8, TEMPO = [1, 4, 16];
  const MIND = { id: 'mind', l: 'notiz', r: 'notiz' }, grenze = x => x < 0 ? 0 : x > 1 ? 1 : x;
  // Notizen verteilen sich fest nach Tag und Nummer, damit ein Stern bei jeder Fahrt am selben Platz steht. In der Mitte bleibt es frei
  const streu = n => { const x = Math.abs(Math.sin(n) * 43758.5); return x - Math.floor(x); }, sternX = (z, i) => { const w = streu(z * 12.9 + i * 4.1); return (w < .5 ? -1 : 1) * (.24 + (w * 2 % 1) * .5); };
  const ort = e => e.kind === 'stimmung' ? 'o' : ['symptom', 'stuhl', 'unslip'].includes(e.kind) ? e.side === 'g' ? 'g' : 'k' : 'u';
  // Links ist der Morgen, rechts der Abend. Was vor 5 Uhr war, steht am linken Rand
  const FRUEH = 5, stundeX = h => -.9 + 1.74 * grenze((h - FRUEH) / (24 - FRUEH)), zeitX = t => { const d = new Date(t); return stundeX(d.getHours() + d.getMinutes() / 60); };

  // log: Einträge aufsteigend nach Zeit. marken: { Tag: Text }, etwa der Beginn einer Periode. bereich: zu welcher Dimension ein Eintrag gehört.
  // s ist der Weg von Jetzt aus in die Vergangenheit, je Tag eine Welle. Tage ohne Eintrag gibt es nicht, eine lange Pause
  // rückt die nächste Welle nur ein Stück weiter weg. x liegt zwischen -1 (ganz links) und 1 und ist die Uhrzeit
  function baue(log, marken = {}, bereich = e => D.bereich(e)) {
    const je = {}, tage = [];
    for (const e of log) (je[Z.tag(e.t)] ||= []).push(e);
    for (const t of Object.keys(marken)) je[t] ||= [];
    let s = VORN, vor = null;
    for (const t of Object.keys(je).sort().reverse()) {
      const l = je[t], pause = vor ? Z.abstand(t, vor) - 1 : 0, r = D.aufruhr(l), stimmung = l.findLast(e => e.kind === 'stimmung') || null, gruppen = new Map();
      // Nur was belastet, hebt einen Berg. Gutes und Unauffälliges liegt als Licht auf der Welle
      const berg = n => n ? (.06 + n * .055) * (.7 + .5 * r) : 0;
      // Gleiches innerhalb einer Stunde steht nur einmal da. Über Stunden hinweg nicht, sonst täuschte ein Punkt eine falsche Uhrzeit vor.
      // e ist der schwerste Eintrag der Gruppe, jeder weitere hebt den Berg noch ein wenig
      for (const e of l) if (e.kind !== 'notiz' && e.kind !== 'stimmung') {
        const k = [e.kind, ort(e), e.kind === 'stuhl' || e.kind === 'unslip' ? '' : e.name, new Date(e.t).getHours()].join('|');
        gruppen.has(k) ? gruppen.get(k).push(e) : gruppen.set(k, [e]);
      }
      const lichter = [...gruppen.values()].map(es => {
        const lasten = es.map(e => D.last(e, stimmung?.level || null)), n = Math.max(...lasten), e = es[lasten.lastIndexOf(n)], o = ort(e);
        return { e, es, ort: o, art: bereich(e), x: zeitX(e.t), hoch: o === 'u' ? 0 : berg(Math.min(3.6, n + (n ? .3 * (es.length - 1) : 0))) };
      }).sort((a, b) => a.x - b.x);
      // Was fast zur gleichen Zeit war, rückt ein wenig auseinander, höchstens um eine Stunde: Ein voller Morgen bleibt ein Morgen
      let letztes = -9; for (const q of lichter) if (q.art !== 'per') letztes = q.x = Math.min(.95, q.x + .09, Math.max(q.x, letztes + .075));
      if (vor) s += ABSTAND + Math.min(.3, pause * .04);
      const tag = { t, s, nr: tage.length, pause, l, r, marke: marken[t] || '', lichter, stimmung, sterne: [], gipfel: .1 * r + .05 * r * r + Math.max(0, ...lichter.map(x => x.hoch)) };
      // Der Platz hängt am Datum, nicht an der Zählung: Ein neuer Tag verschiebt die alten Sterne nicht
      const z = Date.parse(t) / 864e5; // in UTC, so stehen die Sterne in jeder Zeitzone gleich
      // Zwei Sterne eines Tages halten Abstand, sonst sähen sie aus wie einer. Bei sehr vielen Notizen gewinnt der weiteste Platz
      l.filter(e => e.note).forEach((e, i) => {
        let x = 0, frei = -1; for (let k = 0; k < 40 && frei < .14; k++) { const n = sternX(z, i + k * 31), f = Math.min(9, ...tag.sterne.map(s => Math.abs(s.x - n))); if (f > frei) { frei = f; x = n; } }
        tag.sterne.push({ e, es: [e], tag, stern: true, x, y: .14 * streu(z * 7.7 + i * 2.3) });
      });
      tage.push(tag); vor = t;
    }
    return { tage, ende: s };
  }

  // Wie hoch etwas im Vergleich steht: Körper und Gefühl nach Stärke, alles andere danach, wie viel es war. Das wertet nicht
  const menge = q => {
    const n = q.es.length - 1;
    if (q.art === 'essen') return (q.e.art === 'Getränk' ? .08 : .12 + .05 * Math.min(4, q.e.teile?.length || 1)) + .05 * n;
    return q.art === 'stuhl' ? .17 + .08 * n : q.art === 'med' || q.art === 'supp' ? .2 + .06 * n : q.art === 'sex' ? .24 : q.art === 'per' ? .2 : Math.max(.08, q.hoch);
  };
  // Wo jedes Licht eines Tages in der Ansicht f steht. f: null ist der Tag, sonst eine Seite { id, l, r } oder MIND.
  // Je Licht: x, hoch, a (Deckkraft), s (gehört zum Vergleich), wort (bekommt einen Namen), bund (alle Einträge, die es zusammenfasst)
  function ordne(tag, f) {
    const mind = f?.id === 'mind', aus = new Map(tag.lichter.map(q => [q, { x: q.x, hoch: 0, a: q.art === 'per' ? 0 : .3, s: 0, wort: false, bund: null }]));
    // Ein Bündel zeigt seinen stärksten Eintrag, die anderen rücken in ihn hinein. Antippen zeigt alle
    const kopfVon = (b, wert) => {
      const k = b.reduce((a, q) => wert(q) > wert(a) ? q : a);
      for (const q of b) Object.assign(aus.get(q), { x: k.x, a: 0 });
      if (b.length > 1) aus.get(k).bund = b.flatMap(q => q.es).sort((x, y) => x.t < y.t ? -1 : 1);
      return k;
    };
    if (!f) {
      // Der Tag: höchstens sechs volle Punkte. Je voller, desto größer die Zeitspanne eines Punktes, aber nie mehr als rund zwei Stunden
      const g = tag.lichter.filter(q => q.art !== 'per'); let weite = .09, l;
      do { l = []; for (const q of g) { const b = l.at(-1); b && q.x - b[0].x < weite ? b.push(q) : l.push([q]); } weite *= 1.25; } while (l.length > 6 && weite < .2);
      const koepfe = l.map(b => kopfVon(b, q => q.hoch + (q.ort === 'u' ? 0 : 1))).sort((a, b) => b.hoch - a.hoch);
      // Bleiben mehr als sechs, stehen die schwächeren als kleine Punkte an ihrer Uhrzeit
      koepfe.forEach((q, i) => Object.assign(aus.get(q), i < 6 ? { hoch: q.hoch, a: q.ort === 'u' ? .7 : 1 } : { hoch: q.hoch * .6, a: .45 }));
      koepfe.filter(q => q.ort !== 'u').slice(0, 2).forEach(q => { aus.get(q).wort = true; });
    } else if (!mind) for (const seite of ['l', 'r']) {
      // Vergleich: höchstens fünf Gipfel je Hälfte, benachbarte Einträge teilen sich einen
      const g = tag.lichter.filter(q => q.art === f[seite]), zahl = Math.min(5, g.length), hoch = q => ['k', 'g'].includes(q.art) ? q.hoch : menge(q), koepfe = [], n = Math.max(zahl, 3);
      for (let i = 0; i < zahl; i++) {
        const b = g.filter((_, j) => Math.floor(j * zahl / g.length) === i), k = kopfVon(b, hoch), x = (seite === 'l' ? -.92 : .17) + (i + (n - zahl) / 2 + .5) / n * .75;
        for (const q of b) aus.get(q).x = x;
        Object.assign(aus.get(k), { hoch: ['k', 'g'].includes(k.art) ? hoch(k) : Math.min(.42, hoch(k) + .03 * (b.length - 1)), a: 1, s: 1 }); koepfe.push(k);
      }
      koepfe.sort((a, b) => aus.get(b).hoch - aus.get(a).hoch).slice(0, 2).forEach(q => { aus.get(q).wort = true; });
    }
    return aus;
  }

  // Höhe der Welle an der Stelle x. Je mehr Aufruhr (tag.r), desto höher die See, desto stärker die Dünung
  // und desto spitzer die kleinen Kämme darauf. Dazu ein Berg unter jeder Beschwerde.
  // Einträge dicht beieinander türmen sich nicht auf: Der stärkste zählt, die anderen heben ihn nur wenig, und ganz oben läuft es weich aus.
  // woge schiebt die Dünung weiter, so rollt die Welle während der Fahrt
  const KNIE = .22, SPITZE = .46, kuppe = kubik => { const v = Math.cbrt(kubik); return v <= KNIE ? v : KNIE + (SPITZE - KNIE) * (1 - Math.exp((KNIE - v) / (SPITZE - KNIE))); };
  const berge = (l, x) => { let kubik = 0; for (const q of l) if (q.hoch) { const p = (x - q.x) / .085; if (p > -3 && p < 3) kubik += (q.hoch * Math.exp(-p * p)) ** 3; } return kubik ? kuppe(kubik) : 0; };
  function hoehe(tag, x, woge = 0) {
    const r = tag.r, spitz = 1 - Math.abs(Math.sin(x * 9.5 + tag.nr * 2.3 + woge * 1.3));
    return .05 * r + (.012 + .05 * r) * Math.sin(x * 3.1 + tag.nr * 1.7 + woge) + (.006 + .02 * r) * Math.sin(x * 7.3 + tag.nr - woge * 1.6) + .05 * r * r * spitz * Math.sqrt(spitz) + berge(tag.berge || tag.lichter, x);
  }
  // Erster Tag ab s, und der Tag, dessen Welle zuletzt vor s lag
  const ab = (l, s) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (l[m].s < s) a = m + 1; else b = m; } return a; };
  const tagBei = (tage, s) => tage[Math.max(0, ab(tage, s + 1e-6) - 1)];
  // Was der Finger trifft: das Nächste. Ein Eintrag geht vor dem Stern dahinter. fern: was ein Treffer zusätzlich weiter weg ist, etwa ein Tag weiter hinten
  function getroffen(l, x, y, fern = () => 0) {
    const weit = q => Math.hypot(x - q.x - q.b / 2, y - q.y - q.h * .6) + (q.d.stern ? 16 : 0) + fern(q.d);
    return l.filter(q => x >= q.x - 6 && x <= q.x + q.b + 6 && y >= q.y && y <= q.y + q.h).map(q => [weit(q), q]).sort((a, b) => a[0] - b[0])[0]?.[1];
  }
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), mix = (a, b, p) => a.map((x, i) => Math.round(x * p + b[i] * (1 - p)));
  const css = (f, a = 1) => `rgba(${f[0]},${f[1]},${f[2]},${a})`;
  const SCHRIFT = g => `${g > 12 ? 600 : 500} ${g}px Inter,system-ui,sans-serif`;
  const I = { zu: 'M6 6l12 12M18 6L6 18', los: 'M8 5.5v13l11-6.5z', halt: 'M8 5v14M16 5v14', rueck: 'M11.500 6v12L3.500 12zM20.500 6v12l-8-6z', links: 'M15 5l-7 7 7 7', rechts: 'M9 5l7 7-7 7', hin: 'M4 12h15M14 7l5 5-5 5',
    auf: 'M3 18h18M7.500 18a4.500 4.500 0 0 1 9 0M4.500 13l1.500 1M19.500 13l-1.500 1M12 9.500V4M9.500 6.300L12 3.800l2.500 2.500', unter: 'M3 18h18M7.500 18a4.500 4.500 0 0 1 9 0M4.500 13l1.500 1M19.500 13l-1.500 1M12 4v5.500M9.500 7.200l2.500 2.500 2.500-2.500' };
  const icon = (n, k = '') => `<svg class="i${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  let offen = null;

  // o: was die Oberfläche beisteuert, siehe drift() in app.js
  function auf(o) {
    if (offen) return;
    const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, { tage, ende } = baue(o.log, o.marken, o.bereich), max = Math.max(0, ende - VORN + .06), esc = x => String(x).replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);
    const el = document.createElement('div'); el.id = 'fahrt'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T`Drift`);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><header><div><h1 class="h1" id="ftag"></h1><div class="lab ac" id="fphase"></div></div><button type="button" class="rund" data-fzu aria-label="${T`Drift verlassen`}">${icon('zu')}</button></header>
    <div id="fdreh"></div><div id="fnamen" role="status"></div><p class="vh" id="fsagt" role="status"></p>
    <div id="fzeit" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="${T`Zeit, zum Springen ziehen`}"></div>
    <div class="funten"><button type="button" id="fliste" data-fliste>${T`Tag als Liste`}</button><div class="card infos" id="fkarte" hidden></div><div class="fneben"><button type="button" class="fklein" data-frueck aria-pressed="false" aria-label="${T`Zurück Richtung heute fahren`}">${icon('rueck')}</button><button type="button" class="flauf" data-flauf aria-pressed="false" aria-label="${T`Treiben lassen`}">${icon('los')}</button><button type="button" class="fklein num" data-ftempo aria-label="${T`Tempo ${1}-fach`}">1×</button></div></div>`;
    document.body.append(el); document.body.classList.add('faehrt');
    const cv = el.querySelector('canvas'), c = cv.getContext('2d', { alpha: false }), hol = s => el.querySelector(s);
    const start = tage.find(x => x.t <= o.start) || tage[tage.length - 1];
    let b = 0, h = 0, dpr = 1, F = 300, hor = 300, cx = 150, W = 180, cam = Math.min(max, Math.max(0, start.s - VORN)), v = 0, zieht = null, laeuft = false, rahmen = 0, zuletzt = 0, tag = null, gefaerbt = null, wahl = null, treffer = [], schilder = [], woge = 0, schwenk = 0, neig = 0, grund = null, himmel = null, knOben = 9999;
    if (!ruhig && cam > .3) { cam -= .25; v = .4; }

    /* ---------- Ansichten: der Tag, die Seiten der Timeline, Mind ---------- */
    // fokus: die Ansicht, die gilt. zeigt: die, zu der die Wellen gerade fließen. q läuft beim Wechsel von 0 bis 1
    let fokus = null, zeigt = null, q = 1, richtung = 1, namenAn = false, namenUhr = 0;
    const kenn = f => f ? 's' + f.id : '', stufen = () => [null, ...o.seiten, MIND], nachbar = r => { const l = stufen(), i = Math.max(0, l.findIndex(x => kenn(x) === kenn(fokus))); return l[(i + r + l.length) % l.length]; };
    const stark = b => ['k', 'g', 'stimmung'].includes(b), zeichen = f => !f ? [icon('auf'), icon('unter')] : [o.bild(f.l), o.bild(f.r)];
    const namen = f => !f ? [T`Morgen`, T`Abend`, T`Je höher die Welle, desto stärker`] : f.id === 'mind' ? [T`Gedanken`, '', T`Jeder Stern ist eine Notiz`]
      : [o.name(f.l), o.name(f.r), stark(f.l) && stark(f.r) ? T`Je höher, desto stärker` : stark(f.l) || stark(f.r) ? T`Je höher, desto mehr oder stärker` : T`Je höher, desto mehr`];
    for (const t of tage) {
      Object.assign(t, { teilt: 0, mx: t.stimmung ? zeitX(t.stimmung.t) : 0, br: t.r, ma: 1, hell: 1, sh: 1, p: 1, krank: o.krank(t.t), ka: 1 }); t.bmx = t.mx;
      for (const l of t.lichter) { l.bx = l.x; l.bh = l.hoch; l.a = l.art === 'per' ? 0 : 1; l.s = 0; l.nb = 0; }
      t.plan = f => { const jetzt = t.lichter.map(l => [l.x, l.hoch]); for (const l of t.lichter) { l.x = l.bx; l.hoch = l.bh; } const aus = ordne(t, f); t.lichter.forEach((l, i) => { [l.x, l.hoch] = jetzt[i]; }); return aus; };
    }
    // Legt die Ziele für die Ansicht f fest. von: der Stand, von dem aus es dorthin fließt
    function ziele(f = fokus) {
      zeigt = f; const mind = f?.id === 'mind', stimmt = f && !mind && (f.l === 'stimmung' ? -.52 : f.r === 'stimmung' ? .52 : 0);
      for (const t of tage) {
        const plan = t.plan(f); t.von = [t.r, t.gipfel, t.ma, t.sh, t.teilt, t.mx, t.ka]; t.text = undefined;
        for (const l of t.lichter) { const z = plan.get(l); l.von = [l.x, l.hoch, l.a, l.s]; l.ziel = [z.x, z.hoch, z.a, z.s]; l.wort = z.wort; l.bund = z.bund; }
        const da = t.lichter.filter(l => l.ziel[3]).length, r = !f || !f.id ? t.br : mind ? t.br * .35 : Math.min(.34, .08 + .04 * da);
        t.ziel = [r, .1 * r + .05 * r * r + Math.max(0, ...t.lichter.map(l => l.ziel[1])), !f || !f.id || mind || stimmt ? 1 : .22, !f || mind ? 1 : .3, f && !mind ? 1 : 0, f ? stimmt || 0 : t.bmx, !f || !f.id ? 1 : 0];
        // Viele Lichter an einem Tag scheinen einzeln schwächer, sonst wird der Kamm weiß
        t.hell = Math.min(1, 5 / Math.max(1, f ? da : t.lichter.filter(l => l.e.level === 3 && l.ort !== 'u').length)) ** .85;
      }
    }
    // Der Wechsel läuft als Welle durch die See: vorn beginnt er, zum Horizont hin kommt er später an
    function mische() {
      for (const t of tage) {
        const w = grenze(q * 1.45 - Math.min(.45, Math.max(0, t.s - cam - VORN) * .12)), p = w * w * (3 - 2 * w), m = (x, i) => x.von[i] + (x.ziel[i] - x.von[i]) * p; t.p = p;
        t.r = m(t, 0); t.gipfel = m(t, 1); t.ma = m(t, 2); t.sh = m(t, 3); t.teilt = m(t, 4); t.mx = m(t, 5); t.ka = m(t, 6);
        for (const l of t.lichter) { l.x = m(l, 0); l.hoch = m(l, 1); l.a = m(l, 2); l.s = m(l, 3); }
        t.berge = t.lichter.filter(l => l.hoch > .001);
      }
    }
    function setFokus(x) { fokus = x; ziele(); q = ruhig ? 1 : 0; mische(); knoepfe(); los(); }
    function schritt(r) { richtung = r; waehle(null); setFokus(nachbar(r)); hinweis(3200); }
    // Oben die Zeichen der Ansicht. Pfeile und Wischen wechseln sie, ein Tipp auf die Zeichen sagt, was links und rechts steht
    function knoepfe(f = fokus) {
      const [li, re] = zeichen(f), d = document.activeElement?.closest?.('#fdreh') && document.activeElement.dataset, wo = d && ('fname' in d ? '[data-fname]' : `[data-fs="${d.fs}"]`);
      hol('#fdreh').innerHTML = `<button type="button" data-fs="-1" aria-label="${T`Vorige Ansicht`}">${icon('links', ' pf')}</button><button type="button" data-fname aria-expanded="${namenAn}" aria-label="${esc(namen(f).filter(Boolean).join(', '))}">${li}<span class="pkt">${stufen().map(x => `<i${kenn(x) === kenn(f) ? ' class="on"' : ''}></i>`).join('')}</span>${re}</button><button type="button" data-fs="1" aria-label="${T`Nächste Ansicht`}">${icon('rechts', ' pf')}</button>`;
      if (wo) hol(wo)?.focus({ preventScroll: true }); zeigeNamen(f);
    }
    function zeigeNamen(f = fokus) {
      const n = hol('#fnamen'), [l, r, satz] = namen(f); n.classList.toggle('an', namenAn);
      n.innerHTML = namenAn ? `<span class="fzwei"><b>${esc(l)}</b>${r ? `<i>${f ? '' : icon('hin')}</i><b class="re">${esc(r)}</b>` : ''}</span><span class="cap">${esc(satz)}</span>` : '';
      hol('[data-fname]').setAttribute('aria-expanded', namenAn);
    }
    // ms: so lange zeigen, 0 weg, -1 bis zum nächsten Tippen
    function hinweis(ms) { clearTimeout(namenUhr); namenAn = ms !== 0; zeigeNamen(); los(); if (ms > 0) namenUhr = setTimeout(() => hinweis(0), ms); }

    /* ---------- Farben und Texte eines Tages, erst wenn er nah genug ist ---------- */
    const sterne = Array.from({ length: 150 }, () => ({ x: Math.random() * 10 - 5, y: Math.random() * 5 - 4.6, z: Math.random() * 24, g: Math.random() < .25 ? 1.6 : 1 }));
    // Grund und Akzent kommen aus der Phase, der Schein aus dem letzten Gefühl des Tages
    const stil = t => t.stil ||= (() => { const [bg, ac, glow] = o.farben(t.t, t.l); return { hex: [bg, ac, glow], bg, ac, laune: t.stimmung ? o.stimmen[t.stimmung.level - 1][1] : glow }; })();
    const scheine = {};
    const schein = hex => scheine[hex] ||= (() => {
      const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = k.height = 128;
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64), f = rgb(hex); g.addColorStop(0, css(f, nacht() ? .3 : .5)); g.addColorStop(.45, css(f, nacht() ? .09 : .16)); g.addColorStop(1, css(f, 0));
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return k;
    })();
    // Der Kamm trägt die Stimmung über den Tag: links die von gestern Abend, dann jede bei ihrer Uhrzeit. So fließt ein Tag in den nächsten
    const farbweg = t => t.weg ||= (() => {
      const l = [[-1.1, rgb(stil(tage[t.nr + 1] || t).laune)]];
      for (const e of t.l) if (e.kind === 'stimmung') { const x = zeitX(e.t), f = rgb(o.stimmen[e.level - 1][1]); if (x - l.at(-1)[0] < .16 && l.length > 1) l.at(-1)[1] = f; else l.push([x, f]); }
      l.push([1.1, l.at(-1)[1]]); return l;
    })();
    // Im Vergleich wird der Kamm rechts von der Mitte zur Farbe der Phase, damit man die Hälften auch daran erkennt
    function verlauf(t, mx, Wd, alpha) {
      const g = c.createLinearGradient(mx - 1.1 * Wd, 0, mx + 1.1 * Wd, 0), ac = rgb(stil(t).ac);
      for (const [x, f] of farbweg(t)) g.addColorStop(grenze((x + 1.1) / 2.2), css(t.teilt ? mix(ac, f, t.teilt * (.35 + .65 * grenze(.5 - x))) : t.marke ? mix(rgb(nf('#FF9DB0')), f, .55) : f, alpha));
      return g;
    }
    const grundweg = (t, mx, Wd) => { const a = stil(tage[t.nr + 1] || t).bg, z = stil(t).bg; if (a === z) return z; const g = c.createLinearGradient(mx - Wd, 0, mx + Wd, 0); g.addColorStop(0, a); g.addColorStop(1, z); return g; };
    const kuerze = (n, max) => n.length > max ? n.slice(0, max - 1).trimEnd() + '…' : n, breite = text => { c.font = SCHRIFT(13); return c.measureText(text).width / 2; };
    // Die Namen beginnen über ihrem Punkt und rücken so weit hoch, bis nichts mehr im Weg ist
    function fertig(t) {
      if (t.text !== undefined) return;
      t.text = o.tagText(t.t); t.ptext = t.pause > 0 ? o.pause(t.pause) : '';
      const m = F / .66, ziel = t.lichter.map(l => ({ x: l.ziel[0], hoch: l.ziel[1] })), orte = t.lichter.filter(l => l.ziel[2] > .5).map(l => [cx + l.ziel[0] * W, -(.1 * t.ziel[0] + berge(ziel, l.ziel[0])) * m, l]), fest = [];
      const setz = (x, y, halb, wer) => {
        const px = Math.max(18 + halb, Math.min(b - 34 - halb, x)); let z = y - 21;
        for (let n = 0; n < 40 && (fest.some(k => Math.abs(k[1] - z) < 24 && Math.abs(k[0] - px) < k[2] + halb + 26) || orte.some(k => k[2] !== wer && Math.abs(k[1] - z) < 18 && Math.abs(k[0] - px) < halb + 19)); n++) z -= 4;
        fest.push([px, z, halb]); return [px - x, z - y];
      };
      if (t.stimmung) { const [augen, mund] = o.gesicht(t.stimmung.level); t.augen = new Path2D(augen); t.mund = new Path2D(mund); t.sname = o.wort(t.stimmung); t.sb = breite(t.sname); t.sy = setz(cx + t.ziel[5] * W, -.05 * m, t.sb, null)[1]; }
      for (const [x, y, l] of orte.filter(k => k[2].wort).sort((a, b) => b[1] - a[1])) { l.name = kuerze(o.wort(l.e), 18); l.mehr = l.bund ? ' +' + (l.bund.length - 1) : l.es.length > 1 ? ' ×' + l.es.length : ''; l.nb = breite(l.name + l.mehr); [l.sx, l.sy] = setz(x, y, l.nb, l); }
    }
    const schreib = (text, x, y, g, farbe, a, an = 'center') => { a *= lesbar; if (a <= 0) return; c.globalAlpha = a; c.font = SCHRIFT(g); c.textAlign = an; c.fillStyle = farbe; c.fillText(text, x, y); };
    // Zum Schluss, vor allen Wellen: die Namen, mit einem Hauch Schatten und feinem dunklem Saum statt eines Schilds
    const schattenJe = {}, schatten = f => schattenJe[f] ||= (() => { const k = document.createElement('canvas'); k.width = 128; k.height = 48; const x = k.getContext('2d'); x.fillStyle = css(rgb(f), .13); for (let i = 0; i < 24; i++) { x.beginPath(); x.roundRect(i * .95, i * .95, 128 - i * 1.9, 48 - i * 1.9, 24 - i * .95); x.fill(); } return k; })();
    function maleSchilder() {
      c.textBaseline = 'middle'; const fest = [];
      for (const s of schilder) s.x = Math.max(18 + s.halb, Math.min(b - 34 - s.halb, s.x));
      // Von unten nach oben: Überlappt es doch noch, rückt das obere genau so weit hoch, bis es passt
      for (const s of schilder.sort((a, b) => b.y - a.y)) { for (const k of fest) if (Math.abs(k.x - s.x) < k.halb + s.halb + 26 && Math.abs(k.y - s.y) < 22) s.y = k.y - 22; fest.push(s); }
      for (const s of schilder) {
        const a = s.a * lesbar, x = s.x - s.halb, y = s.y + .5, text = s.text + s.mehr; if (a < .02) continue;
        if (s.zu[1] - s.y > 24) { c.globalAlpha = a * .3; c.strokeStyle = s.farbe; c.lineWidth = 1; c.beginPath(); c.moveTo(s.zu[0], s.zu[1]); c.lineTo(Math.max(x + 12, Math.min(s.x + s.halb - 12, s.zu[0])), s.y + 13); c.stroke(); }
        c.globalAlpha = a * .26; c.drawImage(schatten(s.bg), x - 18, s.y - 16, s.halb * 2 + 36, 32);
        c.font = SCHRIFT(13); c.textAlign = 'left'; c.lineJoin = 'round'; c.strokeStyle = s.bg; for (const [staerke, dick] of [[.3, 6], [.7, 3]]) { c.globalAlpha = a * staerke; c.lineWidth = dick; c.strokeText(text, x, y); }
        c.globalAlpha = a * .92; c.fillStyle = s.farbe; c.fillText(s.text, x, y); if (s.mehr) { const w = c.measureText(s.text).width; c.fillStyle = nf(MUTE); c.fillText(s.mehr, x + w, y); }
        if (s.gesicht) { c.save(); c.translate(s.x, s.y - 33); c.scale(.9, .9); c.drawImage(schein(s.farbe), -34, -34, 68, 68); c.translate(-20, -21); c.strokeStyle = s.farbe; c.lineWidth = 1.9; c.stroke(s.gesicht.augen); c.stroke(s.gesicht.mund); c.restore(); }
      }
      schilder = []; c.globalAlpha = 1;
    }

    /* ---------- Die See ---------- */
    function mass() {
      dpr = Math.min(2, devicePixelRatio || 1); b = el.clientWidth; h = el.clientHeight; const k = hol('.fneben').getBoundingClientRect(); if (k.height && hol('#fkarte').hidden) knOben = k.top - el.getBoundingClientRect().top - 4;
      cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr); F = Math.min(Math.min(b, 520) * .87, Math.max(200, h * .7 - 152)); W = Math.min(b, 520) / 2 - 14; hor = h * .3; cx = b / 2; for (const t of tage) t.text = undefined; baueZeit(); bild();
    }
    // Raum: Zum Horizont hin laufen die Wellen auf einen Fluchtpunkt zusammen, und nahe schwenken stärker als ferne
    const breit = d => W * (.46 + .54 * Math.min(1.25, .7 / d)), mitte = d => cx + schwenk * .7 / d;
    // Wie hell ein Tag ist: der vorderste ganz, der nächste halb, dahinter wird es Landschaft
    const fern = d => Math.max(.2, Math.min(1, 1 - (d - .85) * 1.15));
    // Im Vergleich trennt eine Rinne im Wasser die beiden Hälften. Beim Wechsel läuft zusätzlich eine Woge durch die Welle
    const rinne = (t, x) => { const p = (x - .015 * Math.sin(t.nr * 1.9)) / .155; return p > -2 && p < 2 ? -.085 * t.teilt * Math.exp(-(Math.abs(p) ** 2.8)) : 0; };
    // Krankheit: links außen steigt das Wasser, 1 bis 3 hoch. Sie gehört zum ganzen Tag, darum steht sie neben dem Morgen und nicht bei einer Uhrzeit
    const flut = (t, x) => { const p = (x + 1.02) / .24; return p < 3 ? .13 * t.krank.v * t.ka * (p < 0 ? 1 : Math.exp(-p * p)) : 0; };
    const see = (t, x) => hoehe(t, x, woge) + (t.krank && t.ka > .01 ? flut(t, x) : 0) + (t.teilt ? rinne(t, x) : 0) + (t.p > 0 && t.p < 1 ? .085 * Math.sin(t.p * Math.PI) * Math.exp(-(((x - richtung * (1.3 - 2.6 * t.p)) / .42) ** 2)) : 0);
    // Zwei Wassertöne: links kühl und hell, rechts in der Farbe der Phase
    function wasser(t, d, a, mx, Wd) {
      const st = t.teilt * grenze((6 - d) / 3) * .42; if (st < .02) return;
      const g = c.createLinearGradient(mx - Wd, 0, mx + Wd, 0), r = rgb(stil(t).ac), l = rgb(nf('#CDDEFF'));
      g.addColorStop(0, css(l, .17)); g.addColorStop(.42, css(l, .1)); g.addColorStop(.5, css(l, 0)); g.addColorStop(.501, css(r, 0)); g.addColorStop(.58, css(r, .14)); g.addColorStop(1, css(r, .22));
      c.globalAlpha = a * st; c.fillStyle = g; c.fill();
    }
    // unten: bis wohin der Körper gefüllt wird. Was die nächste Welle ohnehin zudeckt, wird nicht gemalt. vt, vd: die Welle davor
    function welle(t, d, a, unten, vt, vd) {
      const s = stil(t), y0 = hor + BODEN * F / d, m = F / Math.max(d, .62), nah = grenze((1.02 - d) / .16) * grenze((d - .5) / .1), vorn = grenze((.88 - d) / .1) * grenze((d - .48) / .08), gr = Math.min(1.25, .7 / d), schritt = d > 3 ? 14 : d > 1.4 ? 9 : 4;
      const Wd = breit(d), mx = mitte(d), Y = x => y0 - see(t, x) * m, kamm = []; for (let px = -4; px <= b + schritt; px += schritt) kamm.push(px, Y((px - mx) / Wd));
      const zug = () => { c.beginPath(); for (let i = 0; i < kamm.length; i += 2) c.lineTo(kamm[i], kamm[i + 1]); };
      // Der Körper der Welle deckt alles dahinter zu, der Kamm leuchtet in der Stimmung des Tages
      c.globalAlpha = Math.min(1, a * 1.6); zug(); c.lineTo(b + schritt, unten); c.lineTo(-4, unten); c.closePath(); c.fillStyle = grundweg(t, mx, Wd); c.fill();
      if (d < 3) { c.globalAlpha = a; c.fillStyle = verlauf(t, mx, Wd, (nacht() ? .09 : .2) * (.4 + .6 * fern(d))); c.fill(); }
      if (d < 6) wasser(t, d, a, mx, Wd);
      c.globalAlpha = a;
      if (d < 3.4) {
        // Licht von oben: der Hang unter dem Kamm ist hell, zum Tal hin fällt er in den Schatten der nächsten Welle
        const oben = y0 - (t.gipfel + .05) * m, tal = Math.min(unten, y0 + .5 * m), lauf = c.createLinearGradient(0, oben, 0, tal), k = (y0 - oben) / (tal - oben), licht = .35 + .65 * fern(d);
        lauf.addColorStop(0, css(rgb(nf('#ffffff')), .1 * licht)); lauf.addColorStop(Math.max(0, Math.min(.98, (k || 0) + .12)), css(rgb(nf('#ffffff')), .02 * licht)); lauf.addColorStop(1, 'rgba(3,2,14,.42)'); c.fillStyle = lauf; c.fill();
        // Netz über die Fläche: Linien laufen vom Kamm nach vorn zur nächsten Welle
        if (vt && d < 2.4) {
          const Wv = breit(vd), mv = mitte(vd), yv = hor + BODEN * F / vd, mh = F / Math.max(vd, .62), netz = Math.max(1.8, .2 * Math.ceil((b / 2 + 40) / Math.min(Wd, Wv) / .2)); // bis an den Rand des Fensters
          c.strokeStyle = css(rgb(s.laune), .16); c.lineWidth = 1; c.beginPath(); for (let x = -netz; x <= netz + .01; x += .2) { c.moveTo(mx + x * Wd, Y(x)); c.lineTo(mv + x * Wv, yv - see(vt, x) * mh); } c.stroke();
        }
        if (d < 1.9) { zug(); c.strokeStyle = verlauf(t, mx, Wd, .24 * fern(d)); c.lineWidth = Math.min(9, 5 / d); c.lineJoin = 'round'; c.stroke(); }
        // Raue See trägt Gischt auf den Kämmen
        if (t.r > .45 && d < 2.6) {
          c.fillStyle = nf('#ffffff'); c.globalAlpha = a * (t.r - .45) * .8; const g = Math.max(.7, 1.1 / d); c.beginPath();
          for (let i = -14; i <= 14; i++) { const x = (i + .5 * Math.sin(i * 7.1 + t.nr)) / 11, px = mx + x * Wd; if (px < -5 || px > b + 5) continue; const y = Y(x) - 3 * g - (i * i * 7 + t.nr * 3) % 5 * g; c.moveTo(px + g, y); c.arc(px, y, g, 0, 7); c.moveTo(px + 6 * g, y - 3 * g); c.arc(px + 5 * g, y - 3 * g, g * .7, 0, 7); }
          c.fill();
        }
      }
      zug(); c.globalAlpha = a * fern(d); c.strokeStyle = d < 3 ? verlauf(t, mx, Wd, 1) : s.laune; c.lineWidth = Math.max(.8, Math.min(2.6, 2.2 / d)); c.lineJoin = 'round'; c.stroke();
      if (t.krank && t.ka > .02 && d < 5) {
        const g = c.createLinearGradient(mx - 1.15 * Wd, 0, mx - .62 * Wd, 0); g.addColorStop(0, css(rgb(nf('#ffffff')), .95)); g.addColorStop(1, css(rgb(nf('#ffffff')), 0));
        c.globalAlpha = a * t.ka * .9 * fern(d); c.strokeStyle = g; c.lineWidth = Math.max(1, Math.min(3, 2.4 / d)); c.beginPath(); for (let i = 0; i < kamm.length && kamm[i] < mx - .6 * Wd; i += 2) c.lineTo(kamm[i], kamm[i + 1]); c.stroke();
      }
      if (d < 2) fertig(t);
      c.textBaseline = 'middle';
      // Lichter auf den Bergen, die Namen stehen darüber
      const zeigen = vorn * a * grenze(t.p * 2.5 - 1.5);
      for (const l of t.lichter) {
        if (l.a < .02) continue;
        const x = mx + l.x * Wd, y = Y(l.x) - Math.min(7, 4 / d), lv = l.e.kind === 'symptom' && l.e.level || 2, klein = l.ort === 'u', farbe = l.s > .5 ? l.x < 0 ? nf('#ffffff') : s.ac : l.ort === 'g' ? s.ac : klein ? nf(MUTE) : nf('#ffffff');
        const r0 = klein ? Math.max(1, Math.min(3.2, 1.9 / d)) : Math.max(1.2, Math.min(7, (1.6 + lv) / d)), r = (r0 + (Math.max(r0, Math.min(6.5, 3.6 / d)) - r0) * l.s) * (.45 + .55 * l.a), al = a * l.a * (!klein && lv === 1 ? .6 : 1) * fern(d), an = wahl === l;
        if (an || lv === 3 && !klein && l.a > .6 || l.s > .5) { const R = Math.min(34, 24 / d); c.globalAlpha = an ? al : al * t.hell * fern(d) ** 2; c.drawImage(schein(farbe), x - R, y - R, R * 2, R * 2); }
        c.globalAlpha = al; c.fillStyle = farbe; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        if (an) { c.strokeStyle = nf('#ffffff'); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.stroke(); }
        if (!nah) continue;
        if (l.wort && zeigen > .02) schilder.push({ text: l.name, mehr: l.mehr, x: x + l.sx, y: y + l.sy, halb: l.nb, farbe: nf('#ffffff'), a: zeigen, bg: s.bg, zu: [x, y - r - 3] });
        l.tag = t; if (l.a > .1) treffer.push({ d: l, x: x - 22, y: y - 36, b: 44, h: 58 });
      }
      if (t.stimmung && d < 6) laune(t, d, a, { s, mx, Wd, m, Y, gr, vorn });
      if (t.krank && t.ka > .3 && vorn > .02) schilder.push({ text: t.krank.name, mehr: '', x: 0, y: Y(-.86) - 18, halb: t.krank.halb ||= breite(t.krank.name), farbe: nf('#ffffff'), a: vorn * a * t.ka, bg: s.bg, zu: [20, -1e4] });
      if (vorn) zeitweg(t, vorn * a, mx, Wd, y0, Y, gr);
      if (!nah) return;
      // Im Körper der Welle: links der Tag
      schreib(t.text, 16, Math.min(y0 + 20 * gr, knOben - 16), 12, nf('#ffffff'), vorn * a * .9 * grenze(1.6 - (y0 + 20 * gr - knOben + 16) / 30), 'left');
      if (t.ptext && y0 + 37 * gr < knOben - 8) schreib(t.ptext, 16, y0 + 37 * gr, 11, nf(MUTE), vorn * a * .8, 'left');
      if (t.marke && (!fokus || !fokus.id || fokus.l === 'per' || fokus.r === 'per')) schreib(t.marke, mx, y0 + 46 * gr, 12, nf('#FF9DB0'), nah * a * .9);
      if (t === tage[tage.length - 1]) schreib(T`Hier beginnt, was du eingetragen hast.`, cx, Math.max(124, hor - 40), 13, nf(MUTE), nah * a);
    }
    // Die Stimmung ist ein Lichtschein auf dem Kamm. Gut ist breit und ruhig, schlecht schmal und in Splitter zerrissen. So hängt es nie nur an der Farbe, und das Wort steht dabei
    function laune(t, d, a, w) {
      const L = t.stimmung.level, gut = (L - 1) / 4, f = w.s.laune, q = rgb(f), al = a * t.ma * (.3 + .7 * fern(d)), an = wahl?.e === t.stimmung, g = w.gr, x = w.mx + t.mx * w.Wd, y = w.Y(t.mx); if (al < .02) return;
      const br = (.2 + .34 * gut) * w.Wd, ho = Math.max(5, (.1 + .1 * gut) * w.m), steil = Math.abs(w.Y(t.mx + .12) - w.Y(t.mx - .12)) / w.m, nah = grenze((1.7 - d) / .9), spiegel = grenze((2.6 - d) / 1.4) * grenze(1.6 - steil * 5), hell = .22 + .78 * nah;
      c.save(); c.lineCap = c.lineJoin = 'round';
      c.globalAlpha = al * .8 * hell; c.drawImage(schein(f), x - br * 1.5, y - ho * 1.5, br * 3, ho * 3); c.globalAlpha = al * .6 * hell; c.drawImage(schein(f), x - br * .8, y - ho * .7, br * 1.6, ho * 1.4);
      const lg = c.createLinearGradient(x - br, 0, x + br, 0); lg.addColorStop(0, css(q, 0)); lg.addColorStop(.3, css(q)); lg.addColorStop(.5, css(mix(rgb(nf('#ffffff')), q, .75 * nah))); lg.addColorStop(.7, css(q)); lg.addColorStop(1, css(q, 0));
      const rand = (von, bis, dy) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const px = x + (von + (bis - von) * i / 28) * br; c.lineTo(px, w.Y((px - w.mx) / w.Wd) + dy); } c.stroke(); };
      c.strokeStyle = lg; c.lineWidth = Math.max(1.4, 4.5 * g) + (an ? 1.5 : 0); c.globalAlpha = al * (.45 + .55 * hell);
      if (L > 2) rand(-1, 1, 0); else for (let i = 0, n = L === 2 ? 3 : 5; i < n; i++) { const p = -1 + 2 * i / n; rand(p + .04, p + 2 / n - .16, (i % 2 ? -1 : 1) * (L === 2 ? 1.5 : 3.5) * g); }
      // Im Wasser darunter läuft das Licht aus
      if (spiegel > 0) { c.lineWidth = Math.max(.8, 2 * g); for (let i = 1; i < 4; i++) { c.globalAlpha = al * spiegel * (.5 - i * .12); rand(-.75 + i * .16, .75 - i * .16, i * 8 * g); } }
      c.restore();
      const zeigen = w.vorn * a * grenze(t.ma * 2 - 1), oben = y + (t.sy || 0); if (!w.vorn) return;
      if (zeigen > .02) schilder.push({ text: t.sname, mehr: '', x, y: oben, halb: t.sb, farbe: f, a: zeigen, bg: w.s.bg, zu: [x, y - 4], gesicht: an ? t : null });
      const l = t.slicht ||= { e: t.stimmung, es: [t.stimmung], tag: t }; treffer.push({ d: l, x: x - 28, y: oben - 22, b: 56, h: 44 }, { d: l, x: x - 26, y: y - 24, b: 52, h: 44 });
    }
    // In der Ansicht des Tages: Uhrzeiten unter der Welle, und ein Licht fährt sie vom Morgen zum Abend entlang. Zweimal je Tag, dann ruht das Bild, das schont den Akku
    let weg = 0, fahrten = 0, wegTag = null, wegPause = .5;
    function gleite(dt) {
      if (tag !== wegTag) { wegTag = tag; weg = 0; fahrten = 0; wegPause = .5; }
      if (ruhig || fokus || q < 1 || fahrten >= 2 || lesbar < 1) return false;
      if (wegPause > 0) wegPause -= dt; else if ((weg += dt / 4.6) >= 1) { weg = 0; fahrten++; wegPause = 1.6; }
      return true;
    }
    function zeitweg(t, a, mx, Wd, y0, Y, gr) {
      const st = (1 - Math.max(t.teilt, zeigt?.id === 'mind' ? t.p : 0)) * lesbar; if (st < .02) return;
      const tief = y0 + 21 * gr, py = Math.min(tief, knOben - 15), da = a * st * grenze(1.6 - (tief - knOben + 15) / 30);
      for (const uhr of [14, 18, 22]) { const px = mx + stundeX(uhr) * Wd; c.globalAlpha = da * .3; c.strokeStyle = nf('#ffffff'); c.lineWidth = 1; c.beginPath(); c.moveTo(px, py - 11); c.lineTo(px, py - 17); c.stroke(); schreib(T`${uhr} Uhr`, px, py, 12, nf('#ffffff'), da * .85); }
      if (t !== tag || ruhig || fokus || wegPause > 0 || fahrten >= 2) return;
      const kopf = -1.05 + 2.1 * weg, sicht = a * st * Math.sin(Math.PI * grenze(weg)) ** .5, px = mx + kopf * Wd, hy = Y(kopf), R = 24 * gr; c.save(); c.lineCap = 'round'; c.strokeStyle = nf('#ffffff');
      for (let i = 0; i < 14; i++) { const u = kopf - i * .026, w = u - .03; if (w < -1.05) break; c.globalAlpha = sicht * .75 * (1 - i / 14) ** 1.6; c.lineWidth = Math.max(1, 4 * gr * (1 - i / 16)); c.beginPath(); c.moveTo(mx + u * Wd, Y(u)); c.lineTo(mx + w * Wd, Y(w)); c.stroke(); }
      c.globalAlpha = sicht; c.drawImage(schein(nf('#ffffff')), px - R, hy - R, R * 2, R * 2); c.fillStyle = nf('#ffffff'); c.beginPath(); c.arc(px, hy, 3 * gr, 0, 7); c.fill();
      // Woran es vorbeikommt, das leuchtet kurz auf
      for (const l of t.lichter) { const n = 1 - Math.abs(l.x - kopf + .03) / .12; if (n <= 0 || l.a < .1) continue; const x = mx + l.x * Wd, y = Y(l.x), r = 26 * gr; c.globalAlpha = sicht * n; c.drawImage(schein(nf('#ffffff')), x - r, y - r, r * 2, r * 2); }
      c.restore();
    }
    // Notizen: Außerhalb von Mind steht je Tag nur ein Stern, die neueste Notiz
    const sternOrt = (n, d) => [mitte(d) + n.x * breit(d), hor - (n.y * F * .8 + F * .115) / Math.max(d, .62) - 14];
    function sternbild(t, d, klar) {
      const mind = zeigt?.id === 'mind', a = klar * grenze((d - .5) / .12) * t.sh * (namenAn && !mind ? .12 : 1); if (a <= 0 || !t.sterne.length) return;
      let naechste = null; for (let j = t.nr + 1; j < Math.min(tage.length, t.nr + 9) && !naechste; j++) naechste = tage[j].sterne.at(mind ? 0 : -1);
      if (naechste) { const [x, y] = sternOrt(t.sterne.at(-1), d), [x2, y2] = sternOrt(naechste, naechste.tag.s - cam + .5); c.globalAlpha = a * .32; c.strokeStyle = nf(STERN); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); }
      for (const n of mind ? t.sterne : t.sterne.slice(-1)) {
        const [x, y] = sternOrt(n, d), r = Math.max(1.8, Math.min(10, 6.5 / d)), R = r * (wahl === n ? 5 : 3.4); c.globalAlpha = a; c.drawImage(schein(nf(STERN)), x - R, y - R, R * 2, R * 2);
        c.fillStyle = nf('#FFF6DF'); c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
        if (d < STERNNAH) treffer.push({ d: n, x: x - 22, y: y - 22, b: 44, h: 44 });
      }
    }
    // Der Mond (abschaltbar): die echte Phase des Tages, gezeichnet wie die See, als feine Linien. In einem Mondmonat zieht er von links nach rechts über den Horizont
    const alter = t => t.alter ??= Mond.alter(+Z.datum(t.t));
    function himmelsmond() {
      const i = Math.max(0, ab(tage, cam + VORN) - 1), t = tage[i], n = tage[i + 1]; let u = alter(t);
      if (n) { let w = alter(n) - u; if (w > .5) w -= 1; if (w < -.5) w += 1; u = (u + w * grenze((cam + VORN - t.s) / (n.s - t.s)) + 1) % 1; }
      const R = Math.min(58, hor * .27), x = cx + (u - .5) * (b + R * 2.2) + schwenk * .1, y = hor - R * .12 + (1 - aufgang) ** 3 * R * 1.9, f = rgb(stil(t).ac);
      c.save(); c.globalAlpha = (.35 + .4 * Mond.hell(u)) * grenze(Math.min(u, 1 - u) / .07); c.drawImage(schein(stil(t).ac), x - R * 2.3, y - R * 2.3, R * 4.6, R * 4.6);
      c.translate(x, y); c.globalAlpha = 1; c.fillStyle = css(grund.map(Math.round)); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      const p = new Path2D(Mond.licht(u, R, 0)), g = c.createLinearGradient(0, -R, 0, R); c.save(); c.clip(p); g.addColorStop(0, css(f, .62)); g.addColorStop(1, css(f, .1)); c.fillStyle = g; c.fillRect(-R, -R, 2 * R, 2 * R);
      c.strokeStyle = css(f, .55); c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 7; k++) for (let px = -R; px <= R; px += 4) { const py = -R * .62 + k * R * .25 + Math.sin(px * .09 + k * 1.9) * (1.5 + k * .5); px === -R ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); c.restore();
      c.strokeStyle = css(f, .9); c.lineWidth = 1.5; c.stroke(p); c.strokeStyle = css(f, .3); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.restore();
    }
    let aufgang = o.mond ? ruhig ? 1 : 0 : null;
    function bild() {
      if (!b) return;
      const eile = ruhig ? 0 : Math.min(1.6, Math.abs(v) * .5), da = tag || tagBei(tage, cam + VORN + .12), zieh = (von, ziel) => von ? von.map((x, i) => Math.abs(ziel[i] - x) < .6 ? ziel[i] : x + (ziel[i] - x) * .09) : ziel;
      // Der Himmel wird hier gemalt und wechselt weich von Phase zu Phase. Die Seite dahinter bleibt in Ruhe, das hält die Fahrt flüssig
      grund = zieh(grund, rgb(stil(da).bg)); himmel = zieh(himmel, rgb(stil(da).ac));
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = css(grund.map(Math.round)); c.fillRect(0, 0, b, h);
      const g = c.createLinearGradient(0, 0, 0, hor + 90), hz = hor / (hor + 90); for (const [x, y] of [[.3 * hz, 0], [.65 * hz, .09], [hz, nacht() ? .15 : .28], [1, 0]]) g.addColorStop(x, css(himmel.map(Math.round), y)); c.fillStyle = g; c.fillRect(0, 0, b, hor + 90);
      // Sterne ziehen vorbei, bei schneller Fahrt als Striche
      c.strokeStyle = c.fillStyle = nf('#ffffff'); c.lineCap = 'round';
      for (const st of sterne) {
        const d = ((st.z - cam * 4) % 24 + 24) % 24 + .25, x = cx + st.x * F / d, y = hor + st.y * F / d;
        if (x < -20 || x > b + 20 || y < -20 || y > h + 20) continue;
        c.globalAlpha = grenze(1 - d / 24) * grenze(d / 1.5) * .85;
        if (eile > .04) { const d2 = d + eile; c.lineWidth = st.g; c.beginPath(); c.moveTo(x, y); c.lineTo(cx + st.x * F / d2, hor + st.y * F / d2); c.stroke(); } else c.fillRect(x, y, st.g, st.g);
      }
      if (aufgang) himmelsmond();
      // Wellen von fern nach nah. Sie wogen mit der Fahrt und schwenken leicht mit dem Finger
      woge = ruhig ? 0 : cam * 5; schwenk = ruhig ? 0 : Math.sin(cam * 1.1) * 7 + neig; treffer = [];
      const von = ab(tage, cam - .1), bis = ab(tage, cam - .5 + WEIT), klar = d => grenze((WEIT - d) / (WEIT * .65)) * grenze((d - .4) / .16);
      for (let i = bis - 1; i >= von; i--) {
        const t = tage[i], d = t.s - cam + .5, vd = i > von ? tage[i - 1].s - cam + .5 : 0;
        sternbild(t, d, klar(d)); welle(t, d, klar(d), vd && klar(vd) >= .62 ? Math.min(h + 4, hor + (BODEN + .09) * F / vd + 4) : h + 4, vd ? tage[i - 1] : null, vd);
      }
      maleSchilder();
    }

    /* ---------- Fahren und springen ---------- */
    // lesbar: Bei hohem Tempo verschwinden die Namen, oben steht dann nur noch der Monat. sprung: Ziel von Zeitleiste, Mausrad und Pfeiltasten
    let tempo = 1, kurs = 1, lesbar = 1, sprung = null, leiste = false, camVor = null, eilend = 0, titel = '', gesagt = '', monate = [];
    function eilt(dt) { const n = camVor === null ? 0 : Math.abs(cam - camVor) / dt; camVor = cam; eilend += (n - eilend) * Math.min(1, dt * 9); const l = 1 - grenze((eilend - .4) / .4); lesbar = l < .02 ? 0 : l > .98 ? 1 : l; }
    function zeigeTitel() { const schnell = lesbar < .5, w = schnell ? o.monat(tag.t) : tag.kopf[0]; if (w !== titel) { titel = w; hol('#ftag').textContent = w; el.classList.toggle('eilt', schnell); } }
    // Unten ist Jetzt, oben der Anfang, wie in der Timeline. Je Monat ein Strich
    const hoch = s => 1 - grenze(s / Math.max(.001, max));
    function baueZeit() {
      monate = []; let m = ''; for (const t of [...tage].reverse()) if (t.t.slice(0, 7) !== m) { m = t.t.slice(0, 7); monate.push({ t: t.t, cam: Math.min(max, Math.max(0, t.s - VORN)) }); }
      const z = hol('#fzeit'); z.hidden = max < 1.5; const hz = z.clientHeight || 300; let letzt = -99;
      z.innerHTML = `<i class="zl"></i>${monate.map(x => { const p = hoch(x.cam), wort = p * hz - letzt > 17; if (wort) letzt = p * hz; return `<i class="zm" data-p="${p}"></i>${wort ? `<span class="zw" data-p="${p}">${x.t.slice(5, 7) === '01' ? x.t.slice(0, 4) : o.monatKurz(x.t)}</span>` : ''}`; }).join('')}<i class="zk"></i><b class="zb num"></b>`;
      for (const x of z.querySelectorAll('[data-p]')) x.style.top = x.dataset.p * 100 + '%'; if (tag) zeigeZeit();
    }
    function zeigeZeit() {
      const z = hol('#fzeit'), k = z.querySelector('.zb'); if (!k) return; const p = hoch(cam) * 100, w = leiste || lesbar > .9 ? o.datum(tag.t) : o.monat(tag.t), n = String(Math.round(100 - p)); z.querySelector('.zk').style.top = k.style.top = p + '%';
      if (k.textContent !== w) { k.textContent = w; z.setAttribute('aria-valuetext', w); } if (z.getAttribute('aria-valuenow') !== n) z.setAttribute('aria-valuenow', n);
    }
    const springe = n => { sprung = Math.min(max, Math.max(0, n)); v = 0; if (wahl) waehle(null); if (laeuft) treibe(false); if (ruhig) { cam = sprung; if (!leiste) sprung = null; } los(); };
    // n Tage weiter in die Vergangenheit, minus zurück. Gezählt werden Tage mit Einträgen
    const tageWeiter = n => springe(tage[Math.min(tage.length - 1, Math.max(0, tagBei(tage, (sprung ?? cam) + VORN + .12).nr + n))].s - VORN);
    // Kopfzeile und Himmel folgen dem Tag, in dem man gerade ist
    function stand(steht) {
      const zk = hol('[data-frueck]'), da = String(cam <= .02); if (zk.getAttribute('aria-disabled') !== da) zk.setAttribute('aria-disabled', da);
      const t = tagBei(tage, cam + VORN + .12);
      if (t !== tag) { tag = t; t.kopf ||= o.kopf(t.t); hol('#fphase').textContent = t.kopf[1]; hol('#fphase').style.color = stil(t).ac; }
      zeigeTitel(); zeigeZeit();
      // Die Farben der Seite ziehen erst nach, wenn die Fahrt steht. Dann sagt das Vorleseprogramm auch erst den Tag
      if (steht && tag !== gefaerbt) { gefaerbt = tag; o.faerbe(stil(tag).hex); }
      if (steht && lesbar === 1 && gesagt !== tag.t) { gesagt = tag.t; hol('#fsagt').textContent = [o.tagText(tag.t), tag.marke, tag.krank?.text, tag.l.length === 1 ? T`1 Eintrag` : T`${tag.l.length} Einträge`].filter(Boolean).join(', '); }
      if (wahl && Math.abs(wahl.tag.s - cam - VORN) > (wahl.stern ? STERNNAH - .4 : .55)) waehle(null);
    }
    function takt(jetzt) {
      rahmen = 0; const dt = Math.min(.05, (jetzt - zuletzt) / 1000 || .016); zuletzt = jetzt;
      if (sprung !== null) { cam += (sprung - cam) * (1 - Math.exp(-dt * 11)); if (Math.abs(sprung - cam) < .002) { cam = sprung; if (!leiste) sprung = null; } }
      else if (!zieht || zieht.art === 'quer') {
        if (laeuft && Math.abs(v) < TREIBEN * ruhe() * tempo * 1.6) v += (TREIBEN * ruhe() * tempo * kurs - v) * Math.min(1, dt * 2); else v *= Math.exp(-dt * (Math.abs(v) > 1 ? .8 : 1.6));
        cam += v * dt; if (cam <= 0 || cam >= max) { cam = Math.min(max, Math.max(0, cam)); v = 0; if (laeuft) treibe(false); }
      }
      if (!zieht) neig *= Math.exp(-dt * 3);
      if (aufgang !== null) aufgang = Math.min(1, aufgang + dt / .9);
      if (q < 1 && zieht?.art !== 'quer') { q = Math.min(1, q + dt / .85); mische(); }
      const war = lesbar; eilt(dt); const ziel = tag && [...rgb(stil(tag).bg), ...rgb(stil(tag).ac)];
      const weiter = q < 1 || zieht || sprung !== null && Math.abs(sprung - cam) > .001 || aufgang !== null && aufgang < 1 || laeuft || Math.abs(v) > .001 || Math.abs(neig) > .3 || lesbar < 1 || war !== lesbar || ziel?.some((x, i) => x !== [...grund, ...himmel][i]);
      if (!weiter) v = 0;
      const gleitet = gleite(dt); stand(!weiter); bild(); if (weiter || gleitet) los();
    }
    const los = () => { if (rahmen || !offen) return; if (!zuletzt || performance.now() - zuletzt > 200) zuletzt = performance.now(); rahmen = requestAnimationFrame(takt); };
    // r: 1 fährt in die Vergangenheit, -1 zurück Richtung heute
    function treibe(an, r = 1) {
      laeuft = an; kurs = r; if (an) sprung = null; const vor = an && r > 0, k = hol('[data-flauf]'); hol('[data-frueck]').setAttribute('aria-pressed', an && r < 0); k.setAttribute('aria-pressed', vor); k.innerHTML = icon(vor ? 'halt' : 'los'); k.setAttribute('aria-label', vor ? T`Anhalten` : T`Treiben lassen`);
      if (an) los();
    }

    /* ---------- Karten ---------- */
    // Mehrere Einträge als Text: mit Uhrzeit, Name und Stärke. So zeigt es ein Bündel, und so liest sich der ganze Tag
    const reihen = es => `<ul class="fsam" tabindex="0" aria-label="${T`Einträge`}">${es.map(e => `<li><span class="num">${e.kind === 'periode' ? '' : esc(o.uhr(e))}</span><b>${esc(o.wort(e))}${e.dose ? ' ' + esc(e.dose) : ''}</b><i>${esc(o.staerke(e))}</i>${e.note ? `<span class="cap">${esc(e.note)}</span>` : ''}</li>`).join('')}</ul>`;
    const sammel = es => { const a = o.uhr(es[0]), z = o.uhr(es.at(-1)); return `<b>${T`${es.length} Einträge`}</b><span class="cap">${esc(o.tagText(Z.tag(es[0].t)))} · ${a === z ? a : T`${a} bis ${z}`}</span>${reihen(es)}`; };
    const ganz = t => `<b>${esc(o.tagText(t.t))}</b>${[t.marke, t.krank?.text].filter(Boolean).map(x => `<span class="cap">${esc(x)}</span>`).join('')}${t.l.length ? reihen(t.l) : `<span class="cap">${T`Nichts eingetragen`}</span>`}`;
    function waehle(d) {
      const k = hol('#fkarte'), drin = k.contains(document.activeElement); wahl = d; k.hidden = !d; k.innerHTML = !d ? '' : d.ganz ? ganz(d.tag) : d.bund ? sammel(d.bund) : o.karte(d.es);
      hol('#fliste').setAttribute('aria-expanded', !!d?.ganz); if (drin && !d) hol('#fliste').focus({ preventScroll: true });
      if (d) { v = 0; if (laeuft) treibe(false); } los();
    }
    // Der Nachtmodus geht abends auch mitten in der Fahrt an: Gemerkte Farben verfallen, alles andere bleibt stehen
    function umfaerben() { for (const t of tage) t.stil = t.weg = undefined; for (const l of [scheine, schattenJe]) for (const k in l) delete l[k]; gefaerbt = tag = grund = himmel = null; stand(true); bild(); }
    function zu() {
      if (!offen) return; offen = null; removeEventListener('nachtwechsel', umfaerben);
      cancelAnimationFrame(rahmen); clearTimeout(namenUhr); removeEventListener('resize', mass); waechter?.destroy?.(); el.remove(); document.body.classList.remove('faehrt');
      o.zu((tag || start).t, start.t);
    }
    let waechter = null;
    try { if (globalThis.CloseWatcher) { waechter = new CloseWatcher(); waechter.oncancel = e => { if (wahl && e.cancelable) { e.preventDefault(); waehle(null); } }; waechter.onclose = zu; } } catch (_) {} // Zurück-Taste am Handy: erst die Karte, dann die Drift

    /* ---------- Finger, Maus und Tasten ---------- */
    // Zeitleiste: ziehen springt, der Anfasser folgt dem Finger
    hol('#fzeit').addEventListener('pointerdown', ev => {
      const z = ev.currentTarget; if (leiste || zieht || ev.button) return; ev.preventDefault(); ev.stopPropagation(); leiste = true; z.classList.add('zieht'); z.focus({ preventScroll: true }); try { z.setPointerCapture(ev.pointerId); } catch (_) {}
      const nimm = e => { if (e.pointerId !== ev.pointerId) return; const r = z.getBoundingClientRect(); springe((1 - grenze((e.clientY - r.top) / r.height)) * max); };
      const aus = new AbortController(), ende = e => { if (e.pointerId !== ev.pointerId) return; aus.abort(); leiste = false; z.classList.remove('zieht'); los(); };
      z.addEventListener('pointermove', nimm, aus); z.addEventListener('pointerup', ende, aus); z.addEventListener('pointercancel', ende, aus); nimm(ev);
    });
    // Mit der Tastatur geht es dort Monat für Monat
    hol('#fzeit').addEventListener('keydown', ev => {
      const jetzt = sprung ?? cam, l = monate.map(x => x.cam).sort((a, b) => a - b), n = { ArrowUp: l.find(x => x > jetzt + .01) ?? max, ArrowDown: l.findLast(x => x < jetzt - .01) ?? 0, Home: max, End: 0 }[ev.key];
      if (n !== undefined) { ev.preventDefault(); ev.stopPropagation(); springe(n); }
    });
    // Längs ziehen fährt, Loslassen mit Schwung gleitet weiter. Quer wischen wechselt die Ansicht, die Wellen folgen dem Finger. Antippen zeigt einen Eintrag
    el.addEventListener('pointerdown', ev => {
      if (ev.target.closest('button,#fkarte,#fzeit') || zieht || leiste) return; sprung = null;
      zieht = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: ev.timeStamp, t0: ev.timeStamp, weg: 0, vor: v, flink: 0 }; v = 0;
      try { el.setPointerCapture(ev.pointerId); } catch (_) {}
      los();
    });
    el.addEventListener('pointermove', ev => {
      if (!zieht || ev.pointerId !== zieht.id) return;
      const ds = (ev.clientY - zieht.y) / 660, ms = Math.max(1, ev.timeStamp - zieht.t), quer = ev.clientX - zieht.x0; zieht.flink = Math.abs(ev.clientX - zieht.x) / ms;
      zieht.weg = Math.max(zieht.weg, Math.hypot(quer, ev.clientY - zieht.y0)); zieht.x = ev.clientX; zieht.y = ev.clientY; zieht.t = ev.timeStamp;
      if (zieht.weg < 8) return;
      if (!zieht.art) { zieht.art = Math.abs(quer) > Math.abs(ev.clientY - zieht.y0) * 1.2 ? 'quer' : 'laengs'; if (zieht.art === 'quer') { waehle(null); hinweis(0); if (q < 1) { q = 1; mische(); } } }
      if (zieht.art === 'quer') {
        const r = quer < 0 ? 1 : -1; if (zieht.r !== r) { zieht.r = richtung = r; ziele(nachbar(r)); }
        q = Math.min(.92, Math.max(0, Math.abs(quer) - 8) / (Math.min(b, 520) * .8)); mische(); const f = q > .4 ? zeigt : fokus; if (zieht.oben !== f) { zieht.oben = f; knoepfe(f); } return;
      }
      if (laeuft) treibe(false);
      cam = Math.min(max, Math.max(0, cam + ds)); v = v * .6 + ds / ms * 1000 * .4; neig = Math.max(-26, Math.min(26, (zieht.x0 - ev.clientX) * .14));
    });
    const lass = ev => {
      if (!zieht || ev.pointerId !== zieht.id) return;
      const z = zieht; zieht = null;
      if (z.art === 'quer') {
        v = 0; if (ev.type !== 'pointerup' || q <= .25 && !(q > .06 && z.flink > .35)) { richtung = -richtung; return setFokus(fokus); }
        fokus = zeigt; if (ruhig) { q = 1; mische(); } knoepfe(); return hinweis(3200);
      }
      if (z.weg < 8) { // getippt
        v = 0; if (ev.type !== 'pointerup' || ev.timeStamp - z.t0 > 500) return;
        const r = el.getBoundingClientRect(), t = getroffen(treffer, ev.clientX - r.left, ev.clientY - r.top, d => ((d.a ?? 1) < .6 ? 14 : 0) + (d.tag.s - cam) * 12 + (d.stern || d.tag === tag ? 0 : 26));
        return waehle(t && t.d !== wahl ? t.d : null);
      }
      if (ev.timeStamp - z.t > 90) v = 0; // erst angehalten, dann losgelassen
      else if (Math.abs(z.vor) > .25 && Math.sign(z.vor) === Math.sign(v)) v += z.vor * .9; // wer nachschiebt, wird schneller
      v = Math.max(-EILE, Math.min(EILE, v)); los();
    };
    el.addEventListener('pointerup', lass); el.addEventListener('pointercancel', lass);
    let radZeit = 0;
    el.addEventListener('wheel', ev => {
      if (ev.target.closest('.fsam')) return; ev.preventDefault();
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) * 1.5) { if (Math.abs(ev.deltaX) > 12 && ev.timeStamp - radZeit > 700) { radZeit = ev.timeStamp; schritt(ev.deltaX > 0 ? 1 : -1); } return; }
      // Eine Raste am Mausrad ist ungefähr ein Tag
      springe((sprung ?? cam) - Math.max(-400, Math.min(400, ev.deltaY * (ev.deltaMode ? 33 : 1))) * .0034);
    }, { passive: false });
    el.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); return wahl ? waehle(null) : zu(); }
      if (ev.key === 'Tab') { const l = [...el.querySelectorAll('button,#fzeit:not([hidden]),.fsam')], i = l.indexOf(document.activeElement); ev.preventDefault(); return l[(i + (ev.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.target.closest('.fsam')) return;
      const n = { ArrowUp: 1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[ev.key];
      if (n) { ev.preventDefault(); tageWeiter(n); } else if (D.pfeil(ev)) { ev.preventDefault(); schritt(D.pfeil(ev)); }
    });
    el.addEventListener('click', ev => {
      ev.stopPropagation(); const k = ev.target.closest('button'), d = k?.dataset; if (!k) return;
      if ('fzu' in d) zu(); else if ('fname' in d) hinweis(namenAn ? 0 : -1); else if (d.fs) schritt(+d.fs);
      else if ('fliste' in d) { waehle(wahl?.ganz ? null : { ganz: true, tag }); hol('.fsam')?.focus({ preventScroll: true }); }
      else if ('ftempo' in d) { tempo = TEMPO[(TEMPO.indexOf(tempo) + 1) % TEMPO.length]; k.textContent = tempo + '×'; k.setAttribute('aria-label', T`Tempo ${tempo}-fach`); k.classList.toggle('an', tempo > 1); if (!laeuft) treibe(true); }
      else if ('frueck' in d) { v = 0; if (cam > .02) treibe(!(laeuft && kurs < 0), -1); }
      else if ('flauf' in d) { const an = !laeuft || kurs < 0; if (laeuft) v = kurs < 0 ? 0 : Math.min(v, .3); treibe(an); }
    });
    offen = { zu }; addEventListener('nachtwechsel', umfaerben); addEventListener('resize', mass); ziele(); mische(); knoepfe(); stand(false); mass(); hinweis(4200); hol('[data-fzu]').focus({ preventScroll: true });
  }
  return { baue, ordne, hoehe, getroffen, zeitX, tagBei, auf, zu: () => offen?.zu(), offen: () => !!offen };
})();
