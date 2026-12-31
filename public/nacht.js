// Nachtmodus: dunkler, wärmer und mit weniger Blau, in drei Stufen. Eingestellt wird er in meta/nacht: { art: 'aus', 'abends' oder 'an', stufe, von, bis }.
// Er tauscht die Farben in DATEN und setzt die Variablen aus app.css. Ohne Nachtmodus bleibt alles, wie es dort steht. nf() übersetzt feste Farben auf Leinwänden.
// Je Stufe: hell ist die Schrift, leise die ruhige Schrift, voll gefüllte Flächen, dann Phasen und Schwangerschaft (Grund, Akzent), Stimmungen und Gefühle.
// Neue Farben prüft test/nacht.test.mjs auf Kontrast und darauf, dass man sie auseinanderhalten kann
globalThis.Nacht = (() => {
  const FARBEN = {
    sanft: { name: 'Sanft', hell: '#EED9BD', leise: '#C4AA90', voll: '#D6B78F', warn: '#F0A08C',
      phasen: { m: ['#1C0A0D', '#EF8C80'], f: ['#0B1610', '#A3CC92'], o: ['#1A1204', '#EBBE5E'], l: ['#140D1A', '#C4A2C6'] },
      schwanger: [['#0C141A', '#A2B9BA'], ['#0B1615', '#9CC4B2'], ['#12121C', '#B3B0C6']],
      stimmen: ['#F07F70', '#EBA45F', '#A9AEB8', '#C2CC6A', '#7CC7A0'],
      stimmung: { Wut: '#EE7657', Gereizt: '#EE7657', Traurig: '#9298B4', Antriebslos: '#9298B4', Ängstlich: '#86B5AC', Unruhig: '#86B5AC', Überfordert: '#86B5AC', 'Gut gelaunt': '#EBBE5E' } },
    kerze: { name: 'Kerze', hell: '#DFB284', leise: '#B0875F', voll: '#B98A52', warn: '#E07F5C',
      phasen: { m: ['#120506', '#DE6650'], f: ['#080C05', '#98A858'], o: ['#100A02', '#DEA236'], l: ['#0D070A', '#B4858C'] },
      schwanger: [['#090B0B', '#9C9A84'], ['#080C09', '#92A27A'], ['#0C090C', '#A8909A']],
      stimmen: ['#DE5C48', '#DB8A3C', '#A58D80', '#B9AE48', '#76A468'],
      stimmung: { Wut: '#DC5C3A', Gereizt: '#DC5C3A', Traurig: '#97828A', Antriebslos: '#97828A', Ängstlich: '#8E9C74', Unruhig: '#8E9C74', Überfordert: '#8E9C74', 'Gut gelaunt': '#DEA236' } },
    glut: { name: 'Glut', hell: '#E07C4C', leise: '#C36B47', voll: '#C45E36', warn: '#EC604A',
      phasen: { m: ['#0A0101', '#E6432F'], f: ['#050301', '#998338'], o: ['#080400', '#E2932E'], l: ['#080202', '#C06A66'] },
      schwanger: [['#060302', '#AE7C52'], ['#060401', '#9E8446'], ['#070203', '#B8726A']],
      stimmen: ['#E0402E', '#DC7230', '#A87A6C', '#D2A03C', '#8E8E42'],
      stimmung: { Wut: '#E24628', Gereizt: '#E24628', Traurig: '#AC7068', Antriebslos: '#AC7068', Ängstlich: '#9C7E48', Unruhig: '#9C7E48', Überfordert: '#9C7E48', 'Gut gelaunt': '#E2932E' } },
  };
  const STUFE = 'kerze', VON = '21:00', BIS = '07:00', uhrzeit = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  // Was gespeichert ist, mit Vorgaben. Unbekanntes, etwa aus einer neueren Fassung, zählt nicht
  const plan = m => ({ art: ['abends', 'an'].includes(m?.art) ? m.art : 'aus', stufe: Object.hasOwn(FARBEN, m?.stufe) ? m.stufe : STUFE, von: uhrzeit(m?.von) ? m.von : VON, bis: uhrzeit(m?.bis) ? m.bis : BIS });
  // Welche Stufe um diese Uhrzeit gilt, '' heißt keine. Abends geht über Mitternacht, gleiche Zeiten heißen den ganzen Tag
  function gilt(m, jetzt) {
    const { art, stufe, von, bis } = plan(m), drin = von < bis ? jetzt >= von && jetzt < bis : jetzt >= von || jetzt < bis;
    return art === 'an' || art === 'abends' && drin ? stufe : '';
  }
  const D = DATEN, tag = structuredClone({ phasen: D.phasen, schwanger: D.schwanger, stimmen: D.stimmen, stimmung: D.stimmung });
  const misch = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const VARIABLEN = ['hell', 'mute', 'voll', 'warn', 'sw', 'fm', 'ff', 'fo', 'fl', 'g1', 'g2', 'g3', 'g4', 'g5', 'ruhe', 'ruheac', 'buch'];
  let stufe = '', karte = {};
  function setze(neu) {
    if (neu === stufe) return false; stufe = neu; const f = FARBEN[neu];
    for (const k in D.phasen) D.phasen[k].splice(0, 2, ...(f || tag).phasen[k].slice(0, 2));
    D.schwanger.forEach((x, i) => x.splice(0, 2, ...(f || tag).schwanger[i]));
    D.stimmen.forEach((x, i) => { x[1] = f ? f.stimmen[i] : tag.stimmen[i][1]; });
    Object.assign(D.stimmung, tag.stimmung, f?.stimmung);
    karte = f ? { '#ffffff': f.hell, '#D5D1EC': f.leise, '#D9D4F5': misch(f.leise, f.hell, .4), '#FFE9B8': f.phasen.o[1], '#FFF6DF': misch(f.phasen.o[1], f.hell, .4), '#FF9DB0': f.phasen.m[1], '#CDDEFF': f.hell, '#14113A': f.phasen.l[0], '#B3A6FF': f.phasen.l[1] } : {};
    if (globalThis.document) {
      const w = document.documentElement, v = f ? [f.hell, f.leise, f.voll, f.warn, f.schwanger[0][1], ...['m', 'f', 'o', 'l'].map(k => f.phasen[k][1]), ...f.stimmen, ...f.phasen.l, f.stimmen[1]] : [];
      VARIABLEN.forEach((k, i) => v[i] ? w.style.setProperty('--' + k, v[i]) : w.style.removeProperty('--' + k));
      if (f) w.dataset.nacht = neu; else delete w.dataset.nacht;
      dispatchEvent(new Event('nachtwechsel'));
    }
    return true;
  }
  globalThis.nf = hex => karte[hex] || hex;
  return { FARBEN, plan, gilt, setze, stufe: () => stufe };
})();
