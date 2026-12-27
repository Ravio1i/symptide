// Sprache der Oberfläche. Gespeichert und verglichen wird immer auf Deutsch, übersetzt wird erst beim Anzeigen.
// T`An ${n} Tagen` sucht "An {0} Tagen" in englisch.js. Fehlt eine Übersetzung, bleibt der deutsche Text stehen, ein Test prüft das
globalThis.Sprachen = (() => {
  const MERK = 'tide-sprache', kennt = s => s === 'en' ? 'en' : 'de', EN = () => globalThis.ENGLISCH, klein = s => String(s).trim().toLowerCase();
  let jetzt = 'de'; try { jetzt = kennt(localStorage.getItem(MERK)); } catch (_) {}
  const zeige = () => { if (globalThis.document) document.documentElement.lang = jetzt; };
  zeige();
  // Britisches Englisch: Tag vor Monat und 24 Stunden, wie die Räder der Zeitauswahl
  const gebiet = () => jetzt === 'en' ? 'en-GB' : 'de-DE', hat = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
  return {
    ist: () => jetzt, gebiet,
    zahl: n => String(+n).replace('.', jetzt === 'en' ? '.' : ','),
    setze(s) { jetzt = kennt(s); try { localStorage.setItem(MERK, jetzt); } catch (_) {} zeige(); },
    // Name eines mitgelieferten Symptoms oder Themas. Eigene Namen bleiben, wie sie sind
    nenne: n => jetzt === 'en' && hat(EN().namen, n) || n,
    // Umgekehrt: Wer "Headache" selbst eintippt, meint das mitgelieferte Symptom. So zählt es in beiden Sprachen zusammen
    kanon(name, side) {
      if (jetzt === 'de') return name;
      const l = side === 'g' ? DATEN.gefuehl : [...DATEN.koerper, ...Schwanger.SYMPTOME];
      return l.find(n => klein(EN().namen[n]) === klein(name)) || name;
    },
    // Text aus dem Wissen. Quellen und Kennzeichen kommen immer aus dem deutschen Eintrag
    wissen: n => { const w = hat(WISSEN, n); return w && jetzt === 'en' ? { ...w, ...hat(EN().wissen, n) } : w; },
  };
})();
globalThis.T = (s, ...x) => {
  const k = typeof s === 'string' || !s ? s : s.map((t, i) => i ? `{${i - 1}}` + t : t).join(''), e = Sprachen.ist() === 'en' && Object.hasOwn(ENGLISCH.texte, k) ? ENGLISCH.texte[k] : k;
  return x.length ? e.replace(/\{(\d)\}/g, (_, i) => x[i]) : e;
};
globalThis.nenne = Sprachen.nenne;
