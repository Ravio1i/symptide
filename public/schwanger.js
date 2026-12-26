// Schwangerschaft: Wochen, Warnzeichen und Wissen. Feste Texte aus Fachquellen, nie von der KI. Gelesen am 25.12.2026.
// Gespeichert in meta/schwanger: lauf.termin solange der Modus an ist, vorbei[Beginn] = { ende, aus } danach.
// Beginn ist immer 280 Tage vor dem Termin, denn der Termin aus dem Mutterpass gilt.
globalThis.Schwanger = (() => {
  const Z = globalThis.Zyklus, DAUER = 280, LANG = DAUER + 14;
  const beginn = termin => Z.plus(termin, -DAUER);
  // Erster Tag der letzten Periode plus 280 Tage, bei anderer Zykluslänge um den Unterschied zu 28 verschoben
  const termin = (periode, laenge, heute) => { const t = Z.plus(periode, DAUER + laenge - 28), max = Z.plus(heute, DAUER); return t > max ? max : t; };
  // "12+1" sind zwölf volle Wochen und ein Tag, das ist die 13. Woche. Mehr als zwei Wochen nach dem Termin gibt es keine Woche mehr
  function stand(t, tag) {
    const n = Z.abstand(beginn(t), tag); if (n < 0 || n > LANG) return null;
    const woche = Math.floor(n / 7) + 1;
    return { woche, voll: `${woche - 1}+${n % 7}`, neu: n % 7 === 0, drittel: woche <= 13 ? 1 : woche <= 27 ? 2 : 3 };
  }
  // Alle Schwangerschaften als Zeiträume, für die Zyklusrechnung und den Kalender. ende fehlt, solange der Modus an ist
  const zeiten = m => [...Object.entries(m.vorbei || {}).map(([b, x]) => ({ beginn: b, ende: x.ende, aus: !!x.aus })), ...(m.lauf ? [{ beginn: beginn(m.lauf.termin), termin: m.lauf.termin }] : [])];
  const VORSORGE = [['Erster Ultraschall', 8, 11], ['Zweiter Ultraschall', 18, 21], ['Test auf Schwangerschaftsdiabetes', 24, 27], ['Dritter Ultraschall', 28, 31]];
  // Das laufende oder nächste Zeitfenster der Mutterschafts-Richtlinie
  function vorsorge(t, heute) {
    const l = VORSORGE.map(([name, a, b]) => ({ name, von: Z.plus(beginn(t), a * 7), bis: Z.plus(beginn(t), b * 7 + 6) })), x = l.find(v => v.bis >= heute);
    return x ? { ...x, jetzt: x.von <= heute } : null;
  }

  const Q = {
    bund: ['gesund.bund.de, Beschwerden in der Schwangerschaft', 'https://gesund.bund.de/typische-schwangerschaftsbeschwerden'],
    msd: ['MSD Manual, Symptome in der Schwangerschaft', 'https://www.msdmanuals.com/de/heim/gesundheitsprobleme-von-frauen/symptome-während-der-schwangerschaft/einführung-in-die-symptome-während-einer-schwangerschaft'],
    tk: ['TK, Blutungen in der Schwangerschaft', 'https://www.tk.de/techniker/gesundheit-foerdern/schwangerschaft-und-geburt/gesundheitswissen/blutungen-in-der-schwangerschaft-2013466?tkcm=ab'],
    juck: ['Apotheken Umschau, Juckreiz in der Schwangerschaft', 'https://www.apotheken-umschau.de/familie/schwangerschaft/beschwerden/juckreiz-in-der-schwangerschaft-792655-mehrseiter-4-intrahepatische-schwangerschaftscholestase.html'],
    leit: ['AWMF-Leitlinie 015-018, Bluthochdruck in der Schwangerschaft', 'https://register.awmf.org/assets/guidelines/015-018l_S2k_Hypertensive-Erkrankungen-Schwangerschaft-HES-Diagnostik-Therapie_2024-07.pdf'],
    cdc: ['CDC, Warnzeichen (deutsch)', 'https://CDC.gov/hearher/docs/pdf/other-languages/HearHer_Women_Palmcard_5x7_German-h.pdf'],
    nhs: ['NHS Walsall, Kindsbewegungen (deutsch)', 'https://www.walsallhealthcare.nhs.uk/wp-content/uploads/2026/07/Reduced-Fetal-Movement-German.pdf'],
    blase: ['apotheken.de, Vorzeitiger Blasensprung', 'https://apotheken.de/gesundheit/eltern-und-kind/geburt-und-stillzeit/5659-vorzeitiger-blasensprung'],
    gba: ['Mutterschafts-Richtlinie', 'https://www.g-ba.de/downloads/62-492-4201/Mu-RL_2026-07-16_iK-2026-08-25.pdf'],
  };
  const KOPF = ['Flimmern oder schlechtes Sehen', 'Schmerzen im Oberbauch', 'Schwellung im Gesicht oder an den Händen'];
  // Hinweis gleich nach dem Eintragen. ab: ab welcher Stärke, re passt auch auf selbst benannte Symptome.
  // en: dieselben Beschwerden auf Englisch, in jeder Sprache der App geprüft. Selbst Benanntes steht so da, wie es getippt wurde.
  // Die erste passende Regel gilt. Neue Regeln vor die allgemeineren setzen
  const REGELN = [
    { re: /^(?!.*(nase|zahn|leicht|schmier)).*blutung/i, en: /^(?!.*(nose|gum|light|spotting)).*(bleeding|haemorrhage|hemorrhage)/i, ab: 3, sofort: 1, text: 'Eine starke Blutung musst du sofort abklären lassen. Fahr in deine Praxis oder in eine Klinik.' },
    { re: /^(?!.*(nase|zahn)).*blutung/i, en: /^(?!.*(nose|gum)).*(bleeding|spotting)/i, text: 'Leichte Blutungen sind am Anfang recht häufig. Lass sie trotzdem immer abklären.', dazu: ['Die Blutung wird stark', 'Schmerzen im Unterbauch'] },
    { re: /kindsbeweg|baby bewegt/i, en: /(baby|f(o?)etal).*(mov|kick)/i, sofort: 1, text: 'Bewegt sich dein Baby weniger oder anders als sonst, warte nicht bis morgen. Ruf gleich in deiner Praxis oder im Kreißsaal an.' },
    { re: /fruchtwasser|blasensprung/i, en: /waters? (broke|break|leak)|amniotic/i, sofort: 1, text: 'Geht vor der Zeit Fruchtwasser ab, leg dich hin und lass dich in die Klinik bringen.' },
    { re: /atemnot|brustschmerz|schmerzen in der brust|ohnm(a|ä)cht/i, en: /short(ness)? of breath|breathless|(trouble|difficulty|can'?t) breath|chest pain|pain in (my |the )?chest|faint(ed|ing)|passed out/i, sofort: 1, text: 'Atemnot, Brustschmerzen und Ohnmacht sind Warnzeichen. Ruf im Zweifel die 112.' },
    { re: /sehst(ö|oe)r|flimmern|verschwommen|oberbauch/i, en: /blurr(y|ed)|vision|flicker|seeing (stars|spots)|upper (abdom|belly|stomach|tummy)/i, sofort: 1, text: 'Sehstörungen und Schmerzen im Oberbauch können Zeichen einer Präeklampsie sein. Ruf in deiner Praxis oder im Kreißsaal an.' },
    { re: /kopfschmerz|kopfweh|migr(ä|ae)ne/i, en: /headache|head pain|migraine/i, ab: 3, sofort: 1, text: 'Starke Kopfschmerzen können in der Schwangerschaft ein Warnzeichen sein. Ruf in deiner Praxis oder im Kreißsaal an, auch wenn du unsicher bist.', dazu: KOPF },
    { re: /wassereinlagerung|schwellung|geschwollen|(ö|oe)dem/i, en: /swelling|swollen|\bo?edema|water retention/i, ab: 3, sofort: 1, text: 'Eine starke Schwellung im Gesicht oder an den Händen kann ein Warnzeichen sein. Ruf in deiner Praxis oder im Kreißsaal an.', dazu: ['Starke Kopfschmerzen', ...KOPF.slice(0, 2)] },
    { re: /^kr(ä|ae)mpfe$|unterleib|unterbauch|bauchschmerz|bauchweh|bauchkr(ä|ae)mpf|wehen/i, en: /^cramps?$|(abdom|belly|tummy|stomach|pelvi|period|menstrual)\w* ?(pain|ache|cramp)|(pain|cramps?) in (my |the )?(lower )?(abdom|belly|tummy|stomach)|contraction/i, ab: 3, sofort: 1, text: 'Starke Schmerzen im Unterbauch oder regelmäßige Wehen vor der Zeit musst du sofort abklären lassen. Ruf in deiner Praxis oder im Kreißsaal an.' },
    { re: /^kr(ä|ae)mpfe$|unterleib|unterbauch|bauchschmerz|bauchweh|bauchkr(ä|ae)mpf|wehen/i, en: /^cramps?$|(abdom|belly|tummy|stomach|pelvi|period|menstrual)\w* ?(pain|ache|cramp)|(pain|cramps?) in (my |the )?(lower )?(abdom|belly|tummy|stomach)|contraction/i, text: 'Krämpfe und Schmerzen im Bauch solltest du in der Schwangerschaft abklären lassen.', dazu: ['Die Schmerzen werden stark oder kommen regelmäßig', 'Eine Blutung', 'Fruchtwasser geht ab'] },
    { re: /fieber/i, en: /fever|high temperature/i, text: 'Ab 38 °C solltest du in der Schwangerschaft noch heute in deiner Praxis anrufen.' },
    { re: /juck/i, en: /\bitch/i, ab: 3, text: 'Starker Juckreiz kann von der Leber kommen, besonders an Handflächen und Fußsohlen. Lass das abklären.' },
    { re: /wasserlassen|blasenentz/i, en: /(pain|burn|hurt).*(pee|urin|wee\b)|(pee|urin|wee\b).*(pain|burn|hurt)|bladder infection|\buti\b|cystitis/i, text: 'Schmerzen beim Wasserlassen solltest du in der Schwangerschaft abklären lassen.' },
    { re: /schwindel/i, en: /dizz|light-?headed|vertigo/i, text: 'Schwindel solltest du in der Schwangerschaft in deiner Praxis ansprechen, auch wenn er leicht ist.', dazu: ['Du wirst ohnmächtig', 'Atemnot oder Brustschmerzen'] },
    { re: /(ü|ue)belkeit|erbrechen/i, en: /nausea|vomit|throwing up|morning sickness/i, ab: 3, text: 'Erbrichst du ständig oder bleibt nichts drin, ruf noch heute an.' },
    { re: /r(ü|ue)cken|seitenschmerz|flanke/i, en: /back ?(ache|pain)|(side|flank) pain|pain in (my |the )?(back|side)/i, ab: 3, text: 'Starke Rücken- oder Seitenschmerzen solltest du in der Schwangerschaft abklären lassen.', dazu: ['Schmerzen, die regelmäßig kommen und gehen', 'Fieber'] },
    { re: /sodbrennen/i, en: /heartburn|acid reflux/i, ab: 3, text: 'Starkes Sodbrennen solltest du in deiner Praxis ansprechen.', dazu: ['Schmerzen im Oberbauch', 'Starke Kopfschmerzen oder schlechtes Sehen'] },
  ];
  const warnung = e => e.kind === 'symptom' && REGELN.find(r => (r.re.test(e.name) || r.en.test(e.name)) && (e.level || 1) >= (r.ab || 1)) || null;

  // Nur im Modus in der Auswahl, immer auf der Körper-Seite
  const SYMPTOME = ['Blutung', 'Weniger Kindsbewegungen', 'Wassereinlagerungen', 'Juckreiz', 'Fieber', 'Sodbrennen', 'Brustspannen', 'Wadenkrämpfe'];
  const ZEICHEN = 'Warnzeichen in der Schwangerschaft', THEMA = 'Schwangerschaft';
  // nur: steht im Wissen nur, solange der Modus an ist. Die Suche findet es immer
  Object.assign(globalThis.WISSEN, {
    [THEMA]: {
      nur: 1, thema: 1, such: 'schwanger baby termin ultraschall vorsorge mutterschutz hebamme',
      kurz: 'Gezählt wird ab dem ersten Tag der letzten Periode. „12+1“ heißt zwölf volle Wochen und ein Tag, das ist die 13. Woche. Der Termin ist eine Schätzung, die meisten Kinder kommen an einem anderen Tag.',
      punkte: ['Erstes Drittel: Häufig sind Übelkeit, Müdigkeit, Heißhunger, Brustspannen und wechselnde Stimmung. Die Übelkeit verschwindet meist im vierten Monat', 'Mittleres Drittel: Die ersten Kindsbewegungen spüren viele zwischen der 16. und 24. Woche', 'Letztes Drittel: Häufig sind Rückenschmerzen, Sodbrennen, Wassereinlagerungen und Harndrang', ...VORSORGE.map(([n, a, b]) => `${n}: ${a}+0 bis ${b}+6`)],
      hinweis: 'Die Vorsorge plant deine Praxis mit dir.', quellen: [Q.bund, Q.nhs, Q.gba],
    },
    [ZEICHEN]: {
      nur: 1, thema: 1, such: 'notfall blutung kreißsaal präeklampsie notruf fruchtwasser wehen',
      eilig: ['Starke oder schmerzhafte Blutung', 'Fruchtwasser geht vor der Zeit ab. Leg dich hin', 'Starke oder anhaltende Kopfschmerzen, Sehstörungen, Schmerzen im Oberbauch', 'Starke Schwellung im Gesicht oder an den Händen', 'Atemnot, Brustschmerzen oder Ohnmacht', 'Dein Baby bewegt sich weniger oder anders als sonst', 'Starke Schmerzen im Unterbauch oder regelmäßige Wehen vor der Zeit', 'Gedanken, dir oder dem Baby etwas anzutun'],
      heute: ['Fieber ab 38 °C', 'Leichte Blutung ohne Schmerzen', 'Ständiges Erbrechen, nichts bleibt drin', 'Schmerzen beim Wasserlassen', 'Starker Juckreiz, besonders an Handflächen und Fußsohlen'],
      quellen: [Q.tk, Q.blase, Q.leit, Q.cdc, Q.nhs, Q.msd, Q.bund, Q.juck],
    },
    'Blutung': {
      nur: 1, such: 'schmierblutung bluten', kurz: 'In den ersten zwölf Wochen hat etwa jede vierte Schwangere eine leichte Blutung. Oft ist sie harmlos, abklären lassen solltest du sie immer.',
      sofort: 'Bei starker oder schmerzhafter Blutung.', praxis: 'Bei jeder anderen Blutung noch am selben Tag anrufen.', quellen: [Q.tk],
    },
    'Weniger Kindsbewegungen': {
      nur: 1, such: 'baby bewegt sich nicht tritte', kurz: 'Die ersten Bewegungen spüren viele zwischen der 16. und 24. Woche. Danach hat jedes Baby sein eigenes Muster.',
      sofort: 'Wenn sich dein Baby weniger oder anders bewegt als sonst. Warte nicht bis morgen.', quellen: [Q.nhs, Q.msd],
    },
    'Wassereinlagerungen': {
      nur: 1, such: 'ödeme geschwollene beine füße schwellung', tipp: 'Leg die Beine tagsüber öfter hoch.',
      hilft: ['Beine hochlegen, nachts das Fußende leicht erhöhen', 'Schwimmen oder andere sanfte Bewegung', 'Kompressionsstrümpfe', 'Genug trinken'],
      kurz: 'Zum Ende der Schwangerschaft häufig und meist harmlos. Entwässernde Tees und Medikamente sind nicht geeignet.',
      sofort: 'Bei starker Schwellung im Gesicht oder an den Händen, besonders mit Kopfschmerzen oder Sehstörungen.', quellen: [Q.bund, Q.leit],
    },
    'Juckreiz': {
      nur: 1, such: 'jucken haut ausschlag', tipp: 'Creme trockene Haut mit einer rückfettenden Pflege ein.',
      hilft: ['Trockene Haut regelmäßig eincremen'], kurz: 'Oft ist gedehnte, trockene Haut der Grund.',
      praxis: 'Bei starkem Juckreiz oder neuem Ausschlag. Bald auch ohne Ausschlag, besonders an Handflächen und Fußsohlen oder wenn es nachts schlimmer wird.', quellen: [Q.juck],
    },
    'Fieber': { nur: 1, such: 'temperatur erhöht krank', kurz: 'Fieber gehört nicht zu den üblichen Beschwerden einer Schwangerschaft.', praxis: 'Ab 38 °C noch am selben Tag anrufen.', quellen: [Q.cdc, Q.msd] },
    'Sodbrennen': {
      nur: 1, such: 'magen säure aufstoßen', tipp: 'Iss kleine Portionen und nichts direkt vor dem Hinlegen.',
      hilft: ['Mehrere kleine Mahlzeiten, langsam gegessen', 'Mit erhöhtem Oberkörper schlafen', 'Mandeln oder trockenes Brot kauen', 'Kaffee und Zitrusfrüchte meiden'],
      kurz: 'Oft im letzten Drittel.', praxis: 'Wenn es anhält oder dich belastet.', sofort: 'Bei starken Schmerzen im Oberbauch.', quellen: [Q.bund, Q.leit],
    },
    'Brustspannen': {
      nur: 1, such: 'brust brüste empfindlich', tipp: 'Ein gut stützender BH kann helfen.',
      hilft: ['Gut stützender BH', 'Feucht-warme Umschläge oder ein warmes Bad', 'Sanfte Massage'],
      kurz: 'Oft eines der ersten Anzeichen. Meist hört es nach drei Monaten von selbst auf.', praxis: 'Wenn es stark ist oder anhält.', quellen: [Q.bund],
    },
    'Wadenkrämpfe': {
      nur: 1, such: 'wade bein krampf nachts', tipp: 'Streck das Bein und zieh die Zehen nach oben.',
      hilft: ['Bein strecken und Zehen nach oben ziehen', 'Massage und Wärme', 'Lebensmittel mit Magnesium und Kalzium'],
      kurz: 'Sie kommen meist nachts.', praxis: 'Bevor du Magnesium oder Vitamine einnimmst.', quellen: [Q.bund],
    },
  });
  return { beginn, termin, stand, zeiten, vorsorge, warnung, REGELN, VORSORGE, SYMPTOME, ZEICHEN, THEMA };
})();
