// Versteht, wann eine Erinnerung kommen soll, in Worten: „jeden Tag um 6:00“, „jede Stunde“, „morgen um 9“, „Mo, Mi, Fr um 18 Uhr“.
// lies macht daraus { zeiten } oder { stunden: { alle, von, bis } }, dazu tage (0 ist Sonntag) oder am (nur einmal an diesem Tag).
// text macht daraus wieder einen Satz, den lies genauso versteht. Deutsch und Englisch gehen immer beide.
// Bleibt ein Wort übrig, das niemand versteht, kommt null zurück, geraten wird nicht
globalThis.Wann = (() => {
  const Z = globalThis.Zyklus, zwei = n => String(n).padStart(2, '0'), uhr = (h, m = 0) => +h < 24 && +m < 60 ? zwei(+h) + ':' + zwei(+m) : 'x';
  const NACHTRUHE = ['08:00', '22:00']; // „Jede Stunde“ ohne von und bis lässt die Nacht aus
  const ZAHL = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const TAG = [/^(so|sonntag|su|sun|sunday)$/, /^(mo|montag|mon|monday)$/, /^(di|dienstag|tu|tue|tuesday)$/, /^(mi|mittwoch|we|wed|wednesday)$/, /^(do|donnerstag|th|thu|thursday)$/, /^(fr|freitag|fri|friday)$/, /^(sa|samstag|sonnabend|sat|saturday)$/];
  const MONAT = ['jan', 'feb', 'mär|mar', 'apr', 'mai|may', 'jun', 'jul', 'aug', 'sep', 'okt|oct', 'nov', 'dez|dec'], monat = w => MONAT.findIndex(m => new RegExp('^(' + m + ')').test(w)) + 1;
  const MONATE = '(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|january|february|march|may|june|july|october|december|jan|feb|mär|mar|apr|jun|jul|aug|sept|sep|okt|oct|nov|dez|dec)\\.?';
  const plus = (tag, n) => { const d = Z.datum(tag); d.setDate(d.getDate() + n); return Z.tag(d); };
  // Ein Datum ohne Jahr meint das nächste. 31.2. gibt es nicht
  function datum(d, m, j, heute) {
    const bau = j => { const s = `${j}-${zwei(+m)}-${zwei(+d)}`, x = new Date(j, m - 1, +d); return x.getMonth() === m - 1 && x.getDate() === +d ? s : 'x'; };
    if (j) return bau(+j < 100 ? 2000 + +j : +j);
    const s = bau(+heute.slice(0, 4)); return s !== 'x' && s < heute ? bau(+heute.slice(0, 4) + 1) : s;
  }
  function lies(roh, jetzt = new Date()) {
    const heute = Z.tag(jetzt); let s = ' ' + String(roh || '').toLowerCase().replace(/[,;·]/g, ' ').replace(/(\d)\.(\d\d) ?uhr/g, '$1:$2').replace(/\s+/g, ' ').trim() + ' ';
    if (!s.trim()) return null;
    s = s.replace(/[a-zäöüß]+/g, w => Object.hasOwn(ZAHL, w) ? ZAHL[w] : w);
    let am = '', taeglich = false, fenster = null, alle = 0, falsch = false; const tage = new Set(), uhren = [];
    // Nimmt alle Treffer heraus oder setzt ein, was tu zurückgibt. Nur ganze Wörter, das Leerzeichen dahinter bleibt für den nächsten stehen.
    // Tageszeiten bleiben als §abend stehen, damit ihre Reihenfolge erhalten bleibt
    const nimm = (muster, tu) => { s = s.replace(new RegExp(' (?:' + muster + ')(?= )', 'g'), (...a) => ' ' + (tu?.(...a.slice(1)) || '')).replace(/ +/g, ' '); };
    const setzeAm = (d, teil) => { if (am && am !== d || d === 'x') falsch = true; am = d; return teil; };
    // 8 am, 8pm: vor allem anderen, aber „8 am Montag“ ist deutsch
    s = s.replace(/ (\d{1,2})(?::(\d\d))?(?:(am|pm)| (pm)| (am)(?= $| and | every | on | tomorrow | to ))(?= )/g, (_, h, m, a, b, c) => +h < 1 || +h > 12 ? ' x' : ' ' + uhr(+h % 12 + ((a || b || c) === 'pm' ? 12 : 0), m));
    let bald = null;
    nimm('in (\\d{1,3}) ?(min|minuten?|minutes?|h|stunden?|hours?)', (n, e) => { bald = new Date(+jetzt + n * (/^m/.test(e) ? 6e4 : 36e5)); });
    nimm('in (?:einer|1|an) (?:stunde|hour)', () => { bald = new Date(+jetzt + 36e5); });
    if (bald) return s.trim() ? null : { am: Z.tag(bald), zeiten: [uhr(bald.getHours(), bald.getMinutes())] };
    const U = '(\\d{1,2})(?::(\\d\\d))?(?: uhr)?';
    nimm(`(?:von|zwischen|from|between) ${U} (?:bis|und|to|until|and|-) ${U}`, (a, b, c, d) => { if (fenster) falsch = true; fenster = [uhr(a, b), uhr(c, d)]; });
    nimm('(?:jede|every|each) (?:stunde|hour)|stündlich|hourly', () => { alle = 1; });
    nimm('(?:alle|every) (\\d{1,2}) (?:stunden|hours|h)', n => { alle = +n; if (alle < 1 || alle > 12) falsch = true; });
    nimm('(?:jeden|every|each) (?:tag|day)|täglich|daily|(?:einmal|once) (?:am|a|per|pro) (?:tag|day)', () => { taeglich = true; });
    const TEIL = { frueh: ['08:00', '(?:morgen|morning)'], mittag: ['13:00', '(?:mittag|noon)'], nachmittag: ['16:00', '(?:nachmittag|afternoon)'], abend: ['20:00', '(?:abend|evening|night)'] };
    for (const [k, [, w]] of Object.entries(TEIL)) nimm(`(?:jeden|every|each) ${w}`, () => { taeglich = true; return '§' + k; });
    nimm('übermorgen|(?:the )?day after tomorrow', () => setzeAm(plus(heute, 2)));
    nimm('morgen früh|tomorrow morning', () => setzeAm(plus(heute, 1), '§frueh'));
    nimm('heute früh|this morning', () => setzeAm(heute, '§frueh'));
    nimm('tonight', () => setzeAm(heute, '§abend'));
    nimm('am morgen', () => '§frueh');
    nimm('morgen|tomorrow', () => setzeAm(plus(heute, 1)));
    nimm('heute|today|this(?= (?:afternoon|evening))', () => setzeAm(heute));
    nimm('in (\\d{1,3}) (?:tagen|days)', n => setzeAm(plus(heute, +n)));
    nimm('(\\d{4})-(\\d\\d)-(\\d\\d)', (j, m, d) => setzeAm(datum(d, m, j, heute)));
    nimm('(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{4}|\\d\\d)?)?', (d, m, j) => setzeAm(datum(d, m, j, heute)));
    nimm(`(\\d{1,2})(?:\\.|st|nd|rd|th)? ${MONATE}(?: (\\d{4}))?`, (d, m, j) => setzeAm(datum(d, monat(m), j, heute)));
    nimm(`${MONATE} (\\d{1,2})(?:st|nd|rd|th)?(?: (\\d{4}))?`, (m, d, j) => setzeAm(datum(d, monat(m), j, heute)));
    // „Montag“ allein ist der nächste, „jeden Montag“, „montags“ und mehrere Tage wiederholen sich
    let oft = false;
    nimm('werktags|(?:jeden|every) (?:werktag|weekday)|unter der woche|(?:on )?weekdays', () => { oft = true; for (const t of [1, 2, 3, 4, 5]) tage.add(t); });
    nimm('(?:am |jedes )?wochenende|(?:on |every )?weekends?', () => { oft = true; tage.add(6).add(0); });
    s = s.replace(/[a-zäöüß]+/g, (w, i) => {
      const t = TAG.findIndex(r => r.test(w)), n = t < 0 && /s$/.test(w) ? TAG.findIndex(r => r.test(w.slice(0, -1))) : t; if (n < 0) return w;
      if (n !== t || / (jeden|every|each) $/.test(s.slice(0, i))) oft = true; tage.add(n); return '';
    }).replace(/\s+/g, ' ');
    if (oft || tage.size > 1) s = s.replace(/ (jeden|every|each)(?= )/g, '');
    nimm('halb (\\d{1,2})', h => uhr((+h + 11) % 12 || (+h === 1 ? 12 : 0), 30)); nimm('half past (\\d{1,2})', h => uhr(h, 30));
    // Uhrzeiten und Tageszeiten in der Reihenfolge, in der sie dastehen
    nimm('(\\d{1,2}):(\\d\\d)|(\\d{1,2}) uhr (\\d\\d)|(\\d{1,2})', (a, b, c, d, e) => { uhren.push(uhr(a ?? c ?? e, b ?? d)); });
    nimm('morgens|frühmorgens|früh|vormittags|mornings?', () => '§frueh'); nimm('mittags?|noon|midday', () => '§mittag'); nimm('nachmittags?|afternoons?', () => '§nachmittag'); nimm('abends?|evenings?', () => '§abend');
    const teile = [...s.matchAll(/§([a-z]+)/g)].map(m => m[1]); s = s.replace(/§[a-z]+/g, '');
    nimm('um|at|am|an|on|in|the|den|der|dem|uhr|und|and|&|nur|only|just|einmal|once|immer|always|jeweils|bitte|please|o\'clock');
    if (s.trim() || falsch || uhren.includes('x')) return null;
    if (fenster && (!alle || fenster.includes('x') || fenster[0] >= fenster[1])) return null;
    const wdh = tage.size && (oft || tage.size > 1) ? { tage: tage.size === 7 ? null : [...tage].sort() } : {};
    if (alle) return am || uhren.length || teile.length || tage.size && !oft && tage.size === 1 ? null : { stunden: { alle, von: (fenster || NACHTRUHE)[0], bis: (fenster || NACHTRUHE)[1] }, ...(wdh.tage && wdh) };
    let z = uhren;
    if (teile.length) {
      if (uhren.length && uhren.length !== teile.length) return null;
      z = teile.map((k, i) => !uhren.length ? TEIL[k][0] : ['abend', 'nachmittag'].includes(k) && +uhren[i].slice(0, 2) < 12 ? uhr(+uhren[i].slice(0, 2) + 12, uhren[i].slice(3)) : uhren[i]);
    }
    if (!z.length) { if (!am && !tage.size && !taeglich) return null; z = ['08:00']; }
    const zeiten = [...new Set(z)].sort(); if (zeiten.length > 12) return null;
    if (am && (taeglich || tage.size)) return null; // „jeden Tag am 3.1.“ passt nicht zusammen
    if (wdh.tage) return { zeiten, ...wdh };
    if (taeglich && !tage.size || !am && !tage.size && (teile.length || zeiten.length > 1) || wdh.tage === null) return { zeiten };
    if (zeiten.length > 1 || taeglich) return null;
    // Nur einmal: ohne Datum das nächste Mal, wenn es so spät ist
    const vorbei = zeiten[0] <= uhr(jetzt.getHours(), jetzt.getMinutes());
    if (!am) { am = heute; if (tage.size) { const t = [...tage][0]; am = plus(heute, (t - jetzt.getDay() + 7) % 7 || (vorbei ? 7 : 0)); } else if (vorbei) am = plus(heute, 1); }
    return { zeiten, am, ...((am < heute || am === heute && vorbei) && { vorbei: true }) };
  }
  // In der Sprache der Oberfläche, für Liste, Vorschau und zum Ändern
  function text(x, jetzt = new Date()) {
    const heute = Z.tag(jetzt), z = globalThis.Erinnern.zeiten(x), zeit = z.length > 1 ? z.slice(0, -1).join(', ') + ' ' + T`und` + ' ' + z.at(-1) : z[0], t = x.tage, k = T`Mo Di Mi Do Fr Sa So`.split(' ');
    const lang = n => new Date(2023, 0, 1 + n).toLocaleDateString(Sprachen.gebiet(), { weekday: 'long' }); // der 1.1.2023 war ein Sonntag
    const an = !t ? '' : t.join() === '1,2,3,4,5' ? T`Werktags` : t.join() === '0,6' ? T`Am Wochenende` : t.length === 1 ? T`Jeden ${lang(t[0])}` : [...t].sort((a, b) => (a || 7) - (b || 7)).map(n => k[(n + 6) % 7]).join(', ');
    if (x.stunden) { const { alle, von, bis } = x.stunden, takt = alle === 1 ? T`Jede Stunde von ${von} bis ${bis}` : T`Alle ${alle} Stunden von ${von} bis ${bis}`; return an ? takt + ' · ' + an : takt; }
    if (x.am) return x.am === heute ? T`Heute um ${zeit}` : x.am === plus(heute, 1) ? T`Morgen um ${zeit}` : T`Am ${tagText(x.am)} um ${zeit}`;
    return T`${an || T`Jeden Tag`} um ${zeit}`;
  }
  const tagText = am => am.split('-').reverse().join(Sprachen.ist() === 'en' ? '/' : '.');
  return { lies, text, tagText };
})();
