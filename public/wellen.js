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
  // versatz lässt jeden Tag etwas anders schwingen, mit dem Aufruhr wird das Wasser kabbelig
  const kamm = (aufruhr, links, rechts, versatz) => x => 45 + 1.5 * Math.sin(x * 7 + versatz) + 2 * aufruhr * Math.sin(x * 31 + versatz * 2) - 38 * aufruhr * (links * berg(x, .2) + rechts * berg(x, .8));
  return {
    kamm, anteile,
    tag: (aufruhr, links, rechts, versatz = 0, farbe = '') => svg(linie(kamm(aufruhr, links, rechts, versatz), 400, 40), 400, 150, ` class="welle"${farbe ? ` color="${farbe}"` : ''}`),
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
    // Drei Lagen. Jede wiederholt sich nach der halben Breite, damit das Rollen nahtlos ist
    meer: () => [[9, 0, 1], [7, 2, 2], [6, 4, 1]].map(([h, v, n], i) => svg(linie(x => 14 + h * Math.sin(x * 4 * Math.PI * n + v), 800, 48), 800, 200, ` class="see see${i + 1}"`)).join(''),
  };
})();
