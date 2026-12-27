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
    // Mehrere Tage als eine Welle im Rückblick: aufruhr je Tag von 0 bis 1, Farbe je Tag. Bild 350 breit, 104 hoch, hoehe() auch für die Gesichter
    hoehe: a => r(88 - 50 * a),
    folge(aufruhr, farben) {
      const n = aufruhr.length, x = i => r(350 * (i + .5) / n), y = aufruhr.map(a => this.hoehe(a));
      let d = `M0 ${y[0]}L${x(0)} ${y[0]}`;
      for (let i = 1; i < n; i++) { const m = r((x(i - 1) + x(i)) / 2); d += `C${m} ${y[i - 1]} ${m} ${y[i]} ${x(i)} ${y[i]}`; }
      d += `L350 ${y[n - 1]}`;
      const stufen = farben.map((f, i) => `<stop offset="${r(100 * (i + .5) / n)}%" stop-color="${f}"/>`).join('');
      return `<svg class="folge" viewBox="0 0 350 104" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fgrad" gradientUnits="userSpaceOnUse" x1="0" x2="350" y1="0" y2="0">${stufen}</linearGradient></defs><path d="${d}V104H0z" fill="url(#fgrad)" fill-opacity=".18"/><path d="${d}" fill="none" stroke="url(#fgrad)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
    },
    // Eine Woche im Kalender als eine Welle: aufruhr je Tag von 0 bis 1 oder null. Ein Tag ohne Einträge bleibt leer, denn flach hieße ruhig.
    // vor und nach sind die Tage nebenan, damit die Welle am Rand der Woche weiterläuft. Bild 350 breit, 30 hoch
    hub: a => r(28 - 26 * a ** .8), // etwas gestreckt, damit auch ein mittlerer Tag im kleinen Bild zu sehen ist
    woche(aufruhr, farben, vor = null, nach = null, id = 'w') {
      const alle = [vor, ...aufruhr, nach], x = i => 50 * i - 25, y = a => this.hub(a); let kamm = '', flaeche = '';
      for (let i = 1; i <= 7; i++) {
        if (alle[i] === null) continue;
        // Nebenan nichts: auslaufen bis zum Rand des Tages. Sonst läuft die Linie bis zur Mitte zwischen beiden
        const a = i, links = alle[i - 1] !== null; while (i < 7 && alle[i + 1] !== null) i++;
        const rechts = alle[i + 1] !== null, y0 = links ? r((y(alle[a - 1]) + y(alle[a])) / 2) : 29, y1 = rechts ? r((y(alle[i]) + y(alle[i + 1])) / 2) : 29, x0 = x(a) - (links ? 25 : 21), x1 = x(i) + (rechts ? 25 : 21);
        let d = `M${x0} ${y0}C${x0 + 10} ${y0} ${x(a) - 11} ${y(alle[a])} ${x(a)} ${y(alle[a])}`;
        for (let n = a + 1; n <= i; n++) d += `C${x(n) - 25} ${y(alle[n - 1])} ${x(n) - 25} ${y(alle[n])} ${x(n)} ${y(alle[n])}`;
        d += `C${x(i) + 11} ${y(alle[i])} ${x1 - 10} ${y1} ${x1} ${y1}`;
        kamm += d; flaeche += `${d}V30H${x0}z`;
      }
      if (!kamm) return '';
      const stufen = farben.map((f, i) => `<stop offset="${r(100 * (i + .5) / 7)}%" stop-color="${f}"/>`).join('');
      return `<svg class="wo7" viewBox="0 0 350 30" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="350" y1="0" y2="0">${stufen}</linearGradient></defs><path d="${flaeche}" fill="url(#${id})" fill-opacity=".3"/><path d="${kamm}" fill="none" stroke="url(#${id})" stroke-width="1.75" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
    },
    // Drei Lagen. Jede wiederholt sich nach der halben Breite, damit das Rollen nahtlos ist. mal: so oft passt das Muster in ein breites Fenster
    meer: (mal = 1) => [[9, 0, 1], [7, 2, 2], [6, 4, 1]].map(([h, v, n], i) => svg(linie(x => 14 + h * Math.sin(x * 4 * Math.PI * n * mal + v), 800 * mal, 48 * mal), 800 * mal, 200, ` class="see see${i + 1}"`)).join(''),
  };
})();
