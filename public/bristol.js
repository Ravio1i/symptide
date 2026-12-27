// Form der Bristol-Skala, stufenlos von 1 (harte Klümpchen) bis 7 (flüssig), ohne DOM.
// Neun weiche Ellipsen und drei Tropfen wandern zwischen sieben Stellungen. Ihre gemeinsame Hülle ist der Umriss,
// so wachsen Klümpchen zusammen, reißen und zerlaufen. Heraus kommen feste Pfade statt SVG-Filter, Safari zeigt die unscharf
globalThis.Bristol = (() => {
  const B = 160, H = 84, S = 2, NX = B / S + 1, NY = H / S + 1;
  const reihe = f => Array.from({ length: 9 }, (_, i) => f(i - 4, i));
  // Je Typ zwölfmal [x, y, halbe Breite, halbe Höhe], die letzten drei sind die Tropfen
  const FORM = [
    [[25, 52, 9, 8], [41, 35, 9.5, 9], [51, 57, 8.5, 8], [66, 41, 9, 8.5], [80, 59, 9.5, 8.5], [92, 37, 10, 9], [106, 56, 9, 8.5], [120, 39, 8.5, 8.5], [136, 53, 9.5, 9], [51, 57, 1, 1], [92, 37, 1, 1], [120, 39, 1, 1]],
    [...reihe((d, i) => [80 + d * 12.6, 43 + [2, -3, 2, -1, 3, -2, 2, -3, 1][i], 9.5, [11, 14, 12.5, 15, 13, 15, 12.5, 14, 10.5][i]]), [54, 44, 1, 1], [92, 42, 1, 1], [118, 43, 1, 1]],
    [...reihe((d, i) => [80 + d * 13, 43 + 1.5 * Math.sin(d * .8), 13, [11.5, 14, 14.5, 14.5, 15, 14.5, 14.5, 14, 11][i]]), [54, 44, 1, 1], [92, 42, 1, 1], [118, 43, 1, 1]],
    [...reihe((d, i) => [80 + d * 13.8, 43 + 6.5 * Math.sin(d * 1.05 + .3), 13, [7.5, 9.5, 10.5, 11, 11, 11, 10.5, 9, 6][i]]), [54, 44, 1, 1], [92, 42, 1, 1], [118, 43, 1, 1]],
    [[26, 47, 9, 8.5], [34, 50, 12, 10.5], [42, 46, 9, 8.5], [71, 39, 10, 9.5], [80, 36, 12, 11], [89, 40, 10, 9.5], [116, 50, 9, 8.5], [125, 53, 12, 10], [134, 49, 9, 8], [42, 50, 1, 1], [89, 42, 1, 1], [125, 50, 1, 1]],
    [[22, 50, 11, 6.5], [35, 56, 15, 8], [47, 43, 13, 8], [66, 50, 15, 8.5], [81, 39, 17, 9], [96, 54, 15, 8.5], [109, 42, 13, 7.5], [124, 53, 15, 8], [139, 45, 9, 6], [58, 68, 4, 2.6], [104, 26, 4, 2.6], [146, 62, 3.4, 2.4]],
    [[24, 50, 14, 6.5], [37, 54, 18, 9], [52, 45, 18, 9.5], [66, 55, 20, 10.5], [82, 44, 22, 11], [98, 55, 21, 10.5], [113, 45, 19, 9.5], [125, 53, 17, 8.5], [138, 49, 12, 6], [40, 22, 6, 3.4], [121, 20, 7.5, 4], [140, 73, 6, 3]],
  ];
  // Verschmelzen, Unruhe am Rand, ihre Feinheit, Risse, Glanz, wie leicht es schwappt, dann die Farbe in Rot, Grün, Blau
  const ART = [
    [1.1, .7, .16, 0, .25, .12, 146, 101, 66], [2, .9, .17, .35, .3, .16, 158, 111, 73], [5, .5, .15, 1, .3, .22, 172, 124, 82], [7, .15, .1, 0, .65, .4, 185, 138, 94],
    [2, .5, .13, 0, .55, .55, 190, 145, 100], [2.6, 3, .33, 0, .5, .8, 194, 151, 103], [4.5, 1.6, .085, 0, 1, 1, 205, 166, 112],
  ];
  // Risse hängen an ihrer Ellipse und laufen von ihrer Mitte aus
  const RISSE = [[1, 'M-3-12l4 6-3 5 2 3'], [2, 'M3 13l-3-6 4-4'], [4, 'M-4-13l3 7-4 4 2 4'], [5, 'M5 12l-2-7 3-3'], [6, 'M-1-13l3 6-4 5'], [7, 'M2 12l-4-5 2-4']], GLANZ = [0, 1, 3, 4, 6, 7];
  const klemme = v => Math.max(1, Math.min(7, v));
  // Weich durch alle sieben Stellungen, an jeder ganzen Stufe genau die Vorlage
  const zwischen = (l, v) => {
    const x = klemme(v) - 1, i = Math.min(5, Math.floor(x)), t = x - i, p = l[Math.max(0, i - 1)], a = l[i], b = l[i + 1], c = l[Math.min(6, i + 2)];
    return a.map((_, n) => a[n] + .5 * t * (b[n] - p[n] + t * (2 * p[n] - 5 * a[n] + 4 * b[n] - c[n] + t * (3 * (a[n] - b[n]) + c[n] - p[n]))));
  };
  const f = n => Math.round(n * 100) / 100, feld = new Float32Array(NX * NY);
  // Abstand zur Hülle an jedem Gitterpunkt, innen negativ. Am Rand der Zeichnung ist immer außen, so schließt sich jede Linie
  // Jede Ellipse rechnet nur in ihrer Nähe, und die Unruhe ist nach Spalten und Zeilen getrennt, damit es am Handy flüssig bleibt
  function fuelle(e, [k, amp, fein], t) {
    feld.fill(0); const nah = 7 * k;
    for (const [ex, ey, a, b] of e) {
      const kl = Math.min(a, b), wx = a * (1 + nah / kl), wy = b * (1 + nah / kl), i1 = Math.min(NX - 2, Math.floor((ex + wx) / S)), j1 = Math.min(NY - 2, Math.floor((ey + wy) / S));
      for (let j = Math.max(1, Math.ceil((ey - wy) / S)); j <= j1; j++) {
        const w = (j * S - ey) / b, ww = w * w, wb = ww / (b * b);
        for (let i = Math.max(1, Math.ceil((ex - wx) / S)), n = j * NX + i; i <= i1; i++, n++) {
          const u = (i * S - ex) / a, uu = u * u, q = Math.sqrt(uu + ww), ab = q < .05 ? -kl : q * (q - 1) / Math.sqrt(uu / (a * a) + wb);
          if (ab < nah) feld[n] += Math.exp(-ab / k);
        }
      }
    }
    const spalte = Array.from({ length: NX }, (_, i) => { const x = i * S * fein; return [Math.sin(x + 1.3 + t), Math.sin(x * 1.9 + 2 + t * 1.3), Math.cos(x * 1.9 + 2 + t * 1.3)]; });
    for (let j = 0, n = 0; j < NY; j++) {
      const y = j * S * fein, c = Math.cos(y * 1.25 - t * .7), co = Math.cos(y * 1.6), si = Math.sin(y * 1.6);
      for (let i = 0; i < NX; i++, n++) { const s = spalte[i]; feld[n] = !i || !j || i === NX - 1 || j === NY - 1 ? 9 : feld[n] ? -k * Math.log(feld[n]) + amp * (s[0] * c + .6 * (s[1] * co - s[2] * si)) : nah + amp * 2; }
    }
  }
  // Höhenlinie bei h als weiche geschlossene Kurven (Marching Squares), um dx und dy verschoben
  function linie(h, dx = 0, dy = 0) {
    const nach = new Map(), punkt = new Map();
    const kante = (a, b) => { const k = a < b ? a * 2 + (b - a > 1 ? 1 : 0) : b * 2 + (a - b > 1 ? 1 : 0); if (!punkt.has(k)) { const t = (h - feld[a]) / (feld[b] - feld[a]), ax = a % NX, ay = (a - ax) / NX, bx = b % NX, by = (b - bx) / NX; punkt.set(k, [(ax + (bx - ax) * t) * S + dx, (ay + (by - ay) * t) * S + dy]); } return k; };
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const o = j * NX + i, e = [o, o + 1, o + NX + 1, o + NX], in_ = e.map(n => feld[n] < h), rein = [], raus = [];
      for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; if (in_[n] !== in_[m]) (in_[n] ? raus : rein).push([n, kante(e[n], e[m])]); }
      // Innen liegt immer auf derselben Seite, darum hat jeder Punkt genau einen Nachfolger
      for (const [n, k] of raus) nach.set(k, rein.map(([m, q]) => [(m - n + 4) % 4, q]).sort((a, b) => b[0] - a[0])[0][1]);
    }
    let d = '';
    while (nach.size) {
      const l = []; let k = nach.keys().next().value;
      while (nach.has(k)) { const q = nach.get(k); nach.delete(k); l.push(punkt.get(k)); k = q; }
      if (l.length < 5) continue;
      const m = (a, b) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
      d += 'M' + m(l.at(-1), l[0]) + l.map((p, i) => `Q${f(p[0])} ${f(p[1])} ${m(p, l[(i + 1) % l.length])}`).join('') + 'z';
    }
    return d;
  }
  const farbe = (c, x) => `rgb(${c.map(n => Math.round(x > 0 ? n + (255 - n) * x : n * (1 + x))).join()})`;
  // Alles, was sich mit der Stufe ändert. schwapp: wie weit die Masse gerade nachhängt, t: Lauf der Unruhe am Rand
  function form(v, schwapp = 0, t = 0) {
    const [k, amp, fein, riss, glanz, weich, ...c] = zwischen(ART, v), s = schwapp * weich;
    // Oben hängt mehr nach als unten, und was sich streckt, wird flacher
    const e = FORM[0].map((_, i) => zwischen(FORM.map(x => x[i]), v)).map(([x, y, a, b], i) => [x + s * (1 + (44 - y) / 40 + .25 * Math.sin(i * 2.1)), y + Math.abs(schwapp) * (1 - weich) * .35 * Math.sin(i * 1.7 + t * 6), Math.max(.6, a * (1 + Math.abs(s) * .012)), Math.max(.6, b * (1 - Math.abs(s) * .014))]);
    fuelle(e, [Math.max(.8, k), Math.max(0, amp), fein], t);
    return {
      rand: linie(0), mitte: linie(-2.6, -.7, -1), hell: linie(-6.4, -1.6, -2.4), farben: [farbe(c, 0), farbe(c, .1), farbe(c, .2), farbe(c, -.42)],
      risse: RISSE.map(([i, d]) => [d, `translate(${f(e[i][0])} ${f(e[i][1])})`]), riss: f(Math.max(0, Math.min(1, riss))),
      glanz: GLANZ.map(i => { const [x, y, a, b] = e[i]; return `M${f(x - a * .5)} ${f(y - b * .42)}q${f(a * .35)} ${f(-b * .26)} ${f(a * .75)} ${f(-b * .1)}`; }).join(''), glanzStark: f(.35 + .6 * Math.max(0, Math.min(1, glanz))), schatten: f(.26 - .18 * weich),
      // Ab breiig steht ein nasser Rand um die Masse
      film: v > 5.5 ? linie(3.6) : '', nass: f(Math.max(0, Math.min(.38, (v - 5.5) * .26))),
    };
  }
  const svg = v => {
    const x = form(v);
    return `<svg class="bform" viewBox="0 0 ${B} ${H}" aria-hidden="true"><path class="schatten" d="${x.rand}" opacity="${x.schatten}" transform="translate(1.5 3.5)"/><path class="film" d="${x.film}" fill="${x.farben[0]}" opacity="${x.nass}"/><path class="rand" d="${x.rand}" fill="${x.farben[0]}" stroke="${x.farben[3]}"/><path class="innen" d="${x.mitte}" fill="${x.farben[1]}"/><path class="hell" d="${x.hell}" fill="${x.farben[2]}"/>${x.risse.map(([d, wo]) => `<path class="riss" pathLength="1" d="${d}" transform="${wo}" stroke="${x.farben[3]}" stroke-dashoffset="${1 - x.riss}" opacity="${x.riss}"/>`).join('')}<path class="glanz" d="${x.glanz}" opacity="${x.glanzStark}"/></svg>`;
  };
  // Dieselbe Zeichnung in einem schon vorhandenen svg() weiterbewegen
  function male(el, v, schwapp, t) {
    const x = form(v, schwapp, t), setze = (n, o) => { for (const k in o) n.setAttribute(k, o[k]); }, [schatten, film, rand, mitte, hell] = el.children;
    setze(schatten, { d: x.rand, opacity: x.schatten }); setze(film, { d: x.film, fill: x.farben[0], opacity: x.nass }); setze(rand, { d: x.rand, fill: x.farben[0], stroke: x.farben[3] }); setze(mitte, { d: x.mitte, fill: x.farben[1] }); setze(hell, { d: x.hell, fill: x.farben[2] });
    x.risse.forEach(([, transform], i) => setze(el.children[5 + i], { transform, stroke: x.farben[3], 'stroke-dashoffset': 1 - x.riss, opacity: x.riss }));
    setze(el.lastElementChild, { d: x.glanz, opacity: x.glanzStark });
  }
  return { form, svg, male };
})();
