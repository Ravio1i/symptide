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
  // Drehen: Die Timeline hat vier Seiten, je [links, rechts]. Vorn steht alles wie bisher
  seiten: [['Körper', 'Gefühl'], ['Essen', 'Trinken'], ['Medizin', 'Verdauung'], ['Stimmung', 'Gefühl']],
  // Wo ein Eintrag auf einer gedrehten Seite steht: 'k' links, 'g' rechts, '' nur als Punkt auf der Linie
  ort: (e, n) => [null,
    e.kind === 'essen' ? (e.art === 'Getränk' ? 'g' : 'k') : '',
    e.kind === 'med' ? 'k' : e.kind === 'stuhl' ? 'g' : '',
    e.kind === 'stimmung' ? 'k' : e.kind === 'symptom' && e.side === 'g' ? 'g' : ''][n],
  bristol: ['einzelne feste Klümpchen', 'wurstförmig, klumpig', 'wurstförmig, rissig', 'glatt und weich', 'weiche Klümpchen', 'breiig, fransige Ränder', 'flüssig, ohne feste Teile'],
};
