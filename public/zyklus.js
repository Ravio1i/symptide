// Zyklusrechnung. Tage sind Texte wie 2026-12-23 in der Ortszeit des Geräts.
// perioden: { '2026-12-01': { ende: '2026-12-05' } }, ende darf fehlen.
// v: Schwangerschaften als [{ beginn, ende }], ende fehlt bei der laufenden. Sie zählen nie als Zyklus.
globalThis.Zyklus = (() => {
  const zwei = n => String(n).padStart(2, '0');
  const tag = d => { d = new Date(d); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
  const datum = t => { const [j, m, d] = t.split('-').map(Number); return new Date(j, m - 1, d, 12); };
  // Über Mittag gerechnet, damit Sommer- und Winterzeit nichts verschieben
  const abstand = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);
  const plus = (t, n) => { const d = datum(t); d.setDate(d.getDate() + n); return tag(d); };
  const starts = p => Object.keys(p || {}).sort();
  const mittel = l => Math.round(l.reduce((a, b) => a + b, 0) / l.length);
  // Übliche Länge aus den letzten sechs plausiblen Abständen, sonst 28
  const schwanger = (v, a, b) => v.some(x => (!x.ende || a <= x.ende) && b > plus(x.beginn, 14));
  const abstaende = (p, v) => { const s = starts(p); return s.slice(1).map((t, i) => schwanger(v, s[i], t) ? 0 : abstand(s[i], t)).filter(n => n >= 18 && n <= 45).slice(-6); };
  function laenge(p, v = []) {
    const l = abstaende(p, v);
    return l.length ? mittel(l) : 28;
  }
  function blutung(p) {
    const l = starts(p).filter(s => p[s].ende).map(s => abstand(s, p[s].ende) + 1).filter(n => n >= 2 && n <= 10).slice(-6);
    return l.length ? mittel(l) : 5;
  }
  // Nächste Periode als Spanne: übliche Länge plus/minus Streuung der letzten Zyklen
  // Nach einer Schwangerschaft gibt es erst wieder eine, wenn eine neue Periode eingetragen ist
  function naechste(p, h, v = []) {
    const l = abstaende(p, v), letzte = starts(p).filter(s => s <= h).at(-1);
    if (!letzte || v.some(x => !x.ende || letzte <= x.ende)) return null;
    const L = laenge(p, v), m = l.reduce((a, b) => a + b, 0) / l.length;
    const breit = l.length < 3 ? 3 : Math.max(2, Math.round(Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length)));
    const mitte = plus(letzte, L), von = plus(mitte, -breit), bis = plus(mitte, breit);
    return { von, bis, mitte, lage: h < von ? 'kommt' : h <= bis ? 'jetzt' : abstand(letzte, h) >= L + 14 ? 'alt' : 'spaet' };
  }
  // Phase eines Tages oder null, wenn dazu nichts bekannt ist
  function phase(p, t, v = []) {
    const s = starts(p), i = s.findLastIndex(x => x <= t);
    if (i < 0) return null;
    const echt = s[i + 1] && abstand(s[i], s[i + 1]), L = echt && echt <= 60 ? echt : laenge(p, v), n = abstand(s[i], t) + 1;
    if (n > L + 14) return null; // zu lange nichts eingetragen, lieber nichts behaupten
    const ende = p[s[i]].ende, m = ende ? abstand(s[i], ende) + 1 : blutung(p);
    const eisprung = L - 13; // etwa 14 Tage vor der nächsten Periode
    const art = n <= m ? 'm' : n < eisprung - 1 ? 'f' : n <= eisprung + 1 ? 'o' : 'l';
    if (art !== 'm' && v.some(x => t >= x.beginn && (!x.ende || s[i] <= x.ende))) return null;
    return { art, tag: n };
  }
  // Neue oder berichtigte Periode. Starts, die weniger als 10 Tage entfernt sind, meinen dieselbe Periode
  function trage(p, von, ende) {
    const teil = {};
    for (const s of starts(p)) if (s !== von && Math.abs(abstand(s, von)) < 10) teil[s] = null;
    teil[von] = ende ? { ende } : { ende: null };
    return teil;
  }
  return { tag, datum, abstand, plus, starts, laenge, blutung, phase, naechste, trage };
})();
