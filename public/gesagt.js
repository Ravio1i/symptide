// Gesprochene Angaben in Uhrzeit und Typ übersetzen. Was sich nicht sicher deuten lässt, bleibt null und damit offen
globalThis.Gesagt = (() => {
  const ZAHL = { ein: 1, eins: 1, eine: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
  const N = '(\\d{1,2}|' + Object.keys(ZAHL).sort((a, b) => b.length - a.length).join('|') + ')', zahl = x => ZAHL[x] ?? +x;
  const TAG = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  // Tageszeit: [Muster, übliche Stunde, gehört zur zweiten Tageshälfte]
  const TEIL = [[/vormittag/, 10], [/nachmittag/, 15, 1], [/mittag/, 12.5, 1], [/abend/, 19, 1], [/nacht/, 3], [/früh|morgens|morgen\b/, 8]];
  // Mahlzeiten beim Namen, auch mit Tippfehlern wie "Fürhstück". Sie sagen, was es war, aber nicht wann: Frühstück gibt es auch um 11
  const MAHL = [['Frühstück', /f\p{L}{2,4}st[üu]ck\p{L}*|breakfast/gu], ['Mittagessen', /mitt?ag\p{L}*es+en|(?<!\p{L})zum? mittag(?!\p{L})|(?<!\p{L})lunch(?!\p{L}| ?time)/gu], ['Abendessen', /abend(?:es+en|brot)|(?<!\p{L})zum? abend(?!\p{L})|(?<!\p{L})dinner(?!\p{L}| ?time)/gu]];
  const ohneMahl = w => MAHL.reduce((x, [, r]) => x.replace(r, ' '), w);
  // Welche Mahlzeit genannt ist, wenn es genau eine ist. "nach dem Frühstück" ist eine andere
  function mahl(worte) {
    const w = String(worte || '').toLowerCase().replace(/(?<!\p{L})(?:nach|vor|after|before) (?:(?:dem|the|my) )?\p{L}+/gu, ' '), l = MAHL.filter(([, r]) => w.search(r) >= 0);
    return l.length === 1 ? l[0][0] : null;
  }
  const TRINKEN = /(kaffee|espresso|cappuccino|macchiato|latte|flat white|chai|tee|wasser|sprudel|cola|saft|schorle|limo|limonade|bier|radler|(?<!sch)wein|sekt|prosecco|aperol|milch|kakao|(?:heiße|trink) ?schokolade|smoothie|shake|(?<!to)mate|spezi|fanta|sprite|energy ?drink|kombucha)( \S+)?$|\b(coffee|tea|water|juice|milk|beer|wine|lemonade|soda|coke|cocoa|hot chocolate|squash|gin|cider)$/i;
  // Bei "Müsli mit Milch" zählt, was vor dem mit steht
  const trinkt = x => TRINKEN.test(String(x).split(/ (?:mit|in|ohne|with|without) /)[0].trim());
  // Essen und Getränke einer Mahlzeit trennen: [Essen, Getränke]. Milch im Müsli bleibt beim Müsli, Zucker im Kaffee beim Kaffee
  function teileAuf(teile, text = '') {
    const essen = [], trinken = [], da = ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '; let vorher = null;
    for (const t of teile) {
      const k = t.toLowerCase(), darin = /(milch|milk|wasser|water|wein|wine|bier|beer)$/.test(k) && [' mit ', ' in ', ' with '].some(m => da.includes(m + k + ' ')), dazu = /^(zucker|honig|süßstoff|sugar|honey|sweetener)$/.test(k);
      const ziel = vorher && (darin || dazu) ? vorher : trinkt(t) ? trinken : essen;
      ziel.push(t); vorher = ziel;
    }
    return [essen, trinken];
  }
  // Liefert den Zeitpunkt zu Worten wie "gestern abend" oder "vor zwei stunden", nie in der Zukunft
  function zeit(worte, jetzt = new Date()) {
    const w = String(worte || '').toLowerCase().replace(/[.,]/g, ' '), nie = d => d > jetzt ? new Date(jetzt) : d;
    const vor = (min, x = new Date(jetzt)) => { x.setTime(jetzt - min * 6e4); return x; };
    if (/(vor|seit) (einer |ner )?(halben|halbe) stunde/.test(w)) return vor(30);
    if (/(vor|seit) (einer |ner )?viertelstunde/.test(w)) return vor(15);
    if (/(vor|seit) (einer )?dreiviertelstunde/.test(w)) return vor(45);
    if (/(vor|seit) (anderthalb|eineinhalb) stunden/.test(w)) return vor(90);
    // Ungefähres nur grob, die App zeigt die Uhrzeit zum Ändern
    if (/(vor|seit) (ein )?(paar|einigen|wenigen) (minuten|stunden)/.test(w)) return vor(/stunden/.test(w) ? 180 : 10);
    if (/^(vor kurzem|vorhin)$/.test(w.trim())) return vor(30);
    let m = w.match(new RegExp(`(?:vor|seit) (?:etwa |ungefähr |circa |ca )?${N} (stunde|minute|tag)`));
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
      d.setHours(h, min, 0, 0);
      // Liegt die Uhrzeit heute noch vor uns, war gestern gemeint: kurz nach Mitternacht "um 20 Uhr". Bis 30 Minuten voraus ist es eher jetzt
      if (!zurueck && d - jetzt > (nachts ? 0 : 18e5)) { d.setDate(d.getDate() - 1); if (!teil && h > 0 && h + min / 60 < 6.5) d.setHours(h + 12); }
      return nie(d);
    }
    // "zum Frühstück" allein ist keine Zeit, dann gilt jetzt. An einem anderen Tag passt die übliche Stunde besser
    if (!zurueck && !TEIL.some(([r]) => r.test(ohneMahl(w)))) return null;
    if (teil) { d.setHours(Math.floor(teil[1]), teil[1] % 1 * 60, 0, 0); if (!zurueck && d > jetzt && jetzt.getHours() < 5) d.setDate(d.getDate() - 1); return nie(d); }
    d.setHours(12, 0, 0, 0); return d;
  }
  // "kurz danach" zählt ab der vorher genannten Zeit, ebenfalls nie in der Zukunft
  const danach = (d, min, jetzt = new Date()) => d && min ? new Date(Math.min(+d + min * 6e4, jetzt)) : d;
  // "Typ 3", dazu Stufen dazwischen: "Typ 3,5", "Typ dreieinhalb", "zwischen Typ 3 und 4". Ohne genannten Typ undefined, unklar ist null
  function genannt(w, typ, z, bis, komma, halb, wert) {
    const m = w.match(new RegExp(`(?<!\\p{L})${typ} ${z}(?:(${komma}| ?${halb})(?![\\p{L}\\d])| (?:${bis}) (?:${typ} )?${z}(?![\\p{L}\\d,.]))?(?![\\p{L}\\d]|[,.]\\d)`, 'u'));
    if (!m) return new RegExp(`(?<!\\p{L})${typ} (${z}|\\d)`, 'u').test(w) ? null : undefined;
    const a = wert(m[1]), b = m[3] ? wert(m[3]) : m[2] ? a + 1 : a;
    return Math.abs(a - b) > 1 || b > 7 ? null : (a + b) / 2;
  }
  // Typ der Bristol-Skala nur bei eindeutigen Worten, sonst wählt die Person selbst
  function typ(worte) {
    const w = String(worte || '').toLowerCase(), z = '(eins|zwei|drei|vier|fünf|sechs|sieben|[1-7])', n = genannt(w, 'typ', z, 'bis|und|oder', '(?:[,.]| (?=5$)| komma )(?:5|fünf)', 'einhalb', zahl);
    if (n !== undefined) return n;
    if (/nicht|kein/.test(w)) return null;
    return /wässrig|flüssig/.test(w) ? 7 : /breiig/.test(w) ? 6 : /normal/.test(w) ? 4 : null;
  }
  // Angaben zum Sex, nur eindeutige: schutz ja oder nein, lust und weh von 1 bis 3 wie in daten.js
  const stufe = (w, wort, muster) => { const m = w.match(wort); return m ? muster.findIndex(r => r.test(m[0])) + 1 : 0; };
  const angaben = (schutz, lust, weh) => ({ ...(schutz && { schutz }), ...(lust && { lust }), ...(weh && { weh }) });
  function sex(worte) {
    const w = ' ' + String(worte || '').toLowerCase().replace(/[^\p{L}]+/gu, ' ') + ' ', muster = [/leicht|bisschen|bissl|etwas|wenig|kaum/, /mittel|mittler|mäßig|ziemlich/, /stark|sehr|viel|große|richtig|total|heftig|extrem|schlimm/];
    const schutz = /gerissen|geplatzt|abgerutscht/.test(w) ? '' : /ungeschützt|nicht (geschützt|verhütet)|(ohne|kein\p{L}*) (kondom|gummi|schutz|verhütung)|kondom (nicht|vergessen)/u.test(w) ? 'nein' : /geschützt|verhütet|kondom|gummi|mit (schutz|verhütung)/.test(w) ? 'ja' : '';
    const nie = / (kein\p{L}*|nicht) (\p{L}+ )?/u.source, ohne = x => w.replace(new RegExp(nie + x, 'gu'), ' ');
    return angaben(schutz, stufe(ohne('lust '), / (\p{L}+) lust /u, muster), stufe(ohne('(schmerz\\p{L}*|weh\\p{L}*) '), / (\p{L}+) ((tat|getan) )?(schmerz(en|haft)?|weh|wehgetan) /u, muster));
  }

  /* ---------- Englisch ---------- */
  const EN = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, 'forty five': 45, fifty: 50 };
  const NE = '(\\d{1,2}|' + Object.keys(EN).sort((a, b) => b.length - a.length).join('|') + ')', num = x => EN[x] ?? +x;
  const TAGE = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const TEILE = [[/overnight|(in|during) the night|middle of the night/, 3], [/morning/, 8], [/noon|midday/, 12, 1], [/lunch ?time/, 12.5, 1], [/afternoon/, 15, 1], [/evening|tonight/, 19, 1], [/night/, 22, 1]];
  function zeitEn(worte, jetzt) {
    const w = String(worte || '').toLowerCase().replace(/(?<![a-z])([ap])\.? ?m\b\.?/g, ' $1m').replace(/o['’ ]?clock/g, 'oclock').replace(/[.,-]/g, ' ').replace(/ +/g, ' ').trim(), nie = d => d > jetzt ? new Date(jetzt) : d;
    const vor = min => new Date(jetzt - min * 6e4), her = '(?:ago|earlier|back)$', seit = '(?:^|\\b)(?:for|since) (?:about |around |the last |the past )?';
    const seitdem = r => new RegExp(`(?:${r}) ${her}|${seit}(?:${r})$`).test(w);
    if (seitdem('(?:an|one) hour and a half|one and a half hours')) return vor(90);
    if (seitdem('three quarters of an hour')) return vor(45);
    if (seitdem('half an hour|(?:a )?half hour')) return vor(30);
    if (seitdem('(?:a )?quarter of an hour')) return vor(15);
    // Ungefähres nur grob, die App zeigt die Uhrzeit zum Ändern
    if (seitdem('(?:a )?couple (?:of )?hours')) return vor(120);
    if (seitdem('(?:a )?(?:few|couple of|couple) minutes|some minutes')) return vor(10);
    if (seitdem('(?:a )?few hours|some hours')) return vor(180);
    if (/^(a (little |short )?while ago|recently|earlier|a moment ago)$/.test(w)) return vor(30);
    let m = w.match(new RegExp(`\\b${NE} (hour|minute|day)s? ${her}`)) || w.match(new RegExp(`${seit}${NE} (hour|minute|day)s?$`));
    if (m && m[2] !== 'day') return vor(num(m[1]) * (m[2] === 'hour' ? 60 : 1));
    const d = new Date(jetzt), wt = TAGE.findIndex(t => w.includes(t)), letzte = /last night/.test(w);
    const zurueck = m ? num(m[1]) : /day before yesterday/.test(w) ? 2 : letzte || /yesterday/.test(w) ? 1 : wt >= 0 ? (d.getDay() - wt + 7) % 7 || 7 : 0;
    d.setDate(d.getDate() - zurueck);
    const teil = TEILE.find(([r]) => r.test(w)), pm = /\bpm\b/.test(w), am = /\bam\b/.test(w); let h = null, min = 0;
    if ((m = w.match(new RegExp(`\\b(half|quarter|${NE.slice(1, -1)})(?: minutes?)? (past|after|to|before) ${NE}\\b`)))) {
      const n = m[1] === 'half' ? 30 : m[1] === 'quarter' ? 15 : num(m[1]), x = num(m[3]) * 60 + (/past|after/.test(m[2]) ? n : -n);
      h = Math.floor(x / 60); min = x % 60;
    } else if ((m = w.match(new RegExp(`\\bhalf ${NE}\\b`)))) { h = num(m[1]); min = 30; } // half eight ist 8:30
    else if (/midnight/.test(w)) h = 0;
    else if ((m = w.match(new RegExp(`\\b${NE}(?::| )(\\d\\d|fifteen|thirty|forty five)\\b`)) || w.match(/\b(\d{1,2}):(\d\d)/) || w.match(new RegExp(`\\b${NE} (?:oclock|am|pm)\\b`)) || w.match(new RegExp(`\\b(?:at|around|about|since|from|by) (?:about |around |just before |just after |shortly after |shortly before )?${NE}\\b`)))) { h = num(m[1]); min = m[2] ? num(m[2]) : 0; }
    if (h !== null) {
      if (h > 23 || min > 59 || h < 0) return null;
      const nachts = teil && /night/.test(w) && !/tonight|midnight/.test(w), mitternacht = /midnight/.test(w);
      if (pm) { if (h < 12) h += 12; }
      else if (am) { if (h === 12) h = 0; }
      else if (mitternacht);
      else if (nachts) { if (h === 12) h = 0; else if (h > 5 && h < 12) h += 12; }
      // Ohne am, pm und Tageszeit ist "at 3" am Tag gemeint, sobald 15 Uhr vorbei ist
      else if (h < 12 && (teil ? teil[2] && !(/noon|midday|lunch/.test(w) && !/afternoon/.test(w) && h > 10) : h > 0 && h + min / 60 < 6.5 && new Date(d).setHours(h + 12, min, 0, 0) <= jetzt)) h += 12;
      d.setHours(h, min, 0, 0);
      if ((letzte || mitternacht && zurueck === 1) && h < 6) d.setDate(d.getDate() + 1); // last night at 2 ist heute früh
      if (!zurueck && d - jetzt > (nachts ? 0 : 18e5)) { d.setDate(d.getDate() - 1); if (!teil && !am && !pm && h > 0 && h + min / 60 < 6.5) d.setHours(h + 12); }
      return nie(d);
    }
    if (teil) { d.setHours(Math.floor(teil[1]), teil[1] % 1 * 60, 0, 0); if (!zurueck && d > jetzt && jetzt.getHours() < 5) d.setDate(d.getDate() - 1); return nie(d); }
    if (!zurueck) return null;
    d.setHours(12, 0, 0, 0); return d;
  }
  function typEn(worte) {
    const w = String(worte || '').toLowerCase(), n = genannt(w, 'type', '(one|two|three|four|five|six|seven|[1-7])', 'to|and|or', '(?:[.,]| (?=5$)| point )(?:5|five)', 'and a half', num);
    if (n !== undefined) return n;
    if (/\b(not|no|never)\b|n['’ ]t\b/.test(w)) return null;
    return /watery|liquid/.test(w) ? 7 : /mushy/.test(w) ? 6 : /normal/.test(w) ? 4 : null;
  }
  function sexEn(worte) {
    const w = ' ' + String(worte || '').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ', muster = [/mild|slight|light|little|bit|low/, /medium|moderate|quite|fairly|pretty/, /strong|severe|bad|very|really|lots?|high|a lot|extreme/];
    const schutz = /broke|ripped|slipped/.test(w) ? '' : /unprotected|not protected|(without|no|t use)( an?| any)? (condoms?|protection)/.test(w) ? 'nein' : /protected|condom|(with|used|using) protection/.test(w) ? 'ja' : '';
    const ohne = w.replace(/ (no|not|t|never) (\w+ )?(pain(ful)?|hurt|desire) /g, ' ');
    return angaben(schutz, stufe(ohne, / (\w+) (sexual )?desire /, muster), stufe(ohne, / (bit|lot) of pain /, muster) || stufe(ohne, / (\w+) (pain(ful)?|hurt) /, muster) || stufe(ohne, / hurts? (a )?(\w+) /, muster));
  }
  // Was vom Text in den Entwurf passt: die Stimmung, alle Symptome und je Art ein Eintrag, solange es zur Zeit des Entwurfs gehört. Alles andere bleibt
  // eine eigene Zeile. Ist der Entwurf leer (frei) und haben alle dieselbe Zeit, übernimmt er sie
  const minute = t => Math.floor(new Date(t) / 6e4);
  function verteile(l, { t, dazu }, artVon, frei) {
    const r = { t, stim: null, symptome: [], dazu: {}, rest: [] };
    if (frei && l.length && l.every(x => x.t && minute(x.t) === minute(l[0].t))) r.t = l[0].t;
    for (const x of l) {
      const k = x.kind === 'med' ? artVon(x.name) : x.kind, ganz = k === 'essen' ? x.teile?.length : k === 'stuhl' ? x.typ : k === 'med' || k === 'supp' || k === 'sex' || k === 'aktiv';
      if (x.t && minute(x.t) !== minute(r.t)) r.rest.push(x);
      else if (k === 'stimmung' && !r.stim) r.stim = x.level;
      else if (k === 'symptom') r.symptome.push(x);
      else if (ganz && !dazu?.[k] && !r.dazu[k]) r.dazu[k] = x;
      else r.rest.push(x);
    }
    return r;
  }
  return { verteile, zeit: (worte, jetzt = new Date(), sprache = 'de') => sprache === 'en' ? zeitEn(worte, jetzt) : zeit(worte, jetzt), danach, mahl, trinkt, teileAuf, sex: (worte, sprache = 'de') => sprache === 'en' ? sexEn(worte) : sex(worte), typ: (worte, sprache = 'de') => sprache === 'en' ? typEn(worte) : typ(worte) };
})();
