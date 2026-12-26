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
  bristol: ['einzelne feste Klümpchen', 'wurstförmig, klumpig', 'wurstförmig, rissig', 'glatt und weich', 'weiche Klümpchen', 'breiig, fransige Ränder', 'flüssig, ohne feste Teile'],
};
