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
  // Himmel in der Schwangerschaft, je Drittel [Grundfarbe, Akzent]
  schwanger: [['#0B1D36', '#9AD0FF'], ['#0A2433', '#8FD9F2'], ['#141F40', '#AFC6FF']],
  // Wie geht's dir? Stufe 1 bis 5, die Farbe ist zugleich der Schein um Jetzt
  stimmen: [['Lausig', '#FF8A94'], ['Schlecht', '#FFB27A'], ['Ok', '#8FB8F0'], ['Gut', '#B8E986'], ['Super', '#7FE9CC']],
  // Schein um Jetzt je nach letztem Gefühl
  stimmung: { Wut: '#FF7A5C', Gereizt: '#FF7A5C', Traurig: '#6F86C9', Antriebslos: '#6F86C9', Ängstlich: '#5FC9D6', Unruhig: '#5FC9D6', Überfordert: '#5FC9D6', 'Gut gelaunt': '#FFD77A' },
  // Drehen: Die Timeline hat vier Seiten, je [links, rechts, Schlüssel]. Vorn steht alles wie bisher
  // Die gedrehten lassen sich in den Einstellungen einzeln abschalten, gemerkt unter ihrem Schlüssel in meta/seiten
  seiten: [['Körper', 'Gefühl', 'alles'], ['Essen', 'Trinken', 'essen'], ['Medizin', 'Verdauung', 'medizin'], ['Stimmung', 'Gefühl', 'stimmung']],
  // Welche Seiten sind an? aus ist meta/seiten, etwa { essen: false }. Die vordere bleibt immer
  an: aus => DATEN.seiten.map((_, i) => i).filter(i => !i || aus?.[DATEN.seiten[i][2]] !== false),
  // Die nächste eingeschaltete Seite in Drehrichtung r
  weiter: (n, r, aus) => { const l = DATEN.an(aus), i = Math.max(0, l.indexOf(n)); return l[(i + r + l.length) % l.length]; },
  // Wo ein Eintrag auf einer gedrehten Seite steht: 'k' links, 'g' rechts, '' nur als Punkt auf der Linie
  ort: (e, n) => [null,
    e.kind === 'essen' ? (e.art === 'Getränk' ? 'g' : 'k') : '',
    e.kind === 'med' ? 'k' : e.kind === 'stuhl' ? 'g' : '',
    e.kind === 'stimmung' ? 'k' : e.kind === 'symptom' && e.side === 'g' ? 'g' : ''][n],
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
  bristol: ['einzelne feste Klümpchen', 'wurstförmig, klumpig', 'wurstförmig, rissig', 'glatt und weich', 'weiche Klümpchen', 'breiig, fransige Ränder', 'flüssig, ohne feste Teile'],
};
