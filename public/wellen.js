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
  // Viel hebt mehr als wenig, aber nie über 1
  const hub = n => 1 - Math.exp(-Math.max(0, n) / 4);
  const berg = (x, mitte) => Math.exp(-(((x - mitte) / .13) ** 2));
  // Höhe des Kamms an der Stelle x von 0 bis 1, je kleiner desto höher. versatz lässt jeden Tag etwas anders schwingen
  const kamm = (links, rechts, versatz) => x => 44 + 2.5 * Math.sin(x * 7 + versatz) - 36 * (hub(links) * berg(x, .2) + hub(rechts) * berg(x, .8));
  return {
    kamm,
    tag: (links, rechts, versatz = 0, farbe = '') => svg(linie(kamm(links, rechts, versatz), 400, 32), 400, 150, ` class="welle"${farbe ? ` color="${farbe}"` : ''}`),
    // Drei Lagen. Jede wiederholt sich nach der halben Breite, damit das Rollen nahtlos ist
    meer: () => [[9, 0, 1], [7, 2, 2], [6, 4, 1]].map(([h, v, n], i) => svg(linie(x => 14 + h * Math.sin(x * 4 * Math.PI * n + v), 800, 48), 800, 200, ` class="see see${i + 1}"`)).join(''),
  };
})();
