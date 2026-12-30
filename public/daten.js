// Auswahl, Farben und Texte
globalThis.DATEN = {
  koerper: ['Übelkeit', 'Kopfschmerzen', 'Krämpfe', 'Müdigkeit', 'Schwindel', 'Blähbauch', 'Rückenschmerzen', 'Heißhunger'],
  gefuehl: ['Wut', 'Gereizt', 'Traurig', 'Ängstlich', 'Unruhig', 'Überfordert', 'Antriebslos', 'Gut gelaunt'],
  stark: ['leicht', 'mittel', 'stark'],
  // [Grundfarbe, Akzent, Name, kurz]
  phasen: {
    m: ['#2A0E1B', '#FF9DB0', 'Menstruation', 'Periode'],
    f: ['#0A2521', '#7FE9CC', 'Follikelphase', 'Follikel'],
    o: ['#2A1F06', '#FFD77A', 'Eisprung', 'Eisprung'],
    l: ['#14113A', '#B3A6FF', 'Lutealphase', 'Luteal'],
  },
  // Sex: Angaben zum Antippen, alle freiwillig, je Schlüssel [Titel, [[Wert, Knopf, Wort im Eintrag]]]
  sex: {
    schutz: ['Schutz', [['ja', 'Geschützt', 'Geschützt'], ['nein', 'Ungeschützt', 'Ungeschützt']]],
    lust: ['Lust', [[1, 'Wenig', 'Wenig Lust'], [2, 'Mittel', 'Mittlere Lust'], [3, 'Viel', 'Viel Lust']]],
    weh: ['Schmerzen', [[1, 'Leichte', 'Leichte Schmerzen'], [2, 'Mittlere', 'Mittlere Schmerzen'], [3, 'Starke', 'Starke Schmerzen']]],
  },
  // Aktivität: was zur Auswahl steht, solange man nichts Eigenes hat, und die Dauer in Minuten zum Antippen. Bewusst nur Name und Dauer, keine Sätze,
  // Gewichte oder Pläne. Ein Eintrag ist { kind: 'aktiv', name, min, quelle }, quelle nur, wenn ihn eine andere App geschickt hat (ADR-0028)
  aktiv: ['Gym', 'Cardio', 'Yoga', 'Meditation', 'Laufen', 'Spaziergang', 'Radfahren', 'Schwimmen'],
  minuten: [15, 30, 45, 60, 90],
  // Eigene und häufige Aktivitäten zuerst, dann die üblichen. Je Name mit der Dauer vom letzten Mal, damit ein Tipp reicht. Groß und klein zählt gleich
  aktivWahl(log, max = 10) {
    const m = new Map();
    for (const e of log) if (e.kind === 'aktiv' && e.name?.trim()) { const k = e.name.trim().toLowerCase(), x = m.get(k) || { name: e.name.trim(), n: 0, t: '' }; x.n++; if (e.t >= x.t) Object.assign(x, { t: e.t, min: e.min || null }); m.set(k, x); }
    const da = [...m.values()].sort((a, b) => b.n - a.n || (a.t < b.t ? 1 : -1));
    return [...da.map(({ name, min }) => ({ name, min })), ...DATEN.aktiv.filter(n => !m.has(n.toLowerCase())).map(name => ({ name, min: null }))].slice(0, max);
  },
  // Himmel in der Schwangerschaft, je Drittel [Grundfarbe, Akzent]
  schwanger: [['#0B1D36', '#9AD0FF'], ['#0A2433', '#8FD9F2'], ['#141F40', '#AFC6FF']],
  // Wie geht's dir? Stufe 1 bis 5, die Farbe ist zugleich der Schein um Jetzt
  stimmen: [['Lausig', '#FF8A94'], ['Schlecht', '#FFB27A'], ['Ok', '#8FB8F0'], ['Gut', '#B8E986'], ['Super', '#7FE9CC']],
  // Schein um Jetzt je nach letztem Gefühl
  stimmung: { Wut: '#FF7A5C', Gereizt: '#FF7A5C', Traurig: '#6F86C9', Antriebslos: '#6F86C9', Ängstlich: '#5FC9D6', Unruhig: '#5FC9D6', Überfordert: '#5FC9D6', 'Gut gelaunt': '#FFD77A' },
  // Dimensionen: Die Timeline hat mehrere Seiten, jede zeigt links und rechts einen Bereich. Vorn stehen immer Körper und Gefühl mit allem auf der Linie (S.seite 0).
  // Die übrigen ordnet man im Profil selbst. Bereich: [Name in der Auswahl, kurzer Name im Kopf der Seite]
  bereiche: { k: ['Körper', 'Körper'], g: ['Gefühl', 'Gefühl'], stimmung: ['Stimmung', 'Stimmung'], essen: ['Essen und Trinken', 'Essen'], stuhl: ['Verdauung', 'Verdauung'], med: ['Medizin', 'Medizin'], supp: ['Supplements', 'Supplements'], sex: ['Sex', 'Sex'], aktiv: ['Aktivität', 'Aktivität'], per: ['Periode', 'Periode'] },
  vorn: { id: 0, l: 'k', r: 'g', an: true },
  // Der Vorschlag, solange nichts geändert ist. m ist meta/seiten: Wer eine Seite früher abgeschaltet hat ({ essen: false }), bekommt sie nicht wieder
  vorschlag: m => [{ id: 'bauch', l: 'essen', r: 'stuhl', an: m?.essen !== false }, { id: 'mittel', l: 'med', r: 'supp', an: m?.medizin !== false }, { id: 'intim', l: 'sex', r: 'per', an: false }, { id: 'aktiv', l: 'aktiv', r: 'stimmung', an: false }],
  // Alle Seiten außer der vorderen in ihrer Reihenfolge. In meta/seiten.dim steht je Seite nur, was vom Vorschlag abweicht: { [id]: { l, r, an, nr, weg } }
  dim(m) {
    const o = new Map(DATEN.vorschlag(m).map((x, nr) => [x.id, { ...x, nr }]));
    for (const [id, x] of Object.entries(m?.dim || {})) if (x) o.set(id, { an: true, nr: 99, ...o.get(id), ...x, id });
    const gibt = k => Object.hasOwn(DATEN.bereiche, k);
    return [...o.values()].filter(x => !x.weg && x.l !== x.r && gibt(x.l) && gibt(x.r)).sort((a, b) => a.nr - b.nr || (a.id < b.id ? -1 : 1));
  },
  // Zurück auf den Vorschlag: löscht jedes Feld einzeln. Ein null für alles ginge verloren, wenn der Speicher auf dem Gerät zwei Änderungen zu einer fasst
  dimLeer: m => Object.fromEntries(Object.entries(m?.dim || {}).map(([id, x]) => [id, Object.fromEntries(Object.keys(x || {}).map(k => [k, null]))])),
  dimGeaendert: m => Object.values(m?.dim || {}).some(x => x && Object.keys(x).length),
  // Was beim Drehen vorkommt, die vordere zuerst
  an: m => [DATEN.vorn, ...DATEN.dim(m).filter(x => x.an)],
  // Im Kalender: links und rechts ein Tag, hoch und runter eine Woche
  kalPfeil: e => e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ? 0 : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key] || 0,
  // Der Tag, bei dem die Tabtaste hält: der gewählte, sonst heute, sonst der erste des Monats, den man antippen kann
  kalHalt: (tage, wahl, heute) => tage.includes(wahl) ? wahl : tage.includes(heute) ? heute : tage[0] || null,
  // Wohin ein Pfeil führt. Gibt es den Tag im Monat nicht oder ist er gesperrt, bleibt man stehen
  kalZiel: (tage, von, n, plus) => { const z = plus(von, n); return tage.includes(z) ? z : null; },
  // Die nächste eingeschaltete Seite in Drehrichtung r
  // Pfeiltasten am Computer: rechts dreht weiter wie Wischen nach links. Mit Alt, Strg oder Cmd gehören sie dem Browser
  pfeil: e => e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ? 0 : { ArrowRight: 1, ArrowLeft: -1 }[e.key] || 0,
  weiter: (id, r, m) => { const l = DATEN.an(m), i = Math.max(0, l.findIndex(x => x.id === id)); return l[(i + r + l.length) % l.length].id; },
  // Zu welchem Bereich ein Eintrag gehört. supp: Ist dieses Mittel ein Supplement? Einheiten aus Unslip stehen beim Körper
  bereich: (e, supp) => e.kind === 'symptom' ? (e.side === 'g' ? 'g' : 'k') : e.kind === 'unslip' ? 'k' : e.kind === 'med' ? (supp?.(e.name) ? 'supp' : 'med') : e.kind === 'periode' ? 'per' : e.kind,
  // Wo ein Eintrag auf der Seite x steht: 'k' links, 'g' rechts, '' nur als Punkt auf der Linie
  ort(e, x, supp) { const b = DATEN.bereich(e, supp); return b === x.l ? 'k' : b === x.r ? 'g' : ''; },
  // Periodentage liegen nicht im Log. Auf einer Seite mit der Periode stehen sie trotzdem da, je Tag einer, morgens. ab und bis: Tage
  perTage(p, ab, bis) {
    const Z = globalThis.Zyklus, l = [];
    // Überschneiden sich zwei Zeiträume, zählt ab dem Beginn der neuen Periode nur noch sie
    Z.starts(p).forEach((s, i, alle) => { for (let t = s, nr = 1; t <= bis && nr <= 31 && t <= (p[s].ende || s) && !(t >= alle[i + 1]); t = Z.plus(t, 1), nr++) if (t >= ab) l.push({ id: 'periode-' + t, kind: 'periode', nr, t: new Date(Z.datum(t).setHours(7, 0)).toISOString() }); });
    return l;
  },
  // Welche Einträge der Timeline langes Halten öffnet. Die Stimmung ist das Gesamtgefühl und steht für sich
  haltbar: e => !!e && e.kind !== 'stimmung',
  // Aufruhr: Wie sehr ein Tag aufgewühlt war, bestimmt die Höhe seiner Welle, in der Fahrt wie in der Timeline.
  // Gefühle aus dieser Liste wühlen nicht auf
  ruhig: ['Gut gelaunt'],
  // Last eines Eintrags von 0 bis 3. Beschwerden und schwere Gefühle zählen nach ihrer Stärke, auffällige Verdauung leicht.
  // Ein eigenes Gefühl, dessen Art die App nicht kennt, zählt nur an Tagen ohne gute Stimmung. laune: Stimmung des Tages 1 bis 5 oder null
  last(e, laune) {
    if (e.kind === 'stuhl') return e.typ <= 2 || e.typ >= 6 ? 1 : 0;
    if (e.kind !== 'symptom') return 0;
    if (e.side !== 'g') return +e.level || 2;
    if (DATEN.ruhig.includes(e.name)) return 0;
    return DATEN.gefuehl.includes(e.name) ? +e.level || 2 : laune >= 4 ? 0 : +e.level || 1;
  },
  // Aufruhr eines Tages von 0 (stille See) bis 1 (Sturm), aus der letzten Stimmung und der Last aller Einträge
  aufruhr(l) {
    const laune = l.findLast(e => e.kind === 'stimmung')?.level || null, last = 1 - Math.exp(-l.reduce((s, e) => s + DATEN.last(e, laune), 0) / 5);
    return laune ? Math.min(1, (5 - laune) / 8 + .65 * last) : last;
  },
  // Auswahl beim Eintragen: die häufigsten der letzten 90 Tage, aufgefüllt mit den üblichen, dann mit allen anderen. Gezählt wird nur bis Montag,
  // damit sich die Reihenfolge höchstens einmal in der Woche ändert. l: [[Seite + Name, Tag]], da: was es in der Auswahl gibt
  ueblich: ['kKopfschmerzen', 'kKrämpfe', 'kMüdigkeit', 'kÜbelkeit', 'kRückenschmerzen', 'gGereizt', 'gTraurig', 'gUnruhig'],
  // Im Profil Ausgeblendetes: aus ist meta/aus, etwa { sex: true, kWut: true }, also Arten oder Seite + Name. Betrifft nur die Auswahl,
  // Einträge bleiben. Wobei die App in der Schwangerschaft warnt (warnt ist dann gesetzt), steht trotzdem immer da
  versteckt: (k, aus, warnt) => aus?.[k] === true && !warnt?.(k.slice(1)),
  haeufig(l, heute, da, max) {
    const Z = globalThis.Zyklus, mo = Z.plus(heute, -((Z.datum(heute).getDay() + 6) % 7)), ab = Z.plus(mo, -90), n = new Map();
    for (const [k, t] of l) if (t >= ab && t < mo && da.includes(k)) n.set(k, (n.get(k) || 0) + 1);
    const eigen = [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return { eigen: n.size > 2, l: [...new Set([...eigen, ...DATEN.ueblich.filter(k => da.includes(k)), ...da])].slice(0, max) };
  },
  // Die zuletzt eingetragenen Mittel mit ihrer Dosis, das neueste zuerst, jedes nur einmal: als Chips zum Antippen
  letzteMittel(log, max = 2) {
    const l = [], da = new Set();
    for (const e of [...log].filter(e => e.kind === 'med' && e.name?.trim()).sort((a, b) => a.t < b.t ? 1 : -1)) {
      const k = e.name.trim().toLowerCase(); if (da.has(k)) continue;
      da.add(k); l.push({ name: e.name.trim(), dose: (e.dose || '').trim() }); if (l.length === max) break;
    }
    return l;
  },
  // „Wie gestern“: was sich von einem Tag wiederholen lässt. Stimmung (die letzte), Symptome mit ihrer höchsten Stärke und das
  // zuletzt genommene Mittel. Mahlzeiten, Verdauung, Sex, Notizen und die Periode nie: die sind jeden Tag neu
  wieTag(log, tag) {
    const Z = globalThis.Zyklus, l = log.filter(e => Z.tag(e.t) === tag).sort((a, b) => a.t < b.t ? -1 : 1), sym = new Map();
    for (const e of l) if (e.kind === 'symptom') { const k = e.side + e.name, x = sym.get(k); if (!x || e.level > x.level) sym.set(k, { name: e.name, side: e.side, level: e.level || 2 }); }
    const stim = l.findLast(e => e.kind === 'stimmung')?.level || null, med = DATEN.letzteMittel(l, 1)[0] || null;
    return stim || sym.size || med ? { stim, mehr: [...sym.values()], med } : null;
  },
  // Eine Vorlage in die Notiz setzen. Geschriebenes bleibt immer stehen, nur eine andere, noch unberührte Vorlage (aus alle) wird ersetzt.
  // stelle: hinter der ersten Zeile der Vorlage, dort geht es mit dem Schreiben los
  mitVorlage(note, vorlage, alle = []) {
    const war = note.trim(), vor = !war || alle.some(x => x.trim() === war) ? '' : note.trimEnd() + '\n\n', neu = vorlage.trim(), zeile = neu.indexOf('\n');
    return { text: vor + neu, stelle: vor.length + (zeile < 0 ? neu.length : zeile) };
  },
  // Text einer Mahlzeit: Angetipptes kommt dazu, wenn es nicht schon als ganzes Wort dasteht. Wurde etwas entfernt, gelten die einzelnen Teile
  mahlzeitName({ name, teile, extra, gekuerzt }) {
    const einzeln = [...new Map([...(teile || []), ...(extra || [])].map(x => [x.toLowerCase(), x])).values()]; if (gekuerzt && einzeln.length) return einzeln.join(', ');
    const text = name.trim(), drin = w => new RegExp(`(^|[^\\p{L}\\d])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'iu').test(text);
    return [text, ...(extra || []).filter(w => !drin(w))].filter(Boolean).join(', ');
  },
  bristol: ['einzelne feste Klümpchen', 'wurstförmig, klumpig', 'wurstförmig, rissig', 'glatt und weich', 'weiche Klümpchen', 'breiig, fransige Ränder', 'flüssig, ohne feste Teile'],
  // Kurz, für die Stufen dazwischen: Typ 3,5 liegt „zwischen rissig und glatt“
  bristolKurz: ['hart', 'klumpig', 'rissig', 'glatt', 'weich', 'breiig', 'flüssig'],
};
