// Gesprochene Angaben in Uhrzeit und Typ übersetzen. Was sich nicht sicher deuten lässt, bleibt null und damit offen
globalThis.Gesagt = (() => {
  const ZAHL = { ein: 1, eins: 1, eine: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
  const N = '(\\d{1,2}|' + Object.keys(ZAHL).sort((a, b) => b.length - a.length).join('|') + ')', zahl = x => ZAHL[x] ?? +x;
  const TAG = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  // Tageszeit: [Muster, übliche Stunde, gehört zur zweiten Tageshälfte]
  const TEIL = [[/vormittag/, 10], [/nachmittag/, 15, 1], [/mittag/, 12.5, 1], [/abend/, 19, 1], [/nacht/, 3], [/früh|morgens|morgen\b/, 8]];
  // Liefert den Zeitpunkt zu Worten wie "gestern abend" oder "vor zwei stunden", nie in der Zukunft
  function zeit(worte, jetzt = new Date()) {
    const w = String(worte || '').toLowerCase().replace(/[.,]/g, ' '), nie = d => d > jetzt ? new Date(jetzt) : d;
    const vor = (min, x = new Date(jetzt)) => { x.setTime(jetzt - min * 6e4); return x; };
    if (/vor (einer |ner )?(halben|halbe) stunde/.test(w)) return vor(30);
    if (/vor (einer |ner )?viertelstunde/.test(w)) return vor(15);
    let m = w.match(new RegExp(`vor (?:etwa |ungefähr |circa |ca )?${N} (stunde|minute|tag)`));
    if (m && m[2] !== 'tag') return vor(zahl(m[1]) * (m[2] === 'stunde' ? 60 : 1));
    const d = new Date(jetzt), wt = TAG.findIndex(t => w.includes(t));
    const zurueck = m ? zahl(m[1]) : /vorgestern/.test(w) ? 2 : /gestern/.test(w) ? 1 : wt >= 0 ? (d.getDay() - wt + 7) % 7 || 7 : 0;
    d.setDate(d.getDate() - zurueck);
    const teil = TEIL.find(([r]) => r.test(w)); let h = null, min = 0;
    if ((m = w.match(new RegExp(`(?:\\b(viertel|dreiviertel)|${N}(?: minuten)?) (?:(vor|nach) )?${N}\\b`))) && (m[3] ? m[1] !== 'dreiviertel' : m[1])) {
      // viertel nach acht, zehn vor neun. Ohne vor und nach: viertel neun ist 8:15, dreiviertel neun 8:45
      const n = m[1] ? 15 : zahl(m[2]), x = zahl(m[4]) * 60 + (m[3] === 'nach' ? n : m[3] ? -n : m[1] === 'viertel' ? -45 : -15);
      h = Math.floor(x / 60); min = x % 60;
    } else if ((m = w.match(new RegExp(`\\bhalb ${N}\\b`)))) { h = (zahl(m[1]) + 11) % 12 || (teil ? 0 : 12); min = 30; }
    else if ((m = w.match(new RegExp(`\\b${N}(?::(\\d\\d)| uhr(?: (\\d{1,2})\\b)?)`)) || w.match(new RegExp(`\\b(?:um|gegen|ab|seit) (?:etwa |circa |ca |ungefähr |kurz vor |kurz nach )?${N}\\b`)))) { h = zahl(m[1]); min = +(m[2] || m[3] || 0); }
    if (h !== null) {
      if (h > 23 || min > 59) return null;
      // Ohne Tageszeit ist "um 3" am Tag gemeint, sobald 15 Uhr vorbei ist
      if (h < 12 && (teil ? teil[2] && !(/mittag/.test(w) && h > 10) : h > 0 && h + min / 60 < 6.5 && new Date(d).setHours(h + 12, min, 0, 0) <= jetzt)) h += 12;
      const nachts = teil && /nacht/.test(w) && h >= 8 && h < 12; if (nachts) h += 12;
      d.setHours(h, min, 0, 0); if (nachts && d > jetzt) d.setDate(d.getDate() - 1); // "heute nacht um 11" war gestern
      return nie(d);
    }
    if (teil) { d.setHours(Math.floor(teil[1]), teil[1] % 1 * 60, 0, 0); return nie(d); }
    if (!zurueck) return null;
    d.setHours(12, 0, 0, 0); return d;
  }
  // Typ der Bristol-Skala nur bei eindeutigen Worten, sonst wählt die Person selbst
  function typ(worte) {
    const w = String(worte || '').toLowerCase(), m = w.match(/\btyp ([1-7])\b/);
    if (m) return +m[1];
    if (/nicht|kein/.test(w)) return null;
    return /wässrig|flüssig/.test(w) ? 7 : /breiig/.test(w) ? 6 : /normal/.test(w) ? 4 : null;
  }
  return { zeit, typ };
})();
