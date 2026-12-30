// Tipps in der Timeline und der Spruch des Tages. Alles fest im Code, nichts von der KI. Die Quellen zu den Tipps stehen in wissen.js
// unter dem Thema in zu. von und bis: Stunden, in denen ein Tipp kommen darf. Licht nie abends: Spätes helles Licht kann das Müdewerden verschieben.
// Gemerkt wird in meta/tipps nur, an welchem Tag ein Tipp zu sehen war: { morgen: '2026-12-30', …, zu: Tag, an dem er weggelegt wurde }
globalThis.Tipps = (() => {
  const Z = globalThis.Zyklus;
  const LISTE = [
    { id: 'morgen', von: 6, bis: 11, zu: 'Tageslicht', merk: 'licht', text: 'Tageslicht am Morgen hilft beim Wachwerden.', dazu: 'Geh kurz raus, auch bei Wolken.' },
    { id: 'wasser', von: 8, bis: 18, zu: 'Genug trinken', merk: 'wasser', text: 'Trink über den Tag verteilt, rund 1,5 Liter.', dazu: 'Bei Herz- oder Nierenschwäche gilt, was deine Praxis sagt.' },
    { id: 'tag', von: 11, bis: 15, zu: 'Tageslicht', text: 'Tageslicht stützt deinen Schlafrhythmus.', dazu: 'Geh heute kurz raus.' },
  ];
  // Welcher Tipp jetzt zu sehen ist: jeder nur an einem Tag, höchstens einer in sieben Tagen
  function jetzt(stand, d = new Date()) {
    const heute = Z.tag(d), h = d.getHours(), passt = x => h >= x.von && h < x.bis, s = stand || {};
    if (s.zu === heute) return null;
    const heutiger = LISTE.find(x => s[x.id] === heute); if (heutiger) return passt(heutiger) ? heutiger : null;
    if (LISTE.some(x => s[x.id] > Z.plus(heute, -7))) return null;
    return LISTE.find(x => !s[x.id] && passt(x)) || null;
  }
  // Erinnerungen zum Übernehmen, in derselben Form wie in meta/erinnern. Die feste Kennung verhindert doppelte
  const VOR = {
    wasser: { name: 'Wasser trinken', um: '08:00', zeiten: null, stunden: { alle: 2, von: '08:00', bis: '20:00' } },
    licht: { name: 'Ans Tageslicht', um: '08:00', zeiten: ['08:00'], stunden: null },
  };
  const gleich = s => String(s || '').trim().toLowerCase();
  // Was es unter der Kennung oder dem Namen (deutsch oder englisch) schon gibt, wird nicht noch einmal vorgeschlagen
  const vorschlaege = da => Object.entries(VOR).map(([id, x]) => ({ id: 'vor-' + id, ...x })).filter(v => !da.some(x => x.id === v.id || [v.name, globalThis.ENGLISCH?.texte[v.name]].some(n => gleich(n) === gleich(x.name))));
  // Eigene Sätze, keine Zitate und keine Versprechen zur Gesundheit. Jeden Tag der nächste
  const SPRUECHE = ['Heute reicht ein kleiner Schritt.', 'Du musst heute nicht alles schaffen.', 'Auch Pausen zählen.', 'Nach Ebbe kommt wieder Flut.', 'Sei heute freundlich zu dir.', 'Langsam ist auch ein Tempo.', 'Ein Tag nach dem anderen.', 'Du darfst auch mal Nein sagen.', 'Schön, dass du da bist.', 'Morgen ist ein neuer Tag.'];
  const spruch = tag => SPRUECHE[Math.round(Date.parse(tag + 'T00:00:00Z') / 864e5) % SPRUECHE.length];
  return { LISTE, SPRUECHE, jetzt, vorschlaege, spruch };
})();
