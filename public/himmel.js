// Was am Himmel mitläuft, wenn es nicht der Zyklus ist: Mondphase, Jahreszeit, Stimmung oder nichts. Alles aus dem Datum oder den eigenen Einträgen, kein Dienst.
// Jede Farbe ist ein Paar wie in daten.js: Grund und Akzent. Welche Art gilt, steht in meta/start (himmel)
globalThis.Himmel = (() => {
  const ARTEN = [['zyklus', 'Zyklus'], ['mond', 'Mondphasen'], ['jahr', 'Jahreszeit'], ['stimmung', 'Stimmung'], ['ruhig', 'Nichts']], RUHIG = ['#14113A', '#B3A6FF'];
  const mische = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, '0')).join('');
  // Mitte der Jahreszeiten als Tag im Jahr, dazwischen fließt es. Die Worte wechseln mit dem Monat, wie im Wetterbericht. Gilt für die Nordhalbkugel
  const JAHR = [[15, '#0C1E33', '#A9D6FF'], [105, '#12291A', '#A8E6A1'], [196, '#2E2208', '#FFD77A'], [288, '#2E150B', '#FFB07A'], [380, '#0C1E33', '#A9D6FF']], ZEITEN = ['Winter', 'Frühling', 'Sommer', 'Herbst'];
  const STIMMUNG = ['#2E1014', '#2C1B0C', '#101F3A', '#18290F', '#092823'];
  // Nur eine Art, die es gibt. Ohne Wahl läuft der Zyklus mit, und ohne Zyklus nichts
  const art = (wahl, zyklus) => ARTEN.some(([k]) => k === wahl) && (wahl !== 'zyklus' || zyklus) ? wahl : zyklus ? 'zyklus' : 'ruhig';
  // t ist ein Tag, stufe die Stimmung dieses Tages von 1 bis 5. Beim Zyklus kommt null, den kennt app.js
  function tag(art, t, stufe) {
    if (art === 'mond') { const m = Zyklus.datum(t).setHours(0, 0, 0, 0), h = Mond.hell(Mond.alter(Zyklus.datum(t).getTime())); return { f: [mische('#080914', '#2A2E58', h), mische('#9F9BD0', '#F1EEFF', h)], wort: Mond.name(m, Zyklus.datum(Zyklus.plus(t, 1)).setHours(0, 0, 0, 0)) }; }
    if (art === 'jahr') {
      const d = Zyklus.datum(t); let n = Zyklus.abstand(t.slice(0, 4) + '-01-01', t) + 1; if (n < 15) n += 365;
      const i = JAHR.findLastIndex(x => n >= x[0]), a = JAHR[i], b = JAHR[i + 1], p = (n - a[0]) / (b[0] - a[0]);
      return { f: [mische(a[1], b[1], p), mische(a[2], b[2], p)], wort: ZEITEN[Math.floor((d.getMonth() + 1) % 12 / 3)] };
    }
    if (art === 'stimmung') return STIMMUNG[stufe - 1] ? { f: [STIMMUNG[stufe - 1], DATEN.stimmen[stufe - 1][1]], wort: DATEN.stimmen[stufe - 1][0] } : { f: ['#17152E', '#C3BDEB'], wort: 'Stimmung offen' };
    return art === 'ruhig' ? { f: RUHIG, wort: 'Himmel' } : null;
  }
  return { ARTEN, art, tag, mische };
})();
