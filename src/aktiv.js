// Sport, Bewegung und Meditation im frei erzählten Text. Gelesen wird der Text selbst, nicht die Antwort der KI: Sie bekommt dafür nichts Neues und keine andere Anweisung.
// Streng, denn "schön spazieren" oder "Kopfschmerzen beim Sport" sagt nicht, dass jemand trainiert hat. Es zählt nur mit einer Dauer daneben, als Form der
// Vergangenheit, mit "war", "gemacht" und Ähnlichem oder wenn das Wort allein steht. Alles andere bleibt im Rest und kommt in die Notiz.
// Gespeichert werden die deutschen Namen aus public/daten.js
const DE = {
  worte: [['Gym', 'gym|fitnessstudio|fitness|krafttraining|workout'], ['Cardio', 'cardio|ausdauertraining'], ['Yoga', 'yoga'], ['Meditation', 'meditation|meditieren'], ['Laufen', 'laufen|joggen|jogging'],
    ['Spaziergang', 'spaziergang|spazieren'], ['Radfahren', 'radfahren|fahrradfahren|radtour'], ['Schwimmen', 'schwimmen'], ['Sport', 'sport|training']],
  war: [['Meditation', 'meditiert'], ['Laufen', 'gejoggt'], ['Spaziergang', 'spaziert|spazieren gegangen'], ['Radfahren', 'rad gefahren|fahrrad gefahren|geradelt'], ['Schwimmen', 'geschwommen'], ['Sport', 'trainiert']],
  // Vor dem Wort und danach, was sagt, dass es stattfand
  vor: /(?:^| )(?:war|waren|bin|ging|hab|habe|haben|hatte|gemacht) (?:(?:ich|wir|heute|gestern|vorhin|morgens|abends|(?<=(?:gestern|heute) )(?:früh|morgen|vormittag|mittag|nachmittag|abend|nacht)|im|beim|zum|ein|eine|einen|kurz|noch|eben|etwas|lange?) )*$/, nach: /^ (?:gemacht|gewesen|gegangen|gehabt)(?= |$)/,
  // nein gilt vor dem Wort, danach zählen nur neinNach: "Gym ohne Kopfschmerzen" war trotzdem Gym. andere: Es geht um jemand anderen, "mit meiner Freundin" aber nicht
  anders: /\| (?:schuhe|hose|sachen|tasche|matte|kleidung)(?= |$)/,
  neinNach: / (?:nicht|will|wollen|wollte|wollten|muss|müssen|müsste|möchte|möchten|werde|werden|soll|sollen|sollte|sollten|plane|planen|vorhabe|übermorgen|geplant|ausgefallen|abgesagt|morgen)(?= )/u, andere: / (?:er|sie|hat|(?:mein|meine|unser|unsere|ihr|ihre|sein|seine) (?:freund|freundin|mann|frau|partner|partnerin|schwester|bruder|mutter|mama|vater|papa|sohn|tochter|kind|kinder|kollege|kollegin|chef|chefin|oma|opa|nachbar|nachbarin))(?= )/, liste: / (?:und|oder|noch|auch|zum|zur|ins|im|beim|dann) /g,
  nein: / (?:kein\p{L}*|nicht|nie|ohne|statt|will|wollen|wollte|wollten|muss|müssen|müsste|möchte|möchten|werde|werden|soll|sollen|sollte|sollten|plane|planen|vorhabe|übermorgen|geplant|ausgefallen|morgen(?! (?:war|bin|hab|habe|ging)))(?= )/u, heute: / (?:heute|gestern|vorgestern) morgen(?= )/g,
  zahl: { ein: 1, eine: 1, einer: 1, anderthalb: 1.5, eineinhalb: 1.5, zwei: 2, drei: 3, vier: 4, fünf: 5, zehn: 10, fünfzehn: 15, zwanzig: 20, dreißig: 30, vierzig: 40, fünfundvierzig: 45, sechzig: 60, neunzig: 90 },
  fest: { 'halbe stunde': 30, 'halben stunde': 30, viertelstunde: 15, dreiviertelstunde: 45 }, stunde: 'stunden?|std|h', minute: 'minuten?|min', // "vor 2 Stunden" sagt wann, nicht wie lange
  wann: /(?<= )(?:vor|seit|nach|in) (?:(?:etwa|ca|ungefähr) )?$/, danach: /^ (?:später|danach|davor|vorher)(?= |$)/, fuell: '(?:lang |lange |im |ins |beim |auf |ein bisschen )?', uhr: /(?<= )(?:um|gegen) \S+(?: uhr)?(?: \d\d)?(?= )/gu,
  zeit: /(?<= )(?:(?:vorgestern|gestern|heute)(?: (?:früh|morgen|vormittag|mittag|nachmittag|abend|nacht))?|vorhin|morgens|vormittags|mittags|nachmittags|abends|nachts|vor (?:\d+|\p{L}+) (?:stunden?|minuten?|tagen?))(?= )/gu, teiler: / (?:und|dann|danach|aber|außerdem) /g,
};
const EN = {
  worte: [['Gym', 'gym|workout|weight training|strength training'], ['Cardio', 'cardio'], ['Yoga', 'yoga'], ['Meditation', 'meditation|meditating'], ['Laufen', 'running|jogging|run|jog'], ['Spaziergang', 'walk|walking'],
    ['Radfahren', 'cycling|bike ride|biking'], ['Schwimmen', 'swimming|swim'], ['Sport', 'exercise|sports?|training']],
  war: [['Meditation', 'meditated'], ['Laufen', 'jogged'], ['Radfahren', 'cycled'], ['Schwimmen', 'swam'], ['Sport', 'exercised|worked out']],
  vor: /(?:^| )(?:was|went|did|had|have|been|done|finished) (?:(?:i|we|to|at|in|on|for|the|a|an|my|some|today|yesterday|(?<=(?:yesterday|this) )(?:morning|afternoon|evening)|this(?= (?:morning|afternoon|evening) )|just|long|short|quick) )*$/, nach: /^ (?:done|session)(?= |$)/,
  // Was kein Sport ist: eine laufende Nase, Fieber, sich verspäten. | steht für das Wort selbst
  anders: / (?:nose|eyes?) (?:(?:still|just|always|constantly) )?(?:was|were|is|are|been|kept|keeps|started|starts) (?:(?:still|just|always|constantly) )?\||\| (?:nose|late|out|low|errands|shoes?|gear|clothes|shorts|mats?|bag|an? (?:\S+ )?(?:fever|temperature))(?= |$)/,
  neinNach: / (?:not|will|want|should|must|planned|cancelled|canceled|skipped|tomorrow)(?= )/, andere: / (?:he|she|they|has|(?<! with )(?:my|our|his|her|their) (?:friend|friends|boyfriend|girlfriend|husband|wife|partner|sister|brother|mother|mum|mom|father|dad|son|daughter|kid|kids|child|children|colleague|boss|neighbour|neighbor))(?= )/, liste: / (?:and|or|then|also|to|the|at|in|for) /g,
  nein: / (?:no|not|never|without|t|instead|will|ll|want|wanted|should|gonna|going to|must|tomorrow|plan to|planning|need to|needs to|have to|hope to|hoping to|planned|cancelled|skipped)(?= )/, heute: / (?!)/g,
  zahl: { an: 1, a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, sixty: 60, ninety: 90 },
  fest: { 'half an hour': 30, 'half hour': 30, 'quarter of an hour': 15, 'an hour and a half': 90 }, stunde: 'hours?|hrs?|h', minute: 'minutes?|mins?',
  wann: /(?<= )(?:in|for the last|after) (?:about )?$/, danach: /^ (?:ago|later|earlier|before|after)(?= |$)/, fuell: '(?:of |at the |in the |on the |long |doing |a )*', uhr: /(?<= )at \S+(?: \d\d)?(?: (?:am|pm|o clock))?(?= )/gu,
  zeit: /(?<= )(?:(?:the )?day before yesterday|yesterday(?: (?:morning|afternoon|evening))?|last night|this (?:morning|afternoon|evening)|tonight|earlier|(?:(?:an|one) hour and a half|half an hour|(?:a )?half hour|(?:a )?quarter of an hour) ago|(?:\d+|\p{L}+) (?:hours?|minutes?|days?) ago)(?= )/gu, teiler: / (?:and(?! a half)|then|afterwards|but|also) /g,
};
function baue(P) {
  const zahl = Object.keys(P.zahl).sort((a, b) => b.length - a.length).join('|'), fest = Object.keys(P.fest).sort((a, b) => b.length - a.length).join('|');
  // Kommas fehlen im geglätteten Text, "1,5 Stunden" steht darin als "1 5 stunden". Eine Dauer kann auch zusammengesetzt sein: 1 Stunde 30 Minuten
  const dauer = `(?:(?:\\p{L}{4,5} )?(${fest})|(?:(\\d{1,2})( 5)?|(${zahl})) ?(?:${P.stunde})(?: (?:(\\d{1,2})|(${zahl})) ?(?:${P.minute}))?|(?:(\\d{1,3})|(${zahl})) ?(?:${P.minute}))`;
  const alle = [...P.war.map(([n, w]) => [n, w, true]), ...P.worte.map(([n, w]) => [n, w, false])], name = w => alle.find(([, x]) => new RegExp(`^(?:${x})$`).test(w));
  const wort = new RegExp(`(?<= )(?:${alle.map(x => x[1]).join('|')})(?= )`, 'g'), davor = new RegExp(`(?<= )${dauer} ${P.fuell}$`, 'u'), dahinter = new RegExp(`^ (?:für |for |about |etwa |ca )?${dauer}(?= )`, 'u');
  const minuten = m => { const [, f, h, halb, hw, mi, miw, nur, nurw] = m, n = f ? P.fest[f] : h || hw ? ((h ? +h : P.zahl[hw]) + (halb ? .5 : 0)) * 60 + (+mi || P.zahl[miw] || 0) : +nur || P.zahl[nurw]; return n >= 1 && n <= 1440 ? n : 0; };
  // da: geglätteter Text, neuerSatz(pos) sagt, ob davor im Original ein Satz endet. Liefert { kind, name, min, wann, pos, ende } in der Reihenfolge des Textes
  function finde(da, neuerSatz = () => false) {
    let bis = 0; // Ende der vorigen Aktivität samt ihrer Dauer. Eine Dauer dazwischen zählt so nur einmal, bei "Gym 1h, Yoga 30 min" zum Gym
    let dagegen = -1; // Ende der letzten Aktivität, die nicht zählt. "kein Yoga und Gym" und "morgen Yoga und Gym" meinen beide
    const l = [], treffer = [...da.matchAll(wort)];
    treffer.forEach(m => {
      let pos = m.index, ende = pos + m[0].length; const [n, , vorbei] = name(m[0]);
      const satzAb = Math.max(bis, ...[...da.slice(0, pos + 1).matchAll(P.teiler)].map(x => x.index + x[0].length - 1)), rest = da.slice(ende).search(new RegExp(P.teiler.source)), satzBis = rest < 0 ? da.length : ende + rest + 1;
      const satz = da.slice(satzAb, satzBis), vorn = da.slice(satzAb, pos).replace(P.heute, ' '), raus = P.nein.test(vorn) || P.andere.test(vorn) || P.neinNach.test(da.slice(ende, satzBis).replace(P.heute, ' '));
      if (P.anders.test(da.slice(satzAb, pos) + '|' + da.slice(ende, satzBis))) { bis = ende; return; }
      let min = 0; const v = da.slice(satzAb, pos).match(davor), h = da.slice(ende, satzBis).match(dahinter);
      // Eine Dauer aus dem Satz davor oder danach gehört nicht dazu. Der Punkt in "30 Min. Yoga" beendet keinen Satz
      if (v && (!neuerSatz(pos) || / (?:std|min|hrs?|mins?|h) $/.test(v[0])) && !P.wann.test(da.slice(0, satzAb + v.index))) { min = minuten(v); if (min) pos = satzAb + v.index; }
      if (!min && h && !neuerSatz(ende) && !P.danach.test(da.slice(ende + h[0].length))) { min = minuten(h); if (min) ende += h[0].length; }
      bis = ende;
      const zwischen = dagegen < 0 ? 'x' : da.slice(dagegen, pos).replace(/ /g, '  ').replace(P.liste, ' ').trim();
      if (raus || !zwischen) { dagegen = ende; return; }
      if (!min && !vorbei && !P.vor.test(da.slice(satzAb, pos)) && !P.nach.test(da.slice(ende, satzBis)) && satz.replace(P.zeit, '').replace(P.uhr, '').trim() !== m[0]) return;
      // "gestern Morgen Yoga und Gym": Steht nur ein "und" dazwischen, gilt die Zeit für beide
      const vorige = l.at(-1), auch = vorige && !neuerSatz(pos) && / (?:und|and) /.test(da.slice(vorige.ende, pos + 1)) && !da.slice(vorige.ende, pos).replace(/ /g, '  ').replace(P.liste, ' ').trim();
      const wann = [...satz.matchAll(P.zeit)][0]?.[0] || (auch && vorige.wann);
      l.push({ kind: 'aktiv', name: n, ...(min && { min }), ...(wann && { wann }), pos, ende });
    });
    return l;
  }
  return { finde, ist: w => !!name(w.trim()) };
}
export const de = baue(DE), en = baue(EN);
