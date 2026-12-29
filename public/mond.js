// Der Mond am Himmel: Phase, Termine und Bild, alles aus dem Datum gerechnet. Er sagt nichts über die Person, ihren Zyklus oder ihr Befinden.
// alter geht von 0 bis 1: 0 ist Neumond, .5 Vollmond (Startbild.mondalter in start.js)
globalThis.Mond = (() => {
  const TAG = 864e5, UMLAUF = 29.530588853 * TAG, alter = ms => Startbild.mondalter(ms);
  const HAUPT = [[0, 'Neumond'], [.25, 'Zunehmender Halbmond'], [.5, 'Vollmond'], [.75, 'Abnehmender Halbmond']], ZWISCHEN = ['Zunehmende Sichel', 'Zunehmender Mond', 'Abnehmender Mond', 'Abnehmende Sichel'];
  // Abstand zum Ziel von -.5 bis .5, vorher negativ
  const fern = (ms, ziel) => (alter(ms) - ziel + 1.5) % 1 - .5;
  // Wann er das Ziel als Nächstes erreicht, ab ms: erst grob geschätzt, dann eingegrenzt
  function naechste(ziel, ab) {
    let t = ab + ((ziel - alter(ab) + 1) % 1) * UMLAUF;
    for (let i = 0; i < 8; i++) t -= fern(t, ziel) * UMLAUF;
    return t < ab - 1000 ? naechste(ziel, ab + TAG) : t;
  }
  // Name für einen Tag von Mitternacht bis Mitternacht. Neumond, Vollmond und die Halbmonde gelten nur an ihrem Tag
  function name(von, bis) {
    const h = HAUPT.find(([z]) => fern(von, z) < 0 && fern(von, z) > -.1 && fern(bis, z) >= 0);
    return h ? h[1] : ZWISCHEN[Math.floor(alter((von + bis) / 2) * 4)];
  }
  const hell = a => (1 - Math.cos(a * 2 * Math.PI)) / 2;
  // Springflut bei Neumond und Vollmond (1), Nippflut bei Halbmond (0)
  const flut = a => (1 + Math.cos(a * 4 * Math.PI)) / 2;
  // Beleuchteter Teil einer Scheibe mit Radius r um c. Zunehmend ist rechts hell
  function licht(a, r, c) {
    const zu = a < .5, w = Math.cos(a * 2 * Math.PI), rx = Math.round(Math.abs(w) * r * 100) / 100;
    return `M${c} ${c - r}A${r} ${r} 0 0 ${zu ? 1 : 0} ${c} ${c + r}A${rx} ${r} 0 0 ${zu === w > 0 ? 0 : 1} ${c} ${c - r}Z`;
  }
  const KRATER = [[-.34, -.28, .27], [.2, -.5, .15], [.14, .22, .25], [-.42, .4, .14], [.56, -.06, .13]].map(([x, y, q]) => `<circle cx="${22 + x * 20}" cy="${22 + y * 20}" r="${q * 20}"/>`).join('');
  const bild = (a, krater = true) => `<svg class="mond" viewBox="0 0 44 44" aria-hidden="true"><circle class="mdunkel" cx="22" cy="22" r="20"/><path class="mhell" d="${licht(a, 20, 22)}"/>${krater ? `<g class="mkrater">${KRATER}</g>` : ''}<circle class="mrand" cx="22" cy="22" r="20"/></svg>`;
  return { alter, naechste, name, hell, flut, licht, bild, HAUPT, ZWISCHEN };
})();
