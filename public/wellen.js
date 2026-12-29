// Gezeiten: Jeder Tag der Timeline ist eine Welle, unter „Jetzt“ liegt das Meer. Hier entstehen nur die Linien, Farbe und Bewegung stehen in app.css
globalThis.Wellen = (() => {
  const r = n => Math.round(n * 10) / 10;
  // Weiche Linie durch Punkte, die gleichmäßig von links nach rechts liegen
  function linie(hoehe, breite, n) {
    const p = Array.from({ length: n + 1 }, (_, i) => [breite * i / n, hoehe(i / n)]);
    let d = `M0 ${r(p[0][1])}`;
    for (let i = 1; i < n; i++) d += `Q${r(p[i][0])} ${r(p[i][1])} ${r((p[i][0] + p[i + 1][0]) / 2)} ${r((p[i][1] + p[i + 1][1]) / 2)}`;
    return d + `L${breite} ${r(p[n][1])}`;
  }
  const svg = (kamm, b, h, zusatz) => `<svg${zusatz} viewBox="0 0 ${b} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="wasser" d="${kamm}V${h}H0z"/><path class="kamm" d="${kamm}"/></svg>`;
  const berg = (x, mitte) => Math.exp(-(((x - mitte) / .13) ** 2));
  // Die schwerere Seite trägt die volle Höhe. War nichts, aber die Stimmung schlecht, heben sich beide
  const anteile = (k, g) => { const m = Math.max(k, g); return m ? [.2 + .8 * (k / m), .2 + .8 * (g / m)] : [1, 1]; };
  // Höhe des Kamms an der Stelle x von 0 bis 1, je kleiner desto höher. aufruhr geht von 0 (glatt) bis 1 (Sturm), links und rechts sind Anteile daran
  // Auf breiten Fenstern geht x über 0 und 1 hinaus, dort laufen die Berge in immer kleineren Wellen aus
  // versatz lässt jeden Tag etwas anders schwingen, mit dem Aufruhr wird das Wasser kabbelig
  const aus = x => x < .2 ? .2 - x : x > .8 ? x - .8 : 0, echo = x => { const n = Math.round(aus(x) / .62); return n ? .6 ** n * Math.exp(-(((aus(x) - n * .62) / .17) ** 2)) : 0; };
  const kamm = (aufruhr, links, rechts, versatz) => x => 45 + 1.5 * Math.sin(x * 7 + versatz) + 2 * aufruhr * Math.sin(x * 31 + versatz * 2) - 38 * aufruhr * (links * berg(x, .2) + rechts * berg(x, .8) + (x < .5 ? links : rechts) * echo(x));
  return {
    kamm, anteile,
    tag: (aufruhr, links, rechts, versatz = 0, farbe = '', breit = 1) => { // breit: wie viele Spalten das Fenster breit ist
      const k = kamm(aufruhr, links, rechts, versatz), b = Math.round(400 * breit);
      return svg(linie(x => k(.5 + (x - .5) * breit), b, Math.round(40 * breit)), b, 150, ` class="welle"${farbe ? ` color="${farbe}"` : ''}`);
    },
    // Tage nebeneinander als eine Welle, im Kalender je Woche, im Rückblick für den ganzen Zeitraum und je Symptom.
    // werte je Tag von 0 bis 1 oder null. Ein Tag ohne Einträge bleibt leer, denn flach hieße ruhig.
    // vor und nach sind die Tage nebenan, damit die Welle am Rand der Woche weiterläuft. Bild 350 breit, h hoch
    hub: (a, h = 30) => r(h - 2 - (h - 4) * a ** .8), // etwas gestreckt, damit auch ein mittlerer Tag im kleinen Bild zu sehen ist
    folge(werte, farben, { vor = null, nach = null, id = 'w', h = 30 } = {}) {
      const n = werte.length, w = 350 / n, alle = [vor, ...werte, nach], x = i => r(w * (i - .5)), y = a => this.hub(a, h), rand = w * .42; let kamm = '', flaeche = '';
      for (let i = 1; i <= n; i++) {
        if (alle[i] === null) continue;
        // Nebenan nichts: auslaufen bis zum Rand des Tages. Sonst läuft die Linie bis zur Mitte zwischen beiden
        const a = i, links = alle[i - 1] !== null; while (i < n && alle[i + 1] !== null) i++;
        const rechts = alle[i + 1] !== null, y0 = links ? r((y(alle[a - 1]) + y(alle[a])) / 2) : h - 1, y1 = rechts ? r((y(alle[i]) + y(alle[i + 1])) / 2) : h - 1, x0 = r(x(a) - (links ? w / 2 : rand)), x1 = r(x(i) + (rechts ? w / 2 : rand));
        let d = `M${x0} ${y0}C${r(x0 + w * .2)} ${y0} ${r(x(a) - w * .22)} ${y(alle[a])} ${x(a)} ${y(alle[a])}`;
        for (let k = a + 1; k <= i; k++) { const m = r(x(k) - w / 2); d += `C${m} ${y(alle[k - 1])} ${m} ${y(alle[k])} ${x(k)} ${y(alle[k])}`; }
        d += `C${r(x(i) + w * .22)} ${y(alle[i])} ${r(x1 - w * .2)} ${y1} ${x1} ${y1}`;
        kamm += d; flaeche += `${d}V${h}H${x0}z`;
      }
      if (!kamm) return '';
      const stufen = farben.map((f, i) => `<stop offset="${r(100 * (i + .5) / n)}%" stop-color="${f}"/>`).join('');
      return `<svg class="folge" viewBox="0 0 350 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="350" y1="0" y2="0">${stufen}</linearGradient></defs><path d="${flaeche}" fill="url(#${id})" fill-opacity=".3"/><path d="${kamm}" fill="none" stroke="url(#${id})" stroke-width="1.75" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
    },
    // Drei Lagen. Jede wiederholt sich nach der halben Breite, damit das Rollen nahtlos ist. mal: so oft passt das Muster in ein breites Fenster
    // kraft: wie hoch die Wellen gehen, 1 ist normal (Springflut und Nippflut, siehe mond.js)
    meer: (mal = 1, kraft = 1) => [[9, 0, 1], [7, 2, 2], [6, 4, 1]].map(([h, v, n], i) => svg(linie(x => Math.max(14, 9 * kraft + 2) + h * kraft * Math.sin(x * 4 * Math.PI * n * mal + v), 800 * mal, 48 * mal), 800 * mal, 200, ` class="see see${i + 1}"`)).join(''),
    // Karte für die Lichtbrechung der Glaslinse, n mal n Bildpunkte: Rot und Grün sagen, wie weit das Bild dahinter nach innen rückt.
    // 128 heißt gar nicht. In der Mitte ist das Glas klar, erst zum Rand hin bricht es
    linse(n) {
      const p = new Uint8ClampedArray(n * n * 4);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = (i + .5) * 2 / n - 1, v = (j + .5) * 2 / n - 1, w = Math.hypot(u, v) || 1, k = w < 1 ? Math.max(0, (w - .45) / .55) ** 2 : 0;
        p.set([128 - 127 * k * u / w, 128 - 127 * k * v / w, 128, 255], (j * n + i) * 4);
      }
      return p;
    },
  };
})();
