// Wissen zu Symptomen und Gefühlen: feste Texte aus Fachquellen, nie von der KI. Gelesen am 25.12.2026, die Quellen zu Trinken und Tageslicht am 30.12.2026.
// tipp steht im aufgeklappten Eintrag. sofort und praxis stehen auch gesammelt unter "Wann zum Arzt".
// such: weitere Wörter für die Suche. schwanger: was in der Schwangerschaft anders ist. quellen: [Name, Adresse]
globalThis.WISSEN = (() => {
  const Q = {
    kopf: ['gesund.bund.de, Spannungskopfschmerzen', 'https://gesund.bund.de/spannungskopfschmerzen'],
    kopfAt: ['gesundheit.gv.at, Kopfschmerzen', 'https://www.gesundheit.gv.at/krankheiten/gehirn-nerven/kopfschmerzen/diagnose-und-therapie.html'],
    schwanger: ['gesund.bund.de, Beschwerden in der Schwangerschaft', 'https://gesund.bund.de/typische-schwangerschaftsbeschwerden'],
    schwangerMsd: ['MSD Manual, Symptome in der Schwangerschaft', 'https://www.msdmanuals.com/de/heim/gesundheitsprobleme-von-frauen/symptome-während-der-schwangerschaft/einführung-in-die-symptome-während-einer-schwangerschaft'],
    uebel: ['MSD Manual, Übelkeit und Erbrechen', 'https://www.msdmanuals.com/de/heim/verdauungsstörungen/symptome-von-verdauungsstörungen/übelkeit-und-erbrechen-bei-erwachsenen'],
    regel: ['Barmer, Regelschmerzen', 'https://www.barmer.de/gesundheit-verstehen/medizin/frauengesundheit/regelschmerzen-1243276'],
    bauch: ['MSD Manual, Akute Bauchschmerzen', 'https://www.msdmanuals.com/de/heim/verdauungsstörungen/gastrointestinale-notfälle/akute-bauchschmerzen'],
    muede: ['Apotheken Umschau, Müdigkeit', 'https://www.apotheken-umschau.de/muedigkeit'],
    schwindel: ['MSD Manual, Benommenheit und Schwindel', 'https://www.msdmanuals.com/de/heim/hals-nasen-und-ohrenerkrankungen/symptome-von-ohrenerkrankungen/benommenheit-und-schwindel-vertigo'],
    blaeh: ['MSD Manual, Blähungen', 'https://www.msdmanuals.com/de/heim/verdauungsstörungen/symptome-von-verdauungsstörungen/flatulenz'],
    ruecken: ['gesund.bund.de, Rücken- und Kreuzschmerzen', 'https://gesund.bund.de/ruecken-und-kreuzschmerzen'],
    hunger: ['Apotheken Umschau, Heißhunger', 'https://www.apotheken-umschau.de/krankheiten-symptome/symptome/heisshunger-741287.html'],
    hungerTk: ['TK, Tipps gegen Heißhunger', 'https://www.tk.de/techniker/gesundheit-foerdern/gesunde-ernaehrung/tipps-gegen-heisshunger-2186700'],
    wut: ['gesundheit.gv.at, Tipps bei Wut', 'https://www.gesundheit.gv.at/leben/psyche-seele/praevention/wut-tipps.html'],
    wutAt: ['aponet.de, Durchatmen statt Dampf ablassen', 'https://www.aponet.de/artikel/wuetend-besser-tief-durchatmen-als-dampf-ablassen-30191'],
    pms: ['gesund.bund.de, PMS', 'https://gesund.bund.de/praemenstruelles-syndrom-pms'],
    stress: ['gesund.bund.de, Stress', 'https://gesund.bund.de/stress'],
    depression: ['gesund.bund.de, Depression', 'https://gesund.bund.de/depression'],
    angst: ['gesund.bund.de, Mit Angst umgehen', 'https://gesund.bund.de/mit-angst-umgehen'],
    zyklus: ['gesundheit.gv.at, Weiblicher Zyklus', 'https://www.gesundheit.gv.at/krankheiten/sexualorgane/weibliche-hormone-zyklus/weiblicher-zyklus.html'],
    trinken: ['DGE, Getränke', 'https://www.dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis/getraenke/'],
    trinkenIq: ['gesundheitsinformation.de, Genug trinken', 'https://www.gesundheitsinformation.de/im-alltag-genug-trinken-tipps-und-hilfen.html'],
    trinkenHerz: ['Bundesärztekammer, Ernährung bei Herzschwäche', 'https://www.nvl-programm.de/patient-innen/patientenblaetter/herzinsuffizienz-ernaehrung'],
    licht: ['gesundheit.gv.at, Gut schlafen', 'https://www.gesundheit.gv.at/krankheiten/gehirn-nerven/schlafstoerungen/gut-schlafen.html'],
    lichtSchlaf: ['gesund.bund.de, Gesunder Schlaf im Alter', 'https://gesund.bund.de/gesunder-schlaf-im-alter'],
    sonne: ['Bundesamt für Strahlenschutz, UV-Schutz', 'https://www.bfs.de/DE/themen/opt/uv/schutz/tipps/tipps.html'],
    stuhl: ['AOK, Form des Stuhlgangs', 'https://www.aok.de/pk/magazin/koerper-psyche/verdauungssystem/was-sagt-die-form-des-stuhlgangs-aus/'],
  };
  const SEELE = 'Wenn du daran denkst, dir etwas anzutun: Ruf 112 oder die Telefonseelsorge an, 0800 1110111, kostenlos und rund um die Uhr.';
  const TIEF = 'Wenn das zwei Wochen oder länger anhält, sprich mit deiner Hausarztpraxis oder einer psychotherapeutischen Praxis.';
  return {
    'Übelkeit': {
      such: 'schlecht erbrechen übergeben magen', tipp: 'Trink kleine Schlucke, zum Beispiel Wasser oder Brühe.',
      hilft: ['Kleine Schlucke Wasser, Brühe oder schwach gesüßter Tee', 'Nach dem Erbrechen 30 Minuten warten, dann langsam mehr trinken', 'Kohlensäure und Alkohol weglassen'],
      kurz: 'Häufig steckt ein Magen-Darm-Infekt dahinter, manchmal ein Medikament.',
      sofort: 'Bei Blut im Erbrochenen, nach einer Kopfverletzung, bei steifem Nacken, Benommenheit, ständigen Bauchschmerzen oder wenn du kaum noch Wasser lässt.',
      praxis: 'Wenn das Erbrechen länger als 24 bis 48 Stunden dauert oder nur wenige Schlucke drinbleiben.',
      schwanger: 'Meist in der 6. bis 12. Woche. Mehrere kleine Mahlzeiten und morgens im Bett etwas Zwieback können helfen. Bei heftigem, anhaltendem Erbrechen in die Praxis.', quellen: [Q.uebel, Q.schwanger],
    },
    'Kopfschmerzen': {
      such: 'migräne kopfweh', tipp: 'Geh kurz an die frische Luft, das kann helfen.',
      hilft: ['Ein Spaziergang an der frischen Luft', 'Entspannungsübungen, etwa bei Stress', 'Vorbeugend regelmäßig leichter Ausdauersport'],
      kurz: 'Spannungskopfschmerzen drücken dumpf, oft am ganzen Kopf. Mehr als 40 von 100 Menschen haben sie immer wieder. Häufige Schmerzmittel können Kopfschmerzen öfter kommen lassen.',
      sofort: 'Wenn sie schlagartig und extrem stark kommen oder mit Augenschmerzen, Lähmung, Taubheit, Sehstörung, Verwirrtheit oder steifem Nacken und hohem Fieber.',
      praxis: 'Wenn sie neu sind und täglich kommen, sich verändern, oft wiederkehren oder du an mehr als zehn Tagen im Monat Schmerzmittel nimmst.',
      schwanger: 'Neue oder starke Kopfschmerzen gleich ärztlich abklären lassen.', quellen: [Q.kopf, Q.kopfAt],
    },
    'Krämpfe': {
      such: 'regelschmerzen periode unterleib bauchschmerzen bauchweh', tipp: 'Wärme tut oft gut, zum Beispiel eine Wärmflasche.',
      hilft: ['Wärmflasche, Wärmepflaster oder ein warmes Bad', 'Sanfte Bewegung, auch ein Spaziergang zählt', 'Dehnen oder Entspannungsübungen'],
      kurz: 'Bei der Periode sind Krämpfe im Unterleib häufig. Sie sollten deinen Alltag aber nicht bestimmen.',
      sofort: 'Bei sehr starken Bauchschmerzen, geschwollenem Bauch, Schmerz schon bei leichter Berührung oder wenn Schwitzen, Herzrasen oder Verwirrtheit dazukommen.',
      praxis: 'Wenn Regelschmerzen dich im Alltag einschränken. Dahinter kann zum Beispiel eine Endometriose stecken. Neue starke Bauchschmerzen noch am selben Tag abklären lassen.',
      schwanger: 'Krämpfe oder Schmerzen im Unterbauch gleich ärztlich abklären lassen.', quellen: [Q.regel, Q.bauch, Q.schwangerMsd],
    },
    'Müdigkeit': {
      such: 'müde erschöpft schlapp schlaf', tipp: 'Gönn dir eine echte Pause und geh heute etwas früher schlafen.',
      hilft: ['Genug Schlaf und mehr Pausen', 'Bewegung in den Alltag einbauen', 'Weniger Alkohol'],
      kurz: 'Oft sind es zu wenig Schlaf, Stress oder ein Infekt. Auch Eisenmangel, die Schilddrüse oder Medikamente können müde machen.',
      praxis: 'Wenn Ausruhen nicht hilft, es länger anhält oder deinen Alltag stört. Bald, wenn Fieber, Nachtschweiß, geschwollene Lymphknoten oder ungewollter Gewichtsverlust dazukommen.',
      schwanger: 'Besonders in den ersten drei Monaten häufig.', quellen: [Q.muede, Q.schwanger],
    },
    'Schwindel': {
      such: 'schwindelig benommen kreislauf', tipp: 'Setz dich hin und steh danach langsam auf.',
      hilft: ['Langsam aufstehen, vorher die Hände ein paarmal zur Faust ballen und die Füße kreisen', 'Bewegungen meiden, die den Schwindel auslösen'],
      kurz: 'Dahinter können niedriger Blutdruck, niedriger Blutzucker, das Innenohr, Medikamente oder Angst stecken. Oft vergeht er von selbst.',
      sofort: 'Bei Ohnmacht, neuen oder starken Kopfschmerzen, Nackenschmerzen, unsicherem Gang, Problemen beim Sprechen, Sehen, Hören, Schlucken oder Bewegen, bei Erbrechen oder wenn er länger als eine Stunde dauert.',
      praxis: 'Wenn er wiederkommt. Eine einzelne leichte Episode unter einer Minute kannst du abwarten.',
      schwanger: 'Ruf in deiner Praxis an, auch wenn er leicht ist.', quellen: [Q.schwindel, Q.schwangerMsd],
    },
    'Blähbauch': {
      such: 'blähungen bauch luft gas völlegefühl', tipp: 'Iss langsam und lass Kohlensäure heute weg.',
      hilft: ['Langsam essen, kein Kaugummi, wenig Kohlensäure', 'Ausprobieren, ob es ohne Bohnen, Kohl oder Milchprodukte besser wird', 'Wenig Süßstoff Sorbit und Fruchtzucker'],
      kurz: 'Oft ist gar nicht mehr Gas da, sondern der Darm reagiert empfindlicher. Mit deinen Mahlzeiten hier findest du Auslöser leichter.',
      sofort: 'Bei einem Blähgefühl in der Brust, besonders mit Brustschmerzen.',
      praxis: 'Innerhalb einer Woche bei Blut im Stuhl, ungewolltem Gewichtsverlust, Bauchschmerzen oder Durchfall.', quellen: [Q.blaeh],
    },
    'Rückenschmerzen': {
      such: 'kreuzschmerzen kreuz rücken verspannt', tipp: 'Bleib in Bewegung, Schonen verzögert die Besserung.',
      hilft: ['Aktiv bleiben, statt im Bett zu liegen', 'Wärme', 'Vorerst nicht schwer heben'],
      kurz: 'Fast jeder Mensch hat das irgendwann. Meist geht es in Tagen oder Wochen von selbst vorbei, und oft findet sich keine klare Ursache.',
      praxis: 'Wenn es nach einigen Wochen nicht besser oder sogar schlimmer wird. Gleich bei Taubheit, Kribbeln, Lähmung oder Schmerzen, die ins Bein ziehen.',
      schwanger: 'Vor allem in den letzten Monaten häufig. Wärme, Schwimmen und flache Schuhe können helfen. Starke Rücken- oder Seitenschmerzen gleich abklären lassen.', quellen: [Q.ruecken, Q.schwanger, Q.schwangerMsd],
    },
    'Heißhunger': {
      such: 'hunger appetit süßes essen', tipp: 'Halt kurz inne: Ist es Hunger, Durst, Stress oder Müdigkeit?',
      hilft: ['Regelmäßig und sättigend essen', 'Erst etwas trinken oder kurz rausgehen', 'Nichts streng verbieten, das macht es oft schlimmer', 'Genug schlafen'],
      kurz: 'Stress, wenig Schlaf, ausgelassene Mahlzeiten und auch der Zyklus können dahinterstecken.',
      sofort: 'Bei Verwirrtheit, Bewusstlosigkeit oder einem Krampfanfall.',
      praxis: 'Bei Zittern, Schwitzen oder Herzklopfen dazu, bei starkem Durst und häufigem Wasserlassen, oder wenn du beim Essen immer wieder die Kontrolle verlierst. Das ist behandelbar.', quellen: [Q.hunger, Q.hungerTk],
    },
    'Wut': {
      such: 'wütend ärger sauer aggressiv', tipp: 'Atme ruhig und zähl langsam bis zehn.',
      hilft: ['Ruhig atmen und langsam bis zehn zählen', 'Eine kurze Auszeit nehmen, bevor du reagierst', 'Mit jemandem reden, der nicht beteiligt ist'],
      kurz: 'Das Gefühl geht meist nach einer Weile von selbst zurück. Dampf ablassen, etwa auf ein Kissen schlagen, hilft eher nicht. Auch vor der Periode ist Wut häufig.',
      praxis: 'Wenn sie oft kommt, lange bleibt oder deine Beziehungen und deine Arbeit belastet. Eine Beratungsstelle oder psychotherapeutische Praxis kann helfen.',
      sofort: 'Wenn du Angst hast, dass es zu Gewalt kommt.', quellen: [Q.wut, Q.wutAt, Q.pms],
    },
    'Gereizt': {
      such: 'reizbar genervt stress pms', tipp: 'Nimm dir ein paar Minuten nur für dich und atme tief durch.',
      hilft: ['Bewusste Pausen und tiefes Atmen', 'Bewegung', 'Weniger Kaffee und Alkohol, besonders vor der Periode'],
      kurz: 'Oft steckt Stress dahinter. Viele fühlen sich auch in den Tagen vor der Periode gereizt.',
      praxis: 'Wenn es dich im Alltag deutlich belastet. Dein Tagebuch über zwei bis drei Monate hilft dort beim Einordnen.', quellen: [Q.stress, Q.pms],
    },
    'Traurig': {
      such: 'traurigkeit niedergeschlagen depression weinen', tipp: 'Melde dich bei jemandem, der dir guttut.',
      hilft: ['Mit jemandem reden, dem du vertraust', 'Belastendes für heute kleiner machen', 'Kontakte pflegen, auch wenn es schwerfällt'],
      kurz: 'Traurig zu sein gehört dazu. Bleiben gedrückte Stimmung, Freudlosigkeit oder fehlender Antrieb mindestens zwei Wochen, kann es eine Depression sein. Sie ist behandelbar.',
      sofort: SEELE, praxis: TIEF, quellen: [Q.depression],
    },
    'Ängstlich': {
      such: 'angst panik sorgen', tipp: 'Angst fühlt sich schlimm an, geht aber wieder vorbei. Atme ruhig weiter.',
      hilft: ['Dir sagen: Die Angst geht vorüber', 'Muskeln anspannen und wieder lockern', 'Dich schrittweise trauen, statt alles zu meiden', 'Genug Schlaf, wenig Koffein und Alkohol'],
      kurz: 'Angst lässt meist nach 5 bis 30 Minuten nach. Wer sich ganz zurückzieht, macht sie eher größer.',
      sofort: SEELE, praxis: 'Wenn du mehr als den halben Tag an Ängste denkst, sie dich stark einschränken oder du sie mit Alkohol oder Tabletten bekämpfst. Einen Therapieplatz vermittelt die 116117.', quellen: [Q.angst],
    },
    'Unruhig': {
      such: 'unruhe nervös innere unruhe stress', tipp: 'Spann nacheinander die Muskeln an und lass sie wieder locker.',
      hilft: ['Muskeln nacheinander anspannen und lockern', 'Tief atmen, Yoga oder Meditation', 'Weniger Koffein und Alkohol'],
      kurz: 'Unruhe kommt oft von Stress oder Sorgen. Sie kann auch zu einer Angststörung oder Depression gehören.',
      sofort: SEELE, praxis: 'Wenn sie lange anhält oder dich stark einschränkt.', quellen: [Q.angst, Q.stress, Q.depression],
    },
    'Überfordert': {
      such: 'überforderung stress zu viel gestresst', tipp: 'Such dir eine Sache aus, die heute warten kann.',
      hilft: ['Aufgaben nach Wichtigkeit ordnen und etwas streichen', 'Bewusste Pausen', 'Auslöser ansprechen und Grenzen setzen'],
      kurz: 'Zu viel Stress über lange Zeit kann Schlaf, Stimmung und Verdauung stören.',
      sofort: SEELE, praxis: 'Wenn der Stress lange anhält oder du körperliche Beschwerden davon bekommst.', quellen: [Q.stress, Q.angst],
    },
    'Antriebslos': {
      such: 'antrieb lustlos motivation depression', tipp: 'Nimm dir heute weniger vor, das ist in Ordnung.',
      hilft: ['Dir für heute weniger vornehmen', 'Mit jemandem reden, dem du vertraust', 'Etwas Bewegung, auch kurz'],
      kurz: 'Ein paar matte Tage sind normal. Hält es mindestens zwei Wochen an, kann es ein Zeichen einer Depression sein. Sie ist behandelbar.',
      sofort: SEELE, praxis: TIEF, quellen: [Q.depression, Q.stress],
    },
    'Gut gelaunt': {
      such: 'gut glücklich froh freude', hilft: ['Schreib in die Notiz, was heute gutgetan hat. So findest du es später wieder'],
      kurz: 'Auch gute Tage gehören ins Tagebuch. Sie zeigen dir, was dir guttut.', quellen: [],
    },
    'Zyklusphasen': {
      thema: 1, such: 'periode menstruation follikelphase eisprung lutealphase zyklus',
      kurz: 'Ein Zyklus dauert häufig 24 bis 38 Tage, 28 ist nur ein Mittelwert. Die Zeit vor dem Eisprung schwankt am stärksten, die danach dauert recht gleichmäßig etwa 14 bis 15 Tage.',
      punkte: ['Periode: Die Schleimhaut wird abgestoßen, meist 3 bis 7 Tage lang', 'Follikelphase: Eine Eizelle reift, das Östrogen steigt', 'Eisprung: Die Eizelle ist etwa 24 Stunden befruchtungsfähig', 'Lutealphase: Das Progesteron steigt. In dieser Zeit kann PMS auftreten'],
      hinweis: 'Die Phasen in der App sind geschätzt und taugen nicht zur Verhütung.', quellen: [Q.zyklus, Q.pms],
    },
    'Verdauung': {
      thema: 1, such: 'stuhlgang bristol verstopfung durchfall stuhl darm',
      kurz: 'Von dreimal am Tag bis dreimal pro Woche gilt als normal.',
      punkte: ['Typ 1 und 2: deutet auf Verstopfung hin', 'Typ 3 und 4: unauffällig', 'Typ 5: weich, manchmal zu wenig Ballaststoffe', 'Typ 6 und 7: deutet auf Durchfall hin'],
      sofort: 'Bei Blut im Stuhl, hellrot oder schwarz wie Teer, oder bei ganz hellem, entfärbtem Stuhl.',
      praxis: 'Wenn starker Durchfall länger als drei Tage dauert, Verstopfung trotz anderer Ernährung bleibt oder Fieber, Bauchschmerzen oder Erbrechen dazukommen.', quellen: [Q.stuhl],
    },
    'Genug trinken': {
      thema: 1, such: 'wasser durst flüssigkeit liter getränke',
      kurz: 'Trink über den Tag verteilt, rund 1,5 Liter.',
      hinweis: 'Bei Herz- oder Nierenschwäche gilt, was deine Praxis sagt.', quellen: [Q.trinken, Q.trinkenIq, Q.trinkenHerz],
    },
    'Tageslicht': {
      thema: 1, such: 'sonne licht schlaf aufwachen morgen rausgehen uv',
      kurz: 'Tageslicht am Morgen hilft beim Wachwerden. Tageslicht stützt deinen Schlafrhythmus.',
      punkte: ['Geh kurz raus, auch bei Wolken', 'Ab UV-Index 3 mittags in den Schatten', 'Manche Medikamente vertragen sich nicht mit Sonne, frag in deiner Praxis'], quellen: [Q.licht, Q.lichtSchlaf, Q.sonne],
    },
  };
})();
// Rechnet nur mit dem, was auf dem Gerät liegt. Nichts davon geht irgendwohin
globalThis.Nachschlag = (() => {
  const Z = globalThis.Zyklus, W = globalThis.WISSEN, klein = s => String(s).toLowerCase().trim();
  // Tage mit diesem Eintrag in den letzten zwei Wochen, je Name
  function zuletzt(log, heute) {
    const ab = Z.plus(heute, -13), m = {};
    for (const e of log) { const t = Z.tag(e.t); if (e.kind === 'symptom' && t >= ab && t <= heute) (m[e.name] ||= new Set()).add(t); }
    return Object.entries(m).map(([name, t]) => ({ name, tage: t.size })).sort((a, b) => b.tage - a.tage || (a.name < b.name ? -1 : 1));
  }
  // Treffer im Namen zuerst, dann in den Suchwörtern
  function suche(text) {
    const q = klein(text); if (!q) return [];
    const namen = [...Object.keys(W), 'Wann zum Arzt'], extra = { 'Wann zum Arzt': 'notruf notfall 112 116117 ärztin praxis hilfe warnzeichen' };
    // Auf Englisch zählen englische Namen und Wörter, die deutschen gehen weiter
    const en = Sprachen.ist() === 'en' ? globalThis.ENGLISCH : null, wort = n => klein(en ? nenne(n) + '\n' + n : n);
    const imNamen = namen.filter(n => wort(n).includes(q));
    return [...imNamen, ...namen.filter(n => !imNamen.includes(n) && ((W[n]?.such || extra[n] || '') + '\n' + (en?.wissen[n]?.such || '')).includes(q))];
  }
  // Ein Satz für den aufgeklappten Eintrag. Starkes bekommt keinen Alltagstipp, sondern den Weg zu den Warnzeichen
  function tipp(e) {
    if (e.kind === 'stuhl') return e.typ <= 2 ? { zu: 'Verdauung', text: T`Mehr Ballaststoffe können helfen.` } : e.typ >= 6 ? { zu: 'Verdauung', text: T`Dauert es länger als drei Tage, lass es abklären.` } : null;
    const w = e.kind === 'symptom' && Object.hasOwn(W, e.name) && !W[e.name].thema && Sprachen.wissen(e.name);
    if (!w) return null;
    if (e.level === 3 && (w.sofort || w.praxis)) return { zu: e.name, text: T`Stark heute. Schau nach, wann du Hilfe brauchst.`, ernst: true };
    return w.tipp ? { zu: e.name, text: w.tipp } : null;
  }
  return { zuletzt, suche, tipp };
})();
